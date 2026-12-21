import { Injectable, computed, signal } from '@angular/core';
import { DIAS_MES, LINHAS, Linha, MESES, MES_ATUAL, SERVICOS, TEMAS, UNIDADES, acimaDe, agg } from './data';
import { INDICADORES, Indicador } from './metrics';

export type Campo = 'm' | 't' | 'uf' | 'ui' | 's';
export type Periodo = 'semana' | 'mes' | 'ano';
const PADRAO: Record<Campo, string> = { m: String(MES_ATUAL), t: '', uf: '', ui: '', s: '' };
const ROTULO: Record<Campo, string> = { m: 'Mês', t: 'Tema', uf: 'UF', ui: 'Unidade', s: 'Serviço' };

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Injectable({ providedIn: 'root' })
export class Store {
  readonly filtro = signal({ ...PADRAO });
  readonly periodo = signal<Periodo>('mes');
  readonly tab = signal<'painel' | 'mapa'>('painel');
  readonly filtroAberto = signal(false);
  readonly legendaAberta = signal(false);
  readonly diaria = signal(false);
  readonly indicador = signal<Indicador | ''>('');
  readonly visao = signal<'grafico' | 'tabela'>('grafico');
  readonly expandido = signal('');
  readonly ordem = signal<Record<string, [number, number]>>({ rank: [4, -1] });

  /** mês de referência do estoque: o mês escolhido (Mês) ou o mais recente (Semana, Ano) */
  readonly mes = computed(() => (this.periodo() == 'mes' ? +this.filtro().m : MES_ATUAL));
  /** meses cujos fluxos entram no período */
  private readonly mesesFluxo = computed(() => (this.periodo() == 'ano' ? MESES.map((_, i) => i) : [this.mes()]));
  /** dias corridos do período (para médias diárias) */
  readonly dias = computed(() => (this.periodo() == 'semana' ? 7 : this.mesesFluxo().reduce((t, m) => t + DIAS_MES[m], 0)));
  /** semana = fração do fluxo do mês de referência */
  private readonly escala = computed(() => (this.periodo() == 'semana' ? 7 / DIAS_MES[this.mes()] : 1));
  readonly rotuloPeriodo = computed(() => ({ semana: 'últimos 7 dias', mes: MESES[this.mes()], ano: '2026' })[this.periodo()]);
  readonly competencia = this.rotuloPeriodo;

  /** serviços do tema escolhido (todos, se nenhum) */
  readonly servicosDoTema = computed(() => {
    const t = this.filtro().t;
    return t === '' ? SERVICOS.map((_, i) => i) : TEMAS[+t].s;
  });

  readonly atual = computed(() => LINHAS.filter((l) => l.m == this.mes() && this.passa(l)));
  readonly fluxo = computed(() => LINHAS.filter((l) => this.mesesFluxo().includes(l.m) && this.passa(l)));
  readonly k = this.escala;
  /** todos os meses (evolução do estoque) */
  readonly todos = computed(() => LINHAS.filter((l) => this.passa(l)));
  readonly total = computed(() => agg(this.atual(), this.fluxo(), this.escala()));

  /** Por UF: respeita tema, serviço e período; ignora UF e unidade (CA 8.4) */
  readonly semGeo = computed(() => LINHAS.filter((l) => l.m == this.mes() && this.passa(l, false)));
  readonly semGeoFluxo = computed(() => LINHAS.filter((l) => this.mesesFluxo().includes(l.m) && this.passa(l, false)));

  /** Média nacional: ignora UF e unidade (CA 3.5) */
  readonly nacional = computed(() => agg(this.semGeo()));
  readonly mediaNacional = computed(() => Math.round(this.nacional().idade));
  readonly acima = computed(() => {
    const t = this.total();
    const qa = Math.round(acimaDe(t.fx, this.mediaNacional()));
    return { qa, qb: t.ba - qa, base: t.ba };
  });
  readonly temGeo = computed(() => this.filtro().uf !== '' || this.filtro().ui !== '');

  readonly ativos = computed(() =>
    (Object.keys(PADRAO) as Campo[])
      .filter((k) => this.filtro()[k] !== PADRAO[k] && !(k == 'm' && this.periodo() != 'mes'))
      .map((k) => {
        const v = this.filtro()[k];
        const texto = k == 'm' ? MESES[+v] : k == 'uf' ? v : k == 'ui' ? UNIDADES[+v].n : k == 't' ? TEMAS[+v].n : SERVICOS[+v];
        return { k, nome: ROTULO[k], texto };
      }),
  );

  alterar(k: Campo, v: string) {
    this.filtro.update((f) => ({ ...f, [k]: v, ...(k == 'uf' ? { ui: '' } : {}), ...(k == 't' ? { s: '' } : {}) }));
    this.expandido.set('');
  }
  limpar(k?: Campo) {
    if (k) this.alterar(k, PADRAO[k]);
    else {
      this.filtro.set({ ...PADRAO });
      this.periodo.set('mes');
    }
  }
  /** busca por nome de serviço ou de unidade; devolve se achou */
  buscar(texto: string) {
    const q = norm(texto.trim());
    if (!q) return true;
    const s = SERVICOS.findIndex((n) => norm(n).includes(q));
    if (s >= 0) {
      this.alterar('s', String(s));
      return true;
    }
    const u = UNIDADES.findIndex((n) => norm(n.n).includes(q));
    if (u >= 0) {
      this.alterar('uf', UNIDADES[u].uf);
      this.alterar('ui', String(u));
      return true;
    }
    return false;
  }
  /** clicar de novo no mesmo indicador desfaz a seleção */
  selecionar(k: Indicador | '') {
    const novo = this.indicador() === k ? '' : k;
    this.indicador.set(novo);
    this.diaria.set(false);
    const col = (novo && INDICADORES[novo].colRank) || 4;
    this.ordem.update((o) => ({ ...o, rank: [col, -1] }));
  }
  ordenar(id: string, i: number) {
    this.ordem.update((o) => ({ ...o, [id]: [i, o[id][0] == i ? -o[id][1] : -1] }));
  }

  private passa(l: Linha, geo = true) {
    const f = this.filtro();
    return (
      this.servicosDoTema().includes(l.s) &&
      (f.s === '' || l.s == +f.s) &&
      (!geo || ((f.uf == '' || UNIDADES[l.ui].uf == f.uf) && (f.ui === '' || l.ui == +f.ui)))
    );
  }
}
