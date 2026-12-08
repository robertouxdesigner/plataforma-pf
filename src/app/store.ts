import { Injectable, computed, signal } from '@angular/core';
import { LINHAS, Linha, MESES, MES_ATUAL, SERVICOS, UNIDADES, agg } from './data';
import { INDICADORES, Indicador } from './metrics';

export type Campo = 'm' | 'uf' | 'ui' | 's';
const PADRAO: Record<Campo, string> = { m: String(MES_ATUAL), uf: '', ui: '', s: '' };
const ROTULO: Record<Campo, string> = { m: 'Competência', uf: 'UF', ui: 'Unidade', s: 'Serviço' };

@Injectable({ providedIn: 'root' })
export class Store {
  readonly filtro = signal({ ...PADRAO });
  readonly tab = signal<'painel' | 'mapa'>('painel');
  readonly filtroAberto = signal(false);
  readonly legendaAberta = signal(false);
  readonly diaria = signal(false);
  readonly indicador = signal<Indicador | ''>('');
  readonly visao = signal<'grafico' | 'tabela'>('grafico');
  readonly expandido = signal('');
  readonly ordem = signal<Record<string, [number, number]>>({ rank: [3, -1], ana: [2, -1] });

  readonly mes = computed(() => +this.filtro().m);
  readonly atual = computed(() => LINHAS.filter((l) => this.passa(l)));
  readonly todos = computed(() => LINHAS.filter((l) => this.passa(l, true)));
  readonly total = computed(() => agg(this.atual()));
  readonly competencia = computed(() => MESES[this.mes()]);

  readonly ativos = computed(() =>
    (Object.keys(PADRAO) as Campo[])
      .filter((k) => this.filtro()[k] !== PADRAO[k])
      .map((k) => {
        const v = this.filtro()[k];
        const texto = k == 'm' ? MESES[+v] : k == 'uf' ? v : k == 'ui' ? UNIDADES[+v].n : SERVICOS[+v];
        return { k, nome: ROTULO[k], texto };
      }),
  );

  alterar(k: Campo, v: string) {
    this.filtro.update((f) => ({ ...f, [k]: v, ...(k == 'uf' ? { ui: '' } : {}) }));
    this.expandido.set('');
  }
  limpar(k?: Campo) {
    if (k) this.alterar(k, PADRAO[k]);
    else this.filtro.set({ ...PADRAO });
  }
  /** clicar de novo no mesmo indicador desfaz a seleção */
  selecionar(k: Indicador | '') {
    const novo = this.indicador() === k ? '' : k;
    this.indicador.set(novo);
    this.diaria.set(false);
    const col = (novo && INDICADORES[novo].colRank) || 3;
    this.ordem.update((o) => ({ ...o, rank: [col, -1] }));
  }
  ordenar(id: string, i: number) {
    this.ordem.update((o) => ({ ...o, [id]: [i, o[id][0] == i ? -o[id][1] : -1] }));
  }

  private passa(l: Linha, semMes = false) {
    const f = this.filtro();
    return (
      (semMes || l.m == +f.m) &&
      (f.uf == '' || UNIDADES[l.ui].uf == f.uf) &&
      (f.ui === '' || l.ui == +f.ui) &&
      (f.s === '' || l.s == +f.s)
    );
  }
}
