import { Component, computed, inject } from '@angular/core';
import { DIAS_MES, acimaDe, agg, nf, pct } from './data';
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
  const sobe = p >= 0;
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
  host: { style: 'display:block', '[class.escuro]': 'store.escuro()' },
  template: `@let a = store.total();
    @let ac = store.acima();
    <section class="visao" aria-label="Visão geral do estoque">
      <img class="visao-escudo" [src]="escuro() ? 'figma/escudo-hero-escuro.svg' : 'figma/escudo-hero.svg'" alt="" width="269" height="319" />
      <div class="v-top">
        <button type="button" class="vc vc-ec" [attr.aria-pressed]="store.indicador() === 'ent'" (click)="store.selecionar('ent'); irParaDados()">
          <span class="vc-h"><span class="ib" style="background:#E3C79E"><img [src]="escuro() ? 'figma/entradas-escuro.svg' : 'figma/entradas.svg'" alt="" width="18" height="18" /></span><span>Entradas e<br />Concluídas</span></span>
          <span class="ec-b">
            <span class="ec-n"><strong [countUp]="'' + (nf(a.ent))"></strong><span>Entradas</span></span>
            <span class="ec-p"><strong [class.peq]="pct(a.concl, a.ent).length > 5" [countUp]="'' + (pct(a.concl, a.ent))"></strong><span [countUp]="'' + (nf(a.concl)) + ' Concluídas'"></span></span>
          </span>
          <span class="dl" [class]="d().ent.classe">@if (d().ent.icone) {<img [src]="ic(d().ent.icone)" alt="" width="16" height="10" />}<span [countUp]="d().ent.texto"></span></span>
        </button>

        <div class="arco" role="img" [attr.aria-label]="'Em andamento: ' + nf(a.and) + ' processos. ' + pct(ac.qb, ac.base) + ' igual ou abaixo da média nacional'">
          <div class="gauge-box">
            <div class="gauge" aria-hidden="true">
              <img class="g-escala" [src]="escuro() ? 'figma/gauge-escala-escuro.svg' : 'figma/gauge-escala.svg'" alt="" width="502" height="239" />
              <img class="g-trilha" src="figma/gauge-trilha.svg" alt="" width="435" height="218" />
              <svg class="g-prog" viewBox="0 0 434.946 217.64" width="435" height="218">
                @if (medidor().cinza) {<path pathLength="1" [attr.d]="medidor().cinza" [attr.stroke]="escuro() ? '#D2D1D1' : '#929292'" />}
                @if (medidor().verde) {<path pathLength="1" [attr.d]="medidor().verde" [attr.stroke]="escuro() ? '#38CA4F' : '#1A932E'" />}
              </svg>
              <span class="gl gl0">0</span><span class="gl gl25">25</span><span class="gl gl50">50</span><span class="gl gl100">100</span>
              <div class="arco-t">
                <span class="at1">Em Andamento</span>
                <strong class="at2" [countUp]="'' + (nf(a.and))"></strong>
                <span class="at3">estoque de processos</span>
                <span class="at4" title="Em andamento ÷ Entradas no período" [countUp]="'' + (pct(a.and, a.ent)) + '/100%'"></span>
                <span class="at5">Total de Entradas</span>
              </div>
            </div>
          </div>
        </div>

        <div class="v-dir">
          <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'novo'" (click)="store.selecionar('novo'); irParaDados()">
            <span class="vc-h"><span class="ib" style="background:#B4CDE7"><img [src]="escuro() ? 'figma/escuro-aguardando.svg' : 'figma/aguardando-2.svg'" alt="" width="18" height="18" /></span>Aguardando Análise</span>
            <span class="vc-b"><strong [countUp]="'' + (nf(a.novo))"></strong><span class="vc-n" [countUp]="'' + (pct(a.novo, a.and)) + ' do em andamento'"></span></span>
            <span class="dl" [class]="d().novo.classe">@if (d().novo.icone) {<img [src]="ic(d().novo.icone)" alt="" width="16" height="10" />}<span [countUp]="d().novo.texto"></span></span>
          </button>
          <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'anal'" (click)="store.selecionar('anal'); irParaDados()">
            <span class="vc-h"><span class="ib" style="background:#B4CDE7"><img [src]="escuro() ? 'figma/escuro-busca.svg' : 'figma/em-analise-2.svg'" alt="" width="18" height="18" /></span>Em Análise</span>
            <span class="vc-b"><strong [countUp]="'' + (nf(a.anal))"></strong><span class="vc-n" [countUp]="'' + (pct(a.anal, a.and)) + ' do em andamento'"></span></span>
            <span class="dl" [class]="d().anal.classe">@if (d().anal.icone) {<img [src]="ic(d().anal.icone)" alt="" width="16" height="10" />}<span [countUp]="d().anal.texto"></span></span>
          </button>
        </div>
      </div>
    </section>

    <div class="baixo">
      <div class="faixa">
        <div class="fx-row">
          <button type="button" class="fx-dev" [attr.aria-pressed]="store.indicador() === 'devo'" (click)="store.selecionar('devo'); irParaDados()">
            <span class="fx-h"><span class="ib ib-f"><img src="figma/faixa-devolvido.svg" alt="" width="18" height="18" /></span>Devolvido ao Solicitante</span>
            <span class="fx-v"><strong [countUp]="'' + (nf(a.devo))"></strong><small title="Fora da contagem de prazo" [countUp]="'' + (pct(a.devo, a.and)) + ' em andamento'"></small></span>
            <span class="dl" [class]="d().devo.classe">@if (d().devo.icone) {<img [src]="d().devo.icone" alt="" width="16" height="10" />}<span [countUp]="d().devo.texto"></span></span>
          </button>

          <div class="fx-dec">
            <div class="fx-dec-l">
              <button type="button" class="fx-dec-t" [attr.aria-pressed]="store.indicador() === 'dec'" (click)="store.selecionar('dec'); irParaDados()">
                <span class="fx-h"><span class="ib ib-f"><img src="figma/faixa-decididas.svg" alt="" width="18" height="18" /></span>Decididas</span>
                <span class="dec-n"><strong [countUp]="'' + (nf(a.dec))"></strong><i class="vs-d"></i><strong title="Decididas ÷ Entradas no período" [countUp]="'' + (pct(a.dec, a.ent))"></strong></span>
              </button>
              <span class="info" tabindex="0" aria-label="Decididas = deferidas + indeferidas no período. O percentual é decididas ÷ entradas."><img src="figma/info-circulo.svg" alt="" width="16" height="16" /><span class="info-t" role="tooltip">Deferidas + indeferidas no período; % = decididas ÷ entradas</span></span>
            </div>
            <button type="button" class="def" [attr.aria-pressed]="store.indicador() === 'def'" (click)="store.selecionar('def'); irParaDados()">
              <img class="def-e" src="figma/def-escudo.svg" alt="" width="154" height="182" />
              <span class="def-t"><b [countUp]="'' + (nf(a.def))"></b><span>Deferidas</span></span>
              <span class="def-p" [countUp]="'' + (pct(a.def, a.dec))"></span>
            </button>
            <div class="ind">
              <button type="button" class="ind-b" [attr.aria-pressed]="store.indicador() === 'ind'" (click)="store.selecionar('ind'); irParaDados()">
                <span class="ind-t"><b [countUp]="'' + (nf(a.ind))"></b><span>Indeferidas</span></span>
                <span class="ind-p" [countUp]="'' + (pct(a.ind, a.dec))"></span>
              </button>
              <button type="button" class="rec" [attr.aria-pressed]="store.indicador() === 'irec'" (click)="store.selecionar('irec'); irParaDados()" title="Indeferidas com recurso interposto">
                <span class="rec-t"><b [countUp]="'' + (nf(a.irec))"></b><span>com Recurso</span></span>
                <span [countUp]="'' + (pct(a.irec, a.ind))"></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="v-4">
        <button type="button" class="mc" aria-label="Tempo frente à média nacional" [title]="'Média nacional: ' + store.mediaNacional() + ' dias' + (store.temGeo() ? ' · média da seleção: ' + Math.round(a.idade) + ' dias' : '') + ' — não filtra o painel; limpa o indicador selecionado'" (click)="store.selecionar(''); irParaDados()">
          <span class="mc-h"><span class="ib ib-w"><img src="figma/alerta.svg" alt="" width="18" height="18" /></span>Tempo frente à média nacional</span>
          <strong [countUp]="'' + (nf(ac.qa))"></strong>
          <small [countUp]="'' + (pct(ac.qa, ac.base)) + ' acima da média nacional (' + (store.mediaNacional()) + ' dias)'"></small>
          <span class="dl" [class]="d().acima.classe">@if (d().acima.icone) {<img [src]="d().acima.icone" alt="" width="16" height="10" />}<span [countUp]="d().acima.texto"></span></span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'ent'" (click)="store.selecionar('ent'); irParaDados()">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/entradas.svg" alt="" width="18" height="18" /></span>Entradas</span>
          <strong [countUp]="'' + (nf(a.ent))"></strong>
          <small [countUp]="'média de ' + (nf(a.ent / store.dias())) + ' por dia'"></small>
          <span class="dl" [class]="d().ent.classe">@if (d().ent.icone) {<img [src]="d().ent.icone" alt="" width="16" height="10" />}<span [countUp]="d().ent.texto"></span></span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'canc'" (click)="store.selecionar('canc'); irParaDados()">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/canceladas.svg" alt="" width="18" height="18" /></span>Canceladas</span>
          <strong [countUp]="'' + (nf(a.canc))"></strong>
          <small>desistências do solicitante</small>
          <span class="dl" [class]="d().canc.classe">@if (d().canc.icone) {<img [src]="d().canc.icone" alt="" width="16" height="10" />}<span [countUp]="d().canc.texto"></span></span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'concl'" (click)="store.selecionar('concl'); irParaDados()">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/concluidas.svg" alt="" width="15" height="15" /></span>Concluídas</span>
          <strong [countUp]="'' + (nf(a.concl))"></strong>
          <small title="Indeferidas sem recurso pendente" [countUp]="'' + (nf(a.def)) + ' deferidas · ' + (nf(a.ind - a.irecp)) + ' indeferidas'"></small>
          <span class="dl" [class]="d().concl.classe">@if (d().concl.icone) {<img [src]="d().concl.icone" alt="" width="16" height="10" />}<span [countUp]="d().concl.texto"></span></span>
        </button>
      </div>
      <hr class="regua" />
    </div>`,
})
export class Resumo {
  protected readonly store = inject(Store);
  protected readonly nf = nf;
  protected readonly pct = pct;
  protected readonly Math = Math;
  protected readonly escuro = this.store.escuro;
  /** ícone de tendência do hero: versão para fundo escuro */
  protected ic(i: string) {
    return this.store.escuro() && i ? i.replace('.svg', '-escuro.svg') : i;
  }

  /** leva a rolagem até os gráficos/dados logo abaixo dos indicadores */
  protected irParaDados() {
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('app-panel .sel-ind')?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' });
  }
  /** verde = parcela da base com tempo igual ou abaixo da média nacional; cinza = o restante */
  protected readonly medidor = computed(() => {
    const ac = this.store.acima();
    const t = ac.base ? Math.min(1, Math.max(0, ac.qb / ac.base)) : 0;
    const [x, y] = pt(t);
    const [x0, y0] = pt(0), [x1, y1] = pt(1);
    return {
      verde: t > 0 ? `M${x0} ${y0}A${G_R} ${G_R} 0 0 1 ${x} ${y}` : '',
      cinza: t < 1 ? `M${x} ${y}A${G_R} ${G_R} 0 0 1 ${x1} ${y1}` : '',
    };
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
    const ac = this.store.acima();
    const antAcima = ant && ant.ba ? acimaDe(ant.fx, this.store.mediaNacional()) / ant.ba : 0;
    return {
      novo: est('novo'),
      anal: est('anal'),
      devo: est('devo'),
      acima: ant ? delta(ac.base ? ac.qa / ac.base : 0, antAcima, true) : sem,
      ent: flu('ent'),
      canc: flu('canc', true),
      concl: flu('concl'),
    };
  });
}

