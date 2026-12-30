import { Component, computed, inject, signal } from '@angular/core';
import { DIAS_MES, UNIDADES, agg, grupo, nf, pct } from './data';
import { CountUp } from './count-up';
import { Store } from './store';

export interface Delta {
  texto: string;
  classe: 'up' | 'down' | '';
  icone: string;
}

/** Variação sobre o mês anterior; inv = subir é ruim. */
export function delta(a: number, b: number, inv = false): Delta {
  if (!b) return { texto: '— sem base de comparação', classe: '', icone: '' };
  const p = ((a - b) / b) * 100;
  if (+Math.abs(p).toFixed(1) === 0) return { texto: 'Sem variação vs mês anterior', classe: '', icone: '' };
  const sobe = p > 0;
  const bom = inv ? !sobe : sobe;
  return {
    texto: `${sobe ? '+' : '−'}${Math.abs(p).toFixed(1).replace('.', ',')}% vs mês anterior`,
    classe: bom ? 'up' : 'down',
    icone: `figma/seta-${sobe ? 'sobe' : 'desce'}-${bom ? 'verde' : 'vermelha'}.svg`,
  };
}

// Medidor semicircular (Figma 38478:3185): trilha 434,95 × 217,64 com faixa de 17,41px e pontas arredondadas
const G_CX = 217.473, G_CY = 217.64, G_R = 208.77;
const pt = (t: number) => [G_CX - G_R * Math.cos(Math.PI * t), G_CY - G_R * Math.sin(Math.PI * t)].map((v) => +v.toFixed(2));

@Component({
  selector: 'app-resumo',
  imports: [CountUp],
  host: { style: 'display:block', '[class.escuro]': 'store.escuro()', '(document:keydown.escape)': 'modal.set(false); tempoAberto.set(false); recAberto.set(false)', '(document:click)': 'fora($event)' },
  template: `@let a = store.total();
    <section class="visao" aria-label="Visão geral da carga de processos">
      <img class="visao-escudo" [src]="escuro() ? 'figma/escudo-hero-escuro.svg' : 'figma/escudo-hero.svg'" alt="" width="269" height="319" />
      <div class="v-top">
        <div class="v-esq">
          <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'ent'" (click)="store.selecionar('ent'); irParaDados()">
            <span class="vc-h"><span class="ib" style="background:#E3C79E"><img [src]="escuro() ? 'figma/entradas-escuro.svg' : 'figma/entradas.svg'" alt="" width="18" height="18" /></span>Entradas</span>
            <span class="vc-b"><strong [countUp]="'' + (nf(a.ent))"></strong><span class="vc-n" [countUp]="'média de ' + (nf(a.ent / store.dias())) + ' por dia'"></span></span>
            <span class="dl" [class]="d().ent.classe">@if (d().ent.icone) {<img [src]="ic(d().ent.icone)" alt="" width="16" height="10" />}<span [countUp]="d().ent.texto"></span></span>
          </button>
          <div class="vc-w">
            <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'concl'" (click)="store.selecionar('concl'); irParaDados()">
              <span class="vc-h"><span class="ib" style="background:#E3C79E"><img [src]="escuro() ? 'figma/concluidas.svg' : 'figma/concluidas.svg'" alt="" width="15" height="15" /></span>Concluídas</span>
              <span class="vc-b"><strong [countUp]="'' + (nf(a.concl))"></strong><span class="vc-n" [countUp]="'' + (pct(a.concl, a.ent)) + ' das entradas'"></span><span class="vc-n" [countUp]="'média de ' + (nf(a.concl / store.dias())) + ' por dia'"></span></span>
              <span class="dl" [class]="d().concl.classe">@if (d().concl.icone) {<img [src]="ic(d().concl.icone)" alt="" width="16" height="10" />}<span [countUp]="d().concl.texto"></span></span>
            </button>
            <span class="info info-c" tabindex="0" aria-label="Deferidas + Indeferidas sem recurso + Recursos decididos"><img src="figma/info-circulo.svg" alt="" width="16" height="16" /><span class="info-t" role="tooltip">Deferidas + Indeferidas sem recurso + Recursos decididos</span></span>
          </div>
        </div>

        <div class="arco" role="img" [attr.aria-label]="'Em andamento: ' + nf(a.and) + ' processos, ' + pct(a.and, a.ent) + ' das entradas'">
          <div class="gauge-box">
            <div class="gauge" aria-hidden="true">
              <img class="g-escala" [src]="escuro() ? 'figma/gauge-escala-escuro.svg' : 'figma/gauge-escala.svg'" alt="" width="502.001" height="238.514" />
              <img class="g-trilha" src="figma/gauge-trilha.svg" alt="" width="435" height="218" />
              <svg class="g-prog" viewBox="0 0 434.946 217.64" width="435" height="218">
                @if (medidor().cinza) {<path pathLength="1" [attr.d]="medidor().cinza" [attr.stroke]="escuro() ? '#D2D1D1' : '#929292'" />}
                @if (medidor().verde) {<path pathLength="1" [attr.d]="medidor().verde" [attr.stroke]="escuro() ? '#38CA4F' : '#1A932E'" />}
              </svg>
              <span class="gl gl0">0</span><span class="gl gl25">25</span><span class="gl gl50">50</span><span class="gl gl75">75</span><span class="gl gl100">100</span>
              <div class="arco-t">
                <span class="at1">Em Andamento</span>
                <strong class="at2" [countUpMs]="1100" [countUp]="'' + (nf(a.and))"></strong>
                <span class="at3">carga de processos</span>
                <span class="at4" title="Em andamento ÷ Entradas no período" [countUpMs]="1100" [countUp]="'' + (pct(a.and, a.ent))"></span>
                <span class="at5">das entradas</span>
              </div>
            </div>
          </div>
        </div>

        <div class="v-dir">
          <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'novo'" (click)="store.selecionar('novo'); irParaDados()">
            <span class="vc-h"><span class="ib" style="background:#B4CDE7"><img [src]="escuro() ? 'figma/escuro-aguardando.svg' : 'figma/aguardando-2.svg'" alt="" width="18" height="18" /></span>Aguardando Análise</span>
            <span class="vc-b"><strong [countUp]="'' + (nf(a.novo))"></strong><span class="vc-n" [countUp]="'' + (pct(a.novo, a.ent)) + ' das entradas'"></span></span>
            <span class="dl" [class]="d().novo.classe">@if (d().novo.icone) {<img [src]="ic(d().novo.icone)" alt="" width="16" height="10" />}<span [countUp]="d().novo.texto"></span></span>
          </button>
          <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'anal'" (click)="store.selecionar('anal'); irParaDados()">
            <span class="vc-h"><span class="ib" style="background:#B4CDE7"><img [src]="escuro() ? 'figma/escuro-busca.svg' : 'figma/em-analise-2.svg'" alt="" width="18" height="18" /></span>Em Análise</span>
            <span class="vc-b"><strong [countUp]="'' + (nf(a.anal))"></strong><span class="vc-n" [countUp]="'' + (pct(a.anal, a.ent)) + ' das entradas'"></span></span>
            <span class="dl" [class]="d().anal.classe">@if (d().anal.icone) {<img [src]="ic(d().anal.icone)" alt="" width="16" height="10" />}<span [countUp]="d().anal.texto"></span></span>
          </button>
        </div>
      </div>
    </section>

    <div class="baixo">
      <div class="faixa">
        <div class="fx-row">
          <button type="button" class="fr-card fr-dev" [attr.aria-pressed]="store.indicador() === 'devo'" (click)="store.selecionar('devo'); irParaDados()">
            <span class="fr-h"><span class="fr-ib" style="border-color:#E1AD62"><img src="figma/faixa-devolvido.svg" alt="" width="18" height="18" /></span>Devolvido ao Solicitante</span>
            <span class="fr-v"><strong [countUp]="'' + (nf(a.devo))"></strong><small [countUp]="'' + (pct(a.devo, a.ent)) + ' das entradas'"></small></span>
            <span class="dl" [class]="d().devo.classe">@if (d().devo.icone) {<img [src]="d().devo.icone" alt="" width="16" height="10" />}<span [countUp]="d().devo.texto"></span></span>
          </button>
          <button type="button" class="fr-card fr-canc" [attr.aria-pressed]="store.indicador() === 'canc'" (click)="store.selecionar('canc'); irParaDados()">
            <span class="fr-h fr-h48"><span class="fr-ib" style="border-color:#6A6D7C"><img src="figma/canceladas.svg" alt="" width="18" height="18" /></span>Canceladas</span>
            <span class="fr-v"><strong [countUp]="'' + (nf(a.canc))"></strong><small class="cz">desistências do solicitante</small></span>
            <span class="dl" [class]="d().canc.classe">@if (d().canc.icone) {<img [src]="d().canc.icone" alt="" width="16" height="10" />}<span [countUp]="d().canc.texto"></span></span>
          </button>

          <div class="fr-card fr-dec">
            <div class="fr-dec-l">
              <button type="button" class="fr-dec-t" [attr.aria-pressed]="store.indicador() === 'dec'" (click)="store.selecionar('dec'); irParaDados()">
                <span class="fr-h"><span class="fr-ib" style="border-color:#E1AD62"><img src="figma/faixa-decididas.svg" alt="" width="18" height="18" /></span>Decididas</span>
                <span class="fr-dec-n">
                  <strong [countUp]="'' + (nf(a.dec))"></strong>
                  <span class="fr-dec-p"><strong title="Decididas ÷ Entradas no período" [countUp]="'' + (pct(a.dec, a.ent))"></strong><small>das entradas</small></span>
                </span>
              </button>
              <span class="info" tabindex="0" aria-label="Decididas = deferidas + indeferidas no período. O percentual é decididas ÷ entradas."><img src="figma/info-circulo.svg" alt="" width="16" height="16" /><span class="info-t" role="tooltip">Decididas = deferidas + indeferidas no período. O percentual é decididas ÷ entradas.</span></span>
            </div>
            <div class="fr-dec-r">
              <button type="button" class="fr-def" [attr.aria-pressed]="store.indicador() === 'def'" (click)="store.selecionar('def'); irParaDados()">
                <b [countUp]="'' + (nf(a.def))"></b>
                <span class="fr-def-b"><span class="fr-p" [countUp]="'' + (pct(a.def, a.dec))"></span><span>Deferidas</span></span>
              </button>
              <div class="fr-ind" [class.com-pop]="recAberto()">
                <button type="button" class="fr-ind-b" [attr.aria-pressed]="store.indicador() === 'ind'" (click)="store.selecionar('ind'); irParaDados()">
                  <b [countUp]="'' + (nf(a.ind))"></b>
                  <span class="fr-ind-p"><span class="fr-p" [countUp]="'' + (pct(a.ind, a.dec))"></span><span>Indeferidas</span></span>
                </button>
                <button type="button" class="fr-rec" [attr.aria-pressed]="store.indicador() === 'irec'" [attr.aria-expanded]="recAberto()" (click)="store.selecionar('irec'); recAberto.set(!recAberto())" title="Indeferidas com recurso interposto">
                  <span class="fr-rec-t"><b [countUp]="'' + (nf(a.irec))"></b><span>com Recurso</span></span>
                  <span class="fr-p" [countUp]="'' + (pct(a.irec, a.ind))"></span>
                </button>
                @if (recAberto()) {
                  <div class="rec-pop" role="region" aria-label="Detalhe de com Recurso">
                    <p class="rec-pop-t">com Recurso</p>
                    <button type="button" class="rec-x" aria-label="Fechar" (click)="recAberto.set(false)"><img src="figma/fechar-branco.svg" alt="" width="14" height="14" /></button>
                    <div class="rec-pop-l">
                      <p>{{ pct(a.irec, a.ent) }} das entradas</p>
                      <p>{{ nf(a.mant) }} | {{ pct(a.mant, a.rdec) }} decisões mantidas</p>
                      <p>{{ nf(a.rev) }} | {{ pct(a.rev, a.rdec) }} decisões revisadas</p>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="v-4">
        <div class="tmp" [class.com-un]="store.unidadesSel().length">
          <div class="tm-c">
            <div class="tm-h"><span class="ib ib-w"><img src="figma/relogio.svg" alt="" width="18" height="18" /></span><span class="tm-t">Tempo médio de atendimento</span>
              <span class="info" tabindex="0" aria-label="Quantidade de dias da solicitação até data atual ou de conclusão do processo, excluído o período em que foi devolvido para o solicitante."><img src="figma/info-circulo.svg" alt="" width="18" height="18" /><span class="info-t" role="tooltip">Quantidade de dias da solicitação até data atual ou de conclusão do processo, excluído o período em que foi devolvido para o solicitante.</span></span>
            </div>
            <strong [countUp]="'' + (nf(a.idade)) + ' dias'"></strong>
            <small [countUp]="'' + (cmpNacional())"></small>
            <span class="dl" [class]="d().tempo.classe">@if (d().tempo.icone) {<img [src]="d().tempo.icone" alt="" width="16" height="10" />}<span [countUp]="d().tempo.texto"></span></span>
          </div>
          <span class="tm-sep" aria-hidden="true"></span>
          <div class="tm-dir">
            <div class="tm-c">
              <div class="tm-h"><span class="ib ib-w"><img src="figma/tm-pizza.svg" alt="" width="17.33" height="17.33" /></span><span class="tm-t">Média nacional no período</span></div>
              <strong>{{ nf(store.mediaNacional()) }} dias</strong>
              <small>Todas as unidades · últimos 12 meses</small>
              <span class="dl" [class]="d().nacional.classe">@if (d().nacional.icone) {<img [src]="d().nacional.icone" alt="" width="16" height="10" />}<span>{{ d().nacional.texto }}</span></span>
            </div>
            <div class="tm-c tm-un">
              <div class="tm-h"><span class="ib ib-w"><img src="figma/tm-barras.svg" alt="" width="21.5" height="21.5" /></span><span class="tm-t">Média da(s) unidade(s) selecionada(s) no período</span></div>
              @if (store.unidadesSel().length) {
                <span class="mc-un"><span class="un-chip">UN: <b>{{ rotuloUn() }}</b></span><span class="tm-un-v"><strong>{{ nf(a.idade) }} dias</strong><small>{{ cmpNacional() }}</small></span></span>
              } @else {
                <p class="tm-vazio">Selecione uma ou mais UNs</p>
              }
              <span class="tm-f">
                <span class="dl" [class]="store.unidadesSel().length ? d().tempo.classe : ''">@if (store.unidadesSel().length && d().tempo.icone) {<img [src]="d().tempo.icone" alt="" width="16" height="10" />}<span>{{ store.unidadesSel().length ? d().tempo.texto : '' }}</span></span>
                <button type="button" class="link" [disabled]="!store.unidadesSel().length" (click)="modal.set(true)">ver mais</button>
              </span>
            </div>
          </div>
        </div>
      </div>
      <hr class="regua" />
    </div>
    @if (modal()) {
      <div class="modal-fundo" (click)="modal.set(false)">
        <div class="modal-un" role="dialog" aria-modal="true" aria-labelledby="mUnT" (click)="$event.stopPropagation()">
          <div class="modal-un-h">
            <p id="mUnT">Média da(s) unidade(s) selecionada(s) no período</p>
            <button type="button" class="modal-x" aria-label="Fechar" (click)="modal.set(false)" autofocus><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </div>
          <div class="modal-un-g">
            @for (u of unidadesDetalhe(); track u.nome) {
              <div class="un-card">
                <span class="mc-un"><span class="un-chip">UN: <b>{{ u.nome }}</b></span><strong>{{ nf(u.idade) }}</strong></span>
                <small>{{ u.cmp }}</small>
                <span class="dl" [class]="u.delta.classe">@if (u.delta.icone) {<img [src]="u.delta.icone" alt="" width="16" height="10" />}<span>{{ u.delta.texto }}</span></span>
              </div>
            }
          </div>
        </div>
      </div>
    }`,
})
export class Resumo {
  protected readonly store = inject(Store);
  protected readonly modal = signal(false);
  /** card Tempo médio de atendimento por faixa de dias, aberto ao clicar no card */
  protected readonly tempoAberto = signal(false);
  /** card de detalhe de Indeferidas com recurso */
  protected readonly recAberto = signal(false);
  protected fora(e: Event) {
    const alvo = e.target as Element;
    if (!alvo.closest('.mc-w') && !alvo.closest('.modal-fundo')) this.tempoAberto.set(false);
    if (!alvo.closest('.fr-ind')) this.recAberto.set(false);
  }
  /** unidades do modal: as selecionadas; sem seleção, as das UFs escolhidas; senão, as 4 maiores em andamento */
  protected readonly unidadesDetalhe = computed(() => {
    const st = this.store;
    const m = st.mes();
    const todas = grupo(st.atual(), (l) => l.ui);
    const ufs = st.ufsSel();
    let escolhidas = st.unidadesSel().length ? todas.filter((g) => st.unidadesSel().includes(g.k)) : ufs.length ? todas.filter((g) => ufs.includes(UNIDADES[g.k].uf)) : [...todas].sort((x, y) => y.and - x.and).slice(0, 4);
    const nac = st.mediaNacional();
    return escolhidas.map((g) => {
      const ant = st.periodo() == 'mes' && m > 0 ? agg(st.todos().filter((l) => l.m == m - 1 && l.ui == g.k)) : null;
      const p = nac ? ((Math.round(g.idade) - nac) / nac) * 100 : 0;
      return {
        nome: UNIDADES[g.k].n,
        idade: g.idade,
        cmp: `${Math.abs(p).toFixed(1).replace('.', ',')}% ${p >= 0 ? 'acima' : 'abaixo'} da média nacional (${nac} dias)`,
        delta: ant ? delta(g.idade, ant.idade, true) : delta(1, 0),
      };
    });
  });
  protected readonly rotuloUn = computed(() => {
    const u = this.store.unidadesSel();
    return u.length === 1 ? UNIDADES[u[0]].n : u.length > 1 ? u.length + ' unidades' : this.store.ufsSel().length ? this.store.ufsSel().join(', ') : 'Todas';
  });
  protected readonly nf = nf;
  protected readonly pct = pct;
  protected readonly Math = Math;
  protected readonly escuro = this.store.escuro;
  /** ícone de tendência do hero: versão para fundo escuro */
  protected ic(i: string) {
    return this.store.escuro() && i ? i.replace('.svg', '-escuro.svg') : i;
  }

  /** leva a rolagem até os gráficos/dados logo abaixo dos indicadores */
  protected irParaDados(alvo = 'app-panel .sel-ind') {
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(alvo)?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' });
  }
  /** verde = Em andamento ÷ Entradas (0 a 100); cinza = o restante */
  protected readonly medidor = computed(() => {
    const a = this.store.total();
    const t = a.ent ? Math.min(1, Math.max(0, a.and / a.ent)) : 0;
    const [x, y] = pt(t);
    const [x0, y0] = pt(0), [x1, y1] = pt(1);
    return {
      verde: t > 0 ? `M${x0} ${y0}A${G_R} ${G_R} 0 0 1 ${x} ${y}` : '',
      cinza: t < 1 ? `M${x} ${y}A${G_R} ${G_R} 0 0 1 ${x1} ${y1}` : '',
    };
  });

  protected readonly rotuloUnidades = computed(() => {
    const u = this.store.unidadesSel().map((i) => UNIDADES[i].n);
    const ufs = this.store.ufsSel();
    return u.length ? 'Média de ' + u.join(', ') : ufs.length ? 'Média das unidades de ' + ufs.join(', ') : 'Média de todas as unidades';
  });
  /** % acima ou abaixo da média nacional (CA 5.3) */
  protected readonly cmpNacional = computed(() => {
    const m = this.store.mediaNacional(), v = Math.round(this.store.total().idade);
    if (!m) return '–';
    const p = ((v - m) / m) * 100;
    return `${Math.abs(p).toFixed(1).replace('.', ',')}% ${p >= 0 ? 'acima' : 'abaixo'} da média nacional`;
  });

  /** variação sobre o mês anterior (só no período Mês) */
  protected readonly d = computed(() => {
    const m = this.store.mes();
    const a = this.store.total();
    const ant = this.store.periodo() == 'mes' && m > 0 ? agg(this.store.todos().filter((l) => l.m == m - 1)) : null;
    const dias = this.store.dias();
    const sem = delta(1, 0);
    const est = (k: 'novo' | 'anal' | 'devo', inv = true) => (ant ? delta(a[k], ant[k], inv) : sem);
    const flu = (k: 'ent' | 'canc' | 'concl', inv = false) => (ant ? delta(a[k] / dias, ant[k] / DIAS_MES[m - 1], inv) : sem);
    // % acima da média nacional atual, aplicada à distribuição do mês anterior
    return {
      novo: est('novo'),
      anal: est('anal'),
      devo: est('devo'),
      tempo: ant ? delta(a.idade, ant.idade, true) : sem,
      nacional: ant && this.store.semGeoAnterior().length ? delta(this.store.nacional().idade, agg(this.store.semGeoAnterior()).idade, true) : sem,
      ent: flu('ent'),
      canc: flu('canc', true),
      concl: flu('concl'),
    };
  });
}