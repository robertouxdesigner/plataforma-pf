import { Component, computed, inject } from '@angular/core';
import { Card } from './card';
import { Bars, Columns, DataTable, HBars, Legend, Serie } from './charts';
import { ANALISTAS, MESES, MES_ATUAL, SERVICOS, UNIDADES, agg, grupo, nf, pct } from './data';
import { Kpi, delta } from './kpi';
import { INDICADORES, Indicador } from './metrics';
import { Celula, Coluna, SortTable } from './sort-table';
import { Store } from './store';

const NOVO = 'var(--c-novo)';
const ANAL = 'var(--c-anal)';
const OK = 'var(--c-graf-ok)';
const ERRO = 'var(--c-err)';
// um ícone por indicador (traço, viewBox 24)
const ICONE = {
  tramitacao: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  novo: 'M4 13h4l2 3h4l2-3h4M4 13l3-8h10l3 8v6H4z',
  analise: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  devolucao: 'M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3',
  idade: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  meta: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  entradas: 'M14 4h5v16h-5M3 12h11M10 8l4 4-4 4',
  decididas: 'M12 3a9 9 0 100 18 9 9 0 000-18zM7.5 12.5l3 3 6-7',
  canceladas: 'M12 3a9 9 0 100 18 9 9 0 000-18zM5.6 5.6l12.8 12.8',
};
const FAIXAS = ['0–7 dias', '8–21 dias', '22–42 dias', '43–60 dias', '61+ dias'];

@Component({
  selector: 'app-panel',
  imports: [Card, Kpi, Columns, Bars, HBars, Legend, DataTable, SortTable],
  templateUrl: './panel.html',
})
export class Panel {
  protected readonly store = inject(Store);
  protected readonly nf = nf;
  protected readonly cabecalhoServico = ['Serviço', 'Novo', 'Em análise', 'Devolução', 'Em recurso', 'Decididas', 'Canceladas / arquivadas', 'Em tramitação'];
  protected readonly serie: Serie[] = [{ nome: 'Novo', cor: NOVO }, { nome: 'Em análise (não decididas)', cor: ANAL }];
  protected readonly serieMeta: Serie[] = [{ nome: 'Dentro da meta', cor: OK }, { nome: 'Acima da meta', cor: ERRO }];
  protected readonly faixas = FAIXAS;
  protected readonly coresFaixa = FAIXAS.map((_, i) => (i < 2 ? OK : ERRO));
  protected readonly colunasRank: Coluna[] = [
    { nome: 'Unidade' }, { nome: 'Novo', tipo: 'num' }, { nome: 'Em análise', tipo: 'num' }, { nome: 'Em andamento', tipo: 'num' },
    { nome: 'Decididas', tipo: 'num' }, { nome: 'Idade média', tipo: 'dias' }, { nome: '% acima meta', tipo: 'pct' },
  ];
  protected readonly colunasAnalista: Coluna[] = [
    { nome: 'Responsável' }, { nome: 'Unidade' }, { nome: 'Em análise', tipo: 'num' }, { nome: 'Idade méd.', tipo: 'dias' },
    { nome: '% acima meta', tipo: 'pct' }, { nome: 'Encaminhadas p/ decisão', tipo: 'num' }, { nome: 'Ciclo médio', tipo: 'dias' },
  ];

  /** métrica do indicador clicado (null = visão geral) */
  protected readonly sel = computed(() => {
    const k = this.store.indicador();
    return k ? INDICADORES[k] : null;
  });

  protected readonly kpis = computed(() => {
    const m = this.store.mes();
    const a = this.store.total();
    const ant = agg(this.store.todos().filter((l) => l.m == m - 1));
    const parcial = m == MES_ATUAL;
    const dias = parcial ? 2 : 21;
    const diasAnt = m ? (m - 1 == MES_ATUAL ? 2 : 21) : 0;
    const p = parcial ? ' (parcial)' : '';
    const estoque = (k: 'tram' | 'novo' | 'anal' | 'devo' | 'idade') => delta(a[k], ant[k], true);
    // fluxo comparado por dia útil
    const fluxo = (k: 'ent' | 'dec' | 'enc', inv = false) => delta(a[k] / dias, diasAnt ? ant[k] / diasAnt : 0, inv);
    const taxa = (r: typeof a) => (r.and ? r.acima / r.and : 0);
    return [
      [
        { chave: 'tram' as Indicador, icone: ICONE.tramitacao, titulo: 'Em tramitação', valor: nf(a.tram), variacao: estoque('tram'), nota: 'estoque na competência', neg: false },
        { chave: 'novo' as Indicador, icone: ICONE.novo, titulo: 'Novo (aguardando análise)', valor: nf(a.novo), variacao: estoque('novo'), nota: pct(a.novo, a.and) + ' do em andamento', neg: false },
        { chave: 'anal' as Indicador, icone: ICONE.analise, titulo: 'Em análise, não decididas', valor: nf(a.anal), variacao: estoque('anal'), nota: pct(a.anal, a.and) + ' do em andamento', neg: false },
        { chave: 'devo' as Indicador, icone: ICONE.devolucao, titulo: 'Devolução ao solicitante', valor: nf(a.devo), variacao: estoque('devo'), nota: 'fora da contagem de prazo', neg: false },
        { chave: 'idade' as Indicador, icone: ICONE.idade, titulo: 'Idade média (dias)', valor: String(Math.round(a.idade)), variacao: estoque('idade'), nota: 'Novo + Em análise', neg: false },
      ],
      [
        { chave: 'acima' as Indicador, icone: ICONE.meta, titulo: 'Acima da meta (21 dias)', valor: pct(a.acima, a.and), variacao: delta(taxa(a), taxa(ant), true), nota: nf(a.acima) + ' solicitações', neg: true },
        { chave: 'ent' as Indicador, icone: ICONE.entradas, titulo: 'Entradas' + p, valor: nf(a.ent), variacao: fluxo('ent'), nota: nf(a.ent / dias) + '/dia útil', neg: false },
        { chave: 'dec' as Indicador, icone: ICONE.decididas, titulo: 'Decididas' + p, valor: nf(a.dec), variacao: fluxo('dec'), nota: `${nf(a.def)} deferidas · ${nf(a.ind)} indeferidas`, neg: false },
        { chave: 'enc' as Indicador, icone: ICONE.canceladas, titulo: 'Canceladas / arquivadas' + p, valor: nf(a.enc), variacao: fluxo('enc', true), nota: `${nf(a.canc)} canceladas · ${nf(a.arq)} arquivadas`, neg: false },
      ],
    ];
  });

  protected readonly servicos = computed(() => {
    const srv = grupo(this.store.atual(), (l) => l.s).sort((x, y) => y.and - x.and);
    const mx = Math.max(1, ...srv.map((r) => Math.max(r.novo, r.anal)));
    const calor = (v: number) => `rgba(193,149,21,${(0.08 + (v / mx) * 0.42).toFixed(2)})`;
    return srv.map((r) => ({ ...r, nome: SERVICOS[r.k], calorNovo: calor(r.novo), calorAnal: calor(r.anal) }));
  });
  protected readonly barrasServico = computed(() => {
    const m = this.sel();
    if (!m) return this.servicos().map((r) => ({ nome: r.nome, valores: [r.novo, r.anal] }));
    return this.servicos()
      .map((r) => ({ nome: r.nome, valores: [m.valor(r)] }))
      .sort((a, b) => b.valores[0] - a.valores[0]);
  });
  protected readonly serieServico = computed<Serie[]>(() => {
    const m = this.sel();
    return m ? [{ nome: m.rotulo, cor: NOVO }] : this.serie;
  });
  protected readonly formato = computed(() => this.sel()?.formato ?? nf);

  private readonly porMes = computed(() => MESES.map((_, m) => agg(this.store.todos().filter((l) => l.m == m))));

  // série diária: 60 dias úteis até 02/12/2026
  private readonly porDia = computed(() => {
    const du: Date[] = [];
    for (let d = new Date(2026, 11, 2); du.length < 60; d.setDate(d.getDate() - 1)) if (d.getDay() % 6) du.unshift(new Date(d));
    const meses = this.porMes();
    const dd = (n: number) => String(n).padStart(2, '0');
    return du.map((d, i) => {
      const m = d.getMonth() - 5, r = meses[m], ruido = 1 + Math.sin(i * 1.7) * 0.04, k = m == MES_ATUAL ? 2 : 21;
      return { l: `${dd(d.getDate())}/${dd(d.getMonth() + 1)}`, novo: r.novo * ruido, anal: r.anal * (2 - ruido), ent: (r.ent / k) * ruido, dec: (r.dec / k) * (2 - ruido) };
    });
  });

  protected readonly periodos = computed(() => (this.store.diaria() ? this.porDia().map((d) => d.l) : MESES));
  protected readonly evolucao = computed(() => {
    const m = this.sel();
    if (m) return [{ nome: m.rotulo, cor: NOVO, valores: this.porMes().map(m.valor) }];
    const dados: { novo: number; anal: number }[] = this.store.diaria() ? this.porDia() : this.porMes();
    return [
      { nome: 'Novo', cor: NOVO, valores: dados.map((d) => d.novo) },
      { nome: 'Em análise', cor: ANAL, valores: dados.map((d) => d.anal) },
    ];
  });
  protected readonly fluxo = computed(() => {
    const diaria = this.store.diaria();
    const dados: { ent: number; dec: number }[] = diaria ? this.porDia() : this.porMes();
    const series = [
      { nome: 'Entradas', cor: 'var(--pf-grey-400)', valores: dados.map((d) => d.ent) },
      { nome: 'Decididas', cor: OK, valores: dados.map((d) => d.dec) },
    ];
    if (!diaria) series.push({ nome: 'Canceladas / arquivadas', cor: NOVO, valores: this.porMes().map((r) => r.enc) });
    return series;
  });
  protected readonly faixasValores = computed(() => [{ nome: 'Solicitações', cor: '', valores: this.store.total().fx }]);

  protected readonly porUf = computed(() => {
    const m = this.sel();
    return grupo(this.store.atual(), (l) => UNIDADES[l.ui].uf)
      .map((r) => ({ nome: r.k, valor: m ? m.valor(r) : r.and }))
      .sort((x, y) => y.valor - x.valor)
      .slice(0, 15);
  });

  // linhas da visão de tabela
  protected readonly tabelaServico = computed(() => {
    const f = this.formato();
    return this.barrasServico().map((b) => [b.nome, ...b.valores.map(f), ...(this.sel() ? [] : [nf(b.valores[0] + b.valores[1])])]);
  });
  protected readonly cabecalhoBarras = computed(() =>
    this.sel() ? ['Serviço', this.sel()!.rotulo] : ['Serviço', 'Novo', 'Em análise', 'Total'],
  );
  protected readonly tabelaEvolucao = computed(() => {
    const f = this.formato();
    return this.periodos().map((p, i) => [p, ...this.evolucao().map((s) => f(s.valores[i]))]);
  });
  protected readonly tabelaFluxo = computed(() => this.periodos().map((p, i) => [p, ...this.fluxo().map((s) => nf(s.valores[i]))]));
  protected readonly tabelaFaixas = computed(() => this.store.total().fx.map((v, i) => [FAIXAS[i], nf(v), i < 2 ? 'Dentro da meta' : 'Acima da meta']));
  protected readonly tabelaUf = computed(() => this.porUf().map((u) => [u.nome, this.formato()(u.valor)]));
  protected readonly cabecalhoEvolucao = computed(() => ['Período', ...this.evolucao().map((s) => s.nome)]);
  protected readonly cabecalhoFluxo = computed(() => ['Período', ...this.fluxo().map((s) => s.nome)]);

  private readonly porUnidade = computed(() => grupo(this.store.atual(), (l) => l.ui));
  protected readonly ranking = computed<Celula[][]>(() =>
    this.porUnidade().map((r) => [UNIDADES[r.k].n, r.novo, r.anal, r.and, r.dec, Math.round(r.idade), r.and ? (r.acima / r.and) * 100 : 0]),
  );
  protected readonly analistas = computed<Celula[][]>(() => {
    const porU = new Map(this.porUnidade().map((r) => [r.k, r]));
    return ANALISTAS.filter((x) => porU.has(x.ui))
      .map((x) => {
        const r = porU.get(x.ui)!;
        return [x.n, UNIDADES[x.ui].n, Math.round(r.anal * x.w), Math.round(r.idade * x.age), Math.min(99, (r.and ? (r.acima / r.and) * 100 : 0) * x.age), Math.round(r.dec * x.w), x.ciclo];
      })
      .filter((l) => l[2]);
  });
}
