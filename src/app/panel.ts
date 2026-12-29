import { Component, computed, inject, signal } from '@angular/core';
import { Card } from './card';
import { Columns, DataTable, DotBars, HBars, Legend, Serie, Treemap } from './charts';
import { DIAS_MES, FAIXAS_INI, MESES, SERVICOS, UNIDADES, acimaDe, agg, grupo, nf, pct, sum } from './data';
import { INDICADORES } from './metrics';
import { Resumo } from './resumo';
import { UfMap } from './uf-map';
import { BANDAS, NormalCurve, estatistica, faixaDe } from './normal';
import { Celula, Coluna, SortTable } from './sort-table';
import { Store } from './store';

const NOVO = 'var(--c-novo)';
const ANAL = 'var(--c-anal)';
const DEVO = 'var(--pf-grey-300)';
const OK = 'var(--c-graf-ok)';
const ERRO = 'var(--c-err)';
const FAIXAS = ['0–7 dias', '8–14 dias', '15–21 dias', '22–42 dias', '43–60 dias', '61 dias ou mais'];

@Component({
  selector: 'app-panel',
  imports: [Card, Resumo, UfMap, NormalCurve, Columns, DotBars, HBars, Treemap, Legend, DataTable, SortTable],
  templateUrl: './panel.html',
})
export class Panel {
  protected readonly store = inject(Store);
  protected readonly nf = nf;
  protected readonly verTodas = signal(false);
  /** Por UF: alterna entre o gráfico de pontos e a matriz (mapa em blocos) dentro do próprio card */
  protected readonly mapaUf = signal(false);
  /** Processos por UF e Tempo médio por faixa: visão de curva normal */
  protected readonly curvaUf = signal(false);
  protected readonly curvaFaixas = signal(false);
  /** Serviço × status: tabela ou mapa de árvore */
  protected readonly servGrafico = signal(false);
  /** Ranking: tabela ou barras empilhadas */
  protected readonly rankGrafico = signal(false);
  protected readonly porPagina = 10;
  private readonly pagina = signal(0);
  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.ranking().length / this.porPagina)));
  /** página efetiva (volta para a última se os filtros reduzirem o ranking) */
  protected readonly pagRank = computed(() => Math.min(this.pagina(), this.paginas() - 1));
  /** até 3 números de página, centrados na atual */
  protected readonly numerosPagina = computed(() => {
    const n = Math.min(3, this.paginas());
    const ini = Math.min(Math.max(this.pagRank() - 1, 0), this.paginas() - n);
    return Array.from({ length: n }, (_, i) => ini + i);
  });
  protected irPagina(p: number) {
    this.pagina.set(Math.min(Math.max(p, 0), this.paginas() - 1));
  }
  protected readonly cabecalhoServico = ['Serviço', 'Aguardando análise', 'Em análise', 'Devolvido', 'Em andamento', 'Em recurso', 'Decididas', 'Canceladas'];
  protected readonly serie: Serie[] = [
    { nome: 'Aguardando análise', cor: NOVO },
    { nome: 'Em análise', cor: ANAL },
    { nome: 'Devolvido ao solicitante', cor: DEVO },
  ];
  protected readonly faixas = FAIXAS;
  private readonly colunasBase: Coluna[] = [
    { nome: 'Unidade' }, { nome: 'Aguardando análise', tipo: 'num' }, { nome: 'Em análise', tipo: 'num' }, { nome: 'Devolvido', tipo: 'num' },
    { nome: 'Em andamento', tipo: 'num' }, { nome: 'Decididas', tipo: 'num' }, { nome: 'Tempo médio (dias)', tipo: 'tempo' }, { nome: '% acima da média nacional', tipo: 'pct' },
  ];

  /** ranking: o indicador sem coluna própria ganha uma coluna extra, que passa a ordenar a tabela */
  protected readonly colunasRank = computed<Coluna[]>(() => {
    const m = this.sel();
    const base = m && m.colRank === 8 ? [...this.colunasBase, { nome: m.rotulo, tipo: 'num' as const }] : this.colunasBase;
    return this.store.faixa() >= 0 ? [...base, { nome: 'Na faixa ' + FAIXAS[this.store.faixa()], tipo: 'num' as const }] : base;
  });
  /** métrica do indicador clicado (null = visão geral) */
  protected readonly sel = computed(() => {
    const k = this.store.indicador();
    return k ? INDICADORES[k] : null;
  });
  protected readonly dias = (v: number) => Math.round(v) + ' d';
  protected readonly formato = computed(() => this.sel()?.formato ?? nf);
  protected readonly media = this.store.mediaNacional;

  protected readonly serieMeta = computed<Serie[]>(() => [
    { nome: 'Igual ou abaixo da média nacional', cor: OK },
    { nome: 'Acima da média nacional', cor: ERRO },
  ]);

  // ── Serviço × status
  protected readonly servicos = computed(() => {
    const m = this.sel();
    const srv = grupo(this.store.atual(), (l) => l.s, this.store.fluxo(), this.store.k()).sort((x, y) => (m ? m.valor(y) - m.valor(x) : y.and - x.and));
    const mx = Math.max(1, ...srv.map((r) => Math.max(r.novo, r.anal)));
    const calor = (v: number) => `rgba(193,149,21,${(0.08 + (v / mx) * 0.42).toFixed(2)})`;
    return srv.map((r) => ({ ...r, nome: SERVICOS[r.k], calorNovo: calor(r.novo), calorAnal: calor(r.anal), ind_: m ? m.valor(r) : 0 }));
  });
  protected readonly totalServicos = computed(() => this.store.total());
  /** indicador sem coluna própria na tabela: ganha uma coluna extra com o seu valor */
  protected readonly colunaExtra = computed(() => {
    const m = this.sel();
    return m && m.colServico === undefined ? m : null;
  });
  protected readonly totalExtra = computed(() => this.colunaExtra()?.valor(this.store.total()) ?? 0);
  protected readonly itensTreemap = computed(() => {
    const m = this.sel();
    return this.servicos().map((r) => ({ nome: r.nome, valor: m ? m.valor(r) : r.and }));
  });

  // ── Por UF (ignora UF e unidade: a UF filtrada fica em destaque)
  protected readonly todasUf = computed(() => {
    const m = this.sel();
    return grupo(this.store.semGeo(), (l) => UNIDADES[l.ui].uf, this.store.semGeoFluxo(), this.store.k())
      .map((r) => ({ nome: r.k, valor: m ? m.valor(r) : r.and }))
      .sort((x, y) => y.valor - x.valor);
  });
  /** média e desvio-padrão das 27 UFs: definem as 4 faixas de cor */
  protected readonly estUf = computed(() => estatistica(this.todasUf().map((u) => ({ nome: u.nome, valor: u.valor }))));
  protected readonly porUf = computed(() => {
    const { mu, sd } = this.estUf();
    return (this.verTodas() ? this.todasUf() : this.todasUf().slice(0, 15)).map((u) => ({ ...u, cor: BANDAS[faixaDe(u.valor, mu, sd)] }));
  });
  protected readonly legendaUf = computed(() => {
    const { mu, sd } = this.estUf();
    const f = this.formato();
    const n = (v: number) => f(Math.max(0, v));
    return [`Abaixo de ${n(mu - sd)}`, `${n(mu - sd)} a ${n(mu)}`, `${n(mu)} a ${n(mu + sd)}`, `Acima de ${n(mu + sd)}`].map((t, i) => ({ t, cor: BANDAS[i] }));
  });
  /** distribuição do tempo de atendimento por faixa de dias, para a curva normal */
  protected readonly pontosFaixas = computed(() => this.fxSel().map((v, i) => ({ nome: FAIXAS[i], valor: [4, 11, 18, 32, 51, 70][i], peso: v })));
  protected readonly resumoUf = computed(() => {
    const u = this.porUf();
    const f = this.formato();
    if (u.length < 2) return '';
    const rot = (this.sel()?.rotulo ?? 'em andamento').toLowerCase();
    const dif = u[0].valor - u[1].valor;
    return `${u[0].nome} lidera com ${f(u[0].valor)} ${rot} — ${f(dif)} acima de ${u[1].nome} (${f(u[1].valor)}). As ${u.length} UFs somam ${f(sum(u.map((x) => x.valor)))} solicitações.`;
  });

  // ── séries mensais e diárias (carga na data de referência)
  private readonly porMes = computed(() => MESES.map((_, m) => agg(this.store.todos().filter((l) => l.m == m))));

  // série diária: 60 dias corridos até 17/12/2026
  private readonly porDia = computed(() => {
    const dias: Date[] = [];
    for (let i = 59; i >= 0; i--) dias.push(new Date(2026, 11, 17 - i));
    const meses = this.porMes();
    const dd = (n: number) => String(n).padStart(2, '0');
    return dias.map((d, i) => {
      const m = Math.min(MESES.length - 1, Math.max(0, d.getMonth() - 5));
      const r = meses[m], ruido = 1 + Math.sin(i * 1.7) * 0.04, k = DIAS_MES[m];
      return { l: `${dd(d.getDate())}/${dd(d.getMonth() + 1)}`, novo: r.novo * ruido, anal: r.anal * ruido, devo: r.devo * ruido, ent: (r.ent / k) * ruido, dec: (r.dec / k) * (2 - ruido), canc: (r.canc / k) * ruido, concl: (r.concl / k) * ruido };
    });
  });

  protected readonly periodos = computed(() => (this.store.diaria() ? this.porDia().map((d) => d.l) : MESES));
  protected readonly evolucao = computed(() => {
    const m = this.sel();
    if (m) return [{ nome: m.rotulo, cor: NOVO, valores: this.porMes().map(m.valor) }];
    const dados: { novo: number; anal: number; devo: number }[] = this.store.diaria() ? this.porDia() : this.porMes();
    return [
      { nome: 'Aguardando análise', cor: NOVO, valores: dados.map((d) => d.novo) },
      { nome: 'Em análise', cor: ANAL, valores: dados.map((d) => d.anal) },
      { nome: 'Devolvido ao solicitante', cor: DEVO, valores: dados.map((d) => d.devo) },
    ];
  });

  // ── Tempo médio de atendimento por faixa de dias, com a média nacional
  /** Aguardando análise / Em análise: a distribuição por faixa é repartida pela parcela do indicador; os demais não alteram a base */
  protected readonly fxSel = computed(() => {
    const t = this.store.total(), k = this.store.indicador();
    const f = k === 'novo' ? t.novo : k === 'anal' ? t.anal : t.ba;
    return t.fx.map((v) => (t.ba ? (v * f) / t.ba : 0));
  });
  protected readonly baseFaixas = computed(() => sum(this.fxSel()));
  protected readonly subFaixas = computed(() => 'Quantidade de dias da solicitação até data atual ou conclusão do processo, excluído o período em que foi devolvido para o solicitante.');
  protected readonly faixasValores = computed(() => [{ nome: 'Solicitações', cor: '', valores: this.fxSel() }]);
  protected readonly coresFaixa = computed(() => FAIXAS_INI.map((ini) => (ini > this.media() ? ERRO : OK)));
  protected readonly refMedia = computed(() => {
    const m = this.media();
    const i = Math.max(0, FAIXAS_INI.findIndex((ini, k) => m < (FAIXAS_INI[k + 1] ?? 91)));
    const fim = FAIXAS_INI[i + 1] ?? 91;
    const pos = (i + Math.min(1, (m - FAIXAS_INI[i]) / (fim - FAIXAS_INI[i]))) / FAIXAS_INI.length;
    return { pos, texto: `Média nacional: ${m} dias` };
  });

  // ── visões de tabela
  protected readonly cabecalhoEvolucao = computed(() => ['Período', ...this.evolucao().map((s) => s.nome)]);
  protected readonly tabelaEvolucao = computed(() => {
    const f = this.formato();
    return this.periodos().map((p, i) => [p, ...this.evolucao().map((s) => f(s.valores[i]))]);
  });
  protected readonly tabelaFaixas = computed(() => {
    const fx = this.fxSel(), base = this.baseFaixas();
    return fx.map((v, i) => [FAIXAS[i], nf(v), pct(v, base), FAIXAS_INI[i] > this.media() ? 'Acima da média nacional' : 'Igual ou abaixo da média nacional']);
  });
  protected readonly tabelaUf = computed(() => this.porUf().map((u) => [u.nome, this.formato()(u.valor)]));

  protected readonly ranking = computed<Celula[][]>(() => {
    const f = this.store.faixa();
    return grupo(this.store.atual(), (l) => l.ui, this.store.fluxo(), this.store.k())
      .filter((r) => f < 0 || r.fx[f] > 0)
      .map((r) => [
        UNIDADES[r.k].n, r.novo, r.anal, r.devo, r.and, r.dec, Math.round(r.idade), r.ba ? (acimaDe(r.fx, this.media()) / r.ba) * 100 : 0,
        ...(this.sel()?.colRank === 8 ? [this.sel()!.valor(r)] : []),
        ...(f >= 0 ? [r.fx[f]] : []),
      ]);
  });
  /** clique numa faixa: filtra as unidades que têm solicitações nela, da maior para a menor quantidade (CA 11.8) */
  protected escolherFaixa(i: number) {
    const novo = this.store.faixa() === i ? -1 : i;
    this.store.faixa.set(novo);
    this.store.ordem.update((o) => ({ ...o, rank: [novo >= 0 ? this.colunasRank().length - 1 : this.sel()?.colRank ?? 4, -1] }));
  }

  /** SR e delegacias (só as das UFs selecionadas) para o seletor do bloco Serviço × status */
  protected readonly unidadesLista = computed(() => {
    const ufs = this.store.ufsSel();
    return UNIDADES.map((u, i) => ({ i, n: u.n, uf: u.uf })).filter((u) => !ufs.length || ufs.includes(u.uf));
  });
  protected readonly resumoUnidades = computed(() => {
    const n = this.store.unidadesSel().map((i) => UNIDADES[i].n);
    return n.length === 0 ? 'Selecione' : n.length <= 2 ? n.join(', ') : n.length + ' selecionadas';
  });
  protected readonly servicoSel = computed(() => this.store.servicosSel().map((i) => SERVICOS[i]));
  protected escolherServico(nome: string) {
    this.store.alternarServico(SERVICOS.indexOf(nome));
  }

  protected readonly itensRank = computed(() =>
    grupo(this.store.atual(), (l) => l.ui, this.store.fluxo(), this.store.k())
      .sort((x, y) => (this.sel() ? this.sel()!.valor(y) - this.sel()!.valor(x) : y.and - x.and))
      .slice(this.pagRank() * this.porPagina, (this.pagRank() + 1) * this.porPagina)
      .map((r) => ({ nome: UNIDADES[r.k].n, valores: this.sel() ? [this.sel()!.valor(r)] : [r.novo, r.anal, r.devo] })),
  );
  protected readonly serieRank = computed<Serie[]>(() => (this.sel() ? [{ nome: this.sel()!.rotulo, cor: NOVO }] : this.serie));

  protected escolherUf(uf: string) {
    this.store.alternarUf(uf);
  }
}
