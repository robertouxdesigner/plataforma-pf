import { Injectable, computed, signal } from '@angular/core';
import { DIAS_MES, LINHAS, Linha, MESES, MES_ATUAL, SERVICOS, TEMAS, UNIDADES, acimaDe, agg } from './data';
import { INDICADORES, Indicador } from './metrics';

export type Campo = 'ini' | 'fim' | 't' | 'uf' | 'ui' | 's';
export type Periodo = 'semana' | 'mes' | 'ano';
/** limites do período (ISO): início de operação dos dados e a data de referência atual (17/12/2026) */
export const DATA_MIN = '2026-06-01';
export const DATA_MAX = '2026-12-17';
const PADRAO: Record<Campo, string> = { ini: DATA_MIN, fim: DATA_MAX, t: '', uf: '', ui: '', s: '' };
const dt = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const DIA = 86400000;
export const brData = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
/** dias de cada mês coberto pelos dados: [início, fim] em ms */
const JANELA = MESES.map((_, m) => [Date.UTC(2026, 5 + m, 1), Date.UTC(2026, 5 + m, 1) + (DIAS_MES[m] - 1) * DIA]);
const ROTULO: Record<Campo, string> = { ini: 'Período', fim: 'Período', t: 'Tema', uf: 'UF', ui: 'Unidade', s: 'Serviço' };

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Injectable({ providedIn: 'root' })
export class Store {
  readonly filtro = signal({ ...PADRAO });
  readonly periodo = signal<Periodo>('mes');
  readonly tab = signal<'painel' | 'mapa'>('painel');
  readonly filtroAberto = signal(false);
  readonly legendaAberta = signal(false);
  /** modo escuro (section.visao e div.faixa); lembra a escolha do usuário */
  readonly escuro = signal(typeof localStorage !== 'undefined' && localStorage.getItem('pf-escuro') === '1');
  readonly diaria = signal(false);
  /** faixa de dias selecionada no gráfico de tempo médio (−1 = nenhuma); filtra o ranking de unidades */
  readonly faixa = signal(-1);
  /** conta as limpezas de período/filtros (zera Ano e Mês na faixa de filtros) */
  readonly limpezas = signal(0);
  readonly indicador = signal<Indicador | ''>('');
  readonly visao = signal<'grafico' | 'tabela'>('grafico');
  readonly expandido = signal('');
  readonly ordem = signal<Record<string, [number, number]>>({ rank: [4, -1] });

  /** mês da data de referência (data final do período): posição do estoque */
  readonly mes = computed(() => {
    const f = dt(this.filtro().fim);
    const i = JANELA.findIndex(([a, z]) => f >= a && f <= z);
    return i < 0 ? MES_ATUAL : i;
  });
  /** dias do período dentro de cada mês */
  private readonly diasPorMes = computed(() => {
    const i = dt(this.filtro().ini), f = dt(this.filtro().fim);
    return JANELA.map(([a, z]) => Math.max(0, (Math.min(f, z) - Math.max(i, a)) / DIA + 1));
  });
  /** dias corridos do período (para médias diárias) */
  readonly dias = computed(() => Math.max(1, this.diasPorMes().reduce((t, d) => t + d, 0)));
  readonly rotuloPeriodo = computed(() => brData(this.filtro().ini) + ' a ' + brData(this.filtro().fim));
  readonly competencia = this.rotuloPeriodo;
  /** linhas de fluxo do período: meses parciais entram proporcionalmente aos dias cobertos */
  private fluxoDe(geo: boolean) {
    const d = this.diasPorMes();
    const out: Linha[] = [];
    for (const l of LINHAS) {
      if (!d[l.m] || !this.passa(l, geo)) continue;
      const w = d[l.m] / DIAS_MES[l.m];
      out.push(w >= 1 ? l : { ...l, fl: { ent: l.fl.ent * w, def: l.fl.def * w, ind: l.fl.ind * w, canc: l.fl.canc * w, irec: l.fl.irec * w, irecp: l.fl.irecp * w } });
    }
    return out;
  }

  /** serviços do tema escolhido (todos, se nenhum) */
  readonly servicosDoTema = computed(() => {
    const t = this.temasSel();
    return t.length === 0 ? SERVICOS.map((_, i) => i) : [...new Set(t.flatMap((i) => TEMAS[i].s))];
  });

  readonly atual = computed(() => LINHAS.filter((l) => l.m == this.mes() && this.passa(l)));
  readonly fluxo = computed(() => this.fluxoDe(true));
  readonly k = signal(1);
  /** todos os meses (evolução do estoque) */
  readonly todos = computed(() => LINHAS.filter((l) => this.passa(l)));
  readonly total = computed(() => agg(this.atual(), this.fluxo()));

  /** Por UF: respeita tema, serviço e período; ignora UF e unidade (CA 8.4) */
  readonly semGeo = computed(() => LINHAS.filter((l) => l.m == this.mes() && this.passa(l, false)));
  /** mês anterior sem UF e unidade (variação da média nacional) */
  readonly semGeoAnterior = computed(() => (this.mes() > 0 ? LINHAS.filter((l) => l.m == this.mes() - 1 && this.passa(l, false)) : []));
  readonly semGeoFluxo = computed(() => this.fluxoDe(false));

  /** Média nacional: ignora UF e unidade (CA 3.5) */
  readonly nacional = computed(() => agg(this.semGeo()));
  readonly mediaNacional = computed(() => Math.round(this.nacional().idade));
  readonly acima = computed(() => {
    const t = this.total();
    const qa = Math.round(acimaDe(t.fx, this.mediaNacional()));
    return { qa, qb: t.ba - qa, base: t.ba };
  });
  /** UFs selecionadas (seleção múltipla; guardadas como lista separada por vírgula) */
  readonly temasSel = computed(() => this.filtro().t.split(',').filter(Boolean).map(Number));
  /** unidades selecionadas (seleção múltipla; lista separada por vírgula) */
  readonly unidadesSel = computed(() => this.filtro().ui.split(',').filter(Boolean).map(Number));
  readonly ufsSel = computed(() => this.filtro().uf.split(',').filter(Boolean));
  /** serviços selecionados (seleção múltipla; lista separada por vírgula) */
  readonly servicosSel = computed(() => this.filtro().s.split(',').filter(Boolean).map(Number));
  readonly temGeo = computed(() => this.filtro().uf !== '' || this.filtro().ui !== '');

  readonly ativos = computed(() => {
    const f = this.filtro();
    const r: { k: Campo; nome: string; texto: string; v?: string }[] = [];
    if (f.ini !== PADRAO.ini || f.fim !== PADRAO.fim) r.push({ k: 'ini', nome: 'Período', texto: this.rotuloPeriodo() });
    for (const i of this.temasSel()) r.push({ k: 't', nome: ROTULO.t, texto: TEMAS[i].n, v: String(i) });
    for (const u of this.ufsSel()) r.push({ k: 'uf', nome: ROTULO.uf, texto: u, v: u });
    for (const i of this.unidadesSel()) r.push({ k: 'ui', nome: ROTULO.ui, texto: UNIDADES[i].n, v: String(i) });
    for (const i of this.servicosSel()) r.push({ k: 's', nome: ROTULO.s, texto: SERVICOS[i], v: String(i) });
    return r;
  });

  alternarEscuro() {
    this.escuro.update((v) => !v);
    try { localStorage.setItem('pf-escuro', this.escuro() ? '1' : '0'); } catch {}
  }
  alterar(k: Campo, v: string) {
    if (k == 'ini' || k == 'fim') {
      // datas válidas, dentro dos limites; a data final nunca antes da inicial
      if (!v) v = PADRAO[k];
      v = v < DATA_MIN ? DATA_MIN : v > DATA_MAX ? DATA_MAX : v;
      this.filtro.update((f) => {
        const n = { ...f, [k]: v };
        if (n.fim < n.ini) n[k == 'ini' ? 'fim' : 'ini'] = v;
        return n;
      });
      this.expandido.set('');
      return;
    }
    this.filtro.update((f) => {
      const n = { ...f, [k]: v };
      // unidades e serviços só podem ficar se pertencerem às UFs e aos temas ainda selecionados
      if (k == 'uf') {
        const ufs = v.split(',').filter(Boolean);
        n.ui = f.ui.split(',').filter((i) => i && (!ufs.length || ufs.includes(UNIDADES[+i].uf))).join(',');
      }
      if (k == 't') {
        const ts = v.split(',').filter(Boolean).map(Number);
        const ok = ts.length ? ts.flatMap((i) => TEMAS[i].s) : SERVICOS.map((_, i) => i);
        n.s = f.s.split(',').filter((i) => i && ok.includes(+i)).join(',');
      }
      return n;
    });
    this.expandido.set('');
  }
  /** liga/desliga um tema na seleção múltipla */
  alternarTema(i: number) {
    const l = this.temasSel();
    this.alterar('t', (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]).sort((x, y) => x - y).join(','));
  }
  /** liga/desliga uma unidade na seleção múltipla */
  alternarUnidade(i: number) {
    const l = this.unidadesSel();
    this.alterar('ui', (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]).sort((x, y) => x - y).join(','));
  }
  /** liga/desliga um serviço na seleção múltipla */
  alternarServico(i: number) {
    const l = this.servicosSel();
    this.alterar('s', (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]).sort((x, y) => x - y).join(','));
  }
  /** liga/desliga uma UF na seleção múltipla */
  alternarUf(u: string) {
    const l = this.ufsSel();
    this.alterar('uf', (l.includes(u) ? l.filter((x) => x !== u) : [...l, u]).sort().join(','));
  }
  limpar(k?: Campo, v?: string) {
    if (v !== undefined && k == 'uf') return this.alternarUf(v);
    if (v !== undefined && k == 's') return this.alternarServico(+v);
    if (v !== undefined && k == 't') return this.alternarTema(+v);
    if (v !== undefined && k == 'ui') return this.alternarUnidade(+v);
    if (k == 'ini' || k == 'fim') {
      this.filtro.update((f) => ({ ...f, ini: PADRAO.ini, fim: PADRAO.fim }));
      this.limpezas.update((n) => n + 1);
    }
    else if (k) this.alterar(k, PADRAO[k]);
    else {
      this.filtro.set({ ...PADRAO });
      this.limpezas.update((n) => n + 1);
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
      (f.s === '' || f.s.split(',').includes(String(l.s))) &&
      (!geo || ((f.uf == '' || f.uf.split(',').includes(UNIDADES[l.ui].uf)) && (f.ui === '' || f.ui.split(',').includes(String(l.ui)))))
    );
  }
}
