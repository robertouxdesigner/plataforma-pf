import { Component, computed, inject } from '@angular/core';
import { DIAS_MES, acimaDe, agg, nf, pct } from './data';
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

// Arco de estrelas: 33 estrelas em semicírculo, crescendo da esquerda para a direita (Figma 38466:6538)
const ESTRELA = 'M12.7577 0L16.2558 8.29999L25.5154 9L18.5192 14.8L20.5769 23.5L12.7577 18.9L4.93845 23.5L6.99614 14.8L0 9L9.25961 8.29999L12.7577 0Z';
const N_ESTRELAS = 33;
const ARCO = Array.from({ length: N_ESTRELAS }, (_, i) => {
  const t = i / (N_ESTRELAS - 1);
  const ang = Math.PI * (1 - t);
  const w = 8.85 + (25.52 - 8.85) * t;
  const h = w * (23.5 / 25.5154);
  return { x: 267.5 + 240 * Math.cos(ang) - w / 2, y: 281 - 224 * Math.sin(ang) - h / 2, e: w / 25.5154 };
});

@Component({
  selector: 'app-resumo',
  host: { style: 'display:block' },
  template: `@let a = store.total();
    @let ac = store.acima();
    <section class="visao" aria-label="Visão geral do estoque">
      <img class="visao-escudo" src="figma/escudo-hero.svg" alt="" width="231" height="273" />
      <div class="v-top">
        <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'novo'" (click)="store.selecionar('novo')">
          <span class="vc-h"><span class="ib" style="background:var(--pf-blue-100)"><img src="figma/aguardando.svg" alt="" width="18" height="18" /></span>Aguardando Análise</span>
          <span class="vc-b"><strong>{{ nf(a.novo) }}</strong><span class="vc-n">{{ pct(a.novo, a.and) }} do em andamento</span></span>
          <span class="dl" [class]="d().novo.classe">@if (d().novo.icone) {<img [src]="d().novo.icone" alt="" width="16" height="10" />}{{ d().novo.texto }}</span>
        </button>

        <div class="arco" role="img" [attr.aria-label]="'Em andamento: ' + nf(a.and) + ' processos. ' + pct(ac.qb, ac.base) + ' igual ou abaixo da média nacional'">
          <svg viewBox="0 0 535 300" aria-hidden="true">
            @for (s of arco(); track $index) {
              <path [attr.d]="estrela" [attr.transform]="'translate(' + s.x + ' ' + s.y + ') scale(' + s.e + ')'" [attr.fill]="s.cheia ? '#E1AD62' : '#CFDBE8'" [attr.opacity]="s.cheia ? 1 : 0.75" />
            }
          </svg>
          <div class="arco-t">
            <span class="at1">Em Andamento</span>
            <strong class="at2">{{ nf(a.and) }}</strong>
            <span class="at3">estoque de processos</span>
            <span class="at4" title="Solicitações em análise com tempo igual ou abaixo da média nacional">{{ pct(ac.qb, ac.base) }}/100%</span>
          </div>
        </div>

        <button type="button" class="vc" [attr.aria-pressed]="store.indicador() === 'anal'" (click)="store.selecionar('anal')">
          <span class="vc-h"><span class="ib" style="background:#E8DBC7"><img src="figma/em-analise.svg" alt="" width="18" height="18" /></span>Em Análise</span>
          <span class="vc-b"><strong>{{ nf(a.anal) }}</strong><span class="vc-n">{{ pct(a.anal, a.and) }} do em andamento</span></span>
          <span class="dl" [class]="d().anal.classe">@if (d().anal.icone) {<img [src]="d().anal.icone" alt="" width="16" height="10" />}{{ d().anal.texto }}</span>
        </button>
      </div>

      <div class="v-sec">
        <button type="button" class="vs" [attr.aria-pressed]="store.indicador() === 'devo'" (click)="store.selecionar('devo')">
          <span class="vs-t"><span class="ib ib-l"><img [src]="store.indicador() === 'devo' ? 'figma/devolvido-ativo.svg' : 'figma/devolvido.svg'" alt="" width="18" height="18" /></span>Devolvido<br />ao Solicitante</span>
          <i class="vs-d"></i>
          <span class="vs-v"><strong>{{ nf(a.devo) }}</strong><small>{{ pct(a.devo, a.and) }} do em andamento · fora da contagem de prazo</small></span>
          <i class="vs-d"></i>
          <span class="dl" [class]="d().devo.classe">@if (d().devo.icone) {<img [src]="d().devo.icone" alt="" width="16" height="10" />}{{ d().devo.texto }}</span>
        </button>
        <div class="vs">
          <span class="vs-t"><span class="ib ib-l"><img src="figma/tempo-medio.svg" alt="" width="18" height="18" /></span>Tempo médio (dias)</span>
          <i class="vs-d"></i>
          <span class="vs-v">
            @if (store.temGeo()) {<strong>{{ Math.round(a.idade) }}</strong><small>Média da seleção</small>} @else {<small>Selecione uma UF ou unidade</small>}
          </span>
          <i class="vs-d"></i>
          <span class="vs-v"><strong>{{ store.mediaNacional() }}</strong><small>Média nacional</small></span>
        </div>
      </div>
    </section>

    <div class="baixo">
      <button type="button" class="dec" [attr.aria-pressed]="store.indicador() === 'dec'" (click)="store.selecionar('dec')">
        <span class="dec-t">
          <span class="ib ib-l"><img src="figma/decididas.svg" alt="" width="18" height="18" /></span>
          <span class="dec-l">Decididas</span><strong>{{ nf(a.dec) }}</strong>
        </span>
        <span class="dec-c">
          <span class="chip2"><b>{{ nf(a.def) }}</b><span>Deferidas<small>{{ pct(a.def, a.dec) }}</small></span></span>
          <span class="chip2"><b>{{ nf(a.ind) }}</b><span>Indeferidas<small>{{ pct(a.ind, a.dec) }} · {{ nf(a.irec) }} com recurso ({{ pct(a.irec, a.ind) }} das indeferidas)</small></span></span>
        </span>
      </button>

      <div class="v-4">
        <button type="button" class="mc" aria-label="Tempo frente à média nacional" title="Não filtra o painel; limpa o indicador selecionado" (click)="store.selecionar('')">
          <span class="mc-h"><span class="ib ib-w"><img src="figma/alerta.svg" alt="" width="18" height="18" /></span>Tempo frente à<br />média nacional</span>
          <strong>{{ pct(ac.qa, ac.base) }}</strong>
          <small>{{ nf(ac.qa) }} solicitações acima da média</small>
          <span class="dl" [class]="d().acima.classe">@if (d().acima.icone) {<img [src]="d().acima.icone" alt="" width="16" height="10" />}{{ d().acima.texto }}</span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'ent'" (click)="store.selecionar('ent')">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/entradas.svg" alt="" width="18" height="18" /></span>Entradas</span>
          <strong>{{ nf(a.ent) }}</strong>
          <small>média de {{ nf(a.ent / store.dias()) }} por dia</small>
          <span class="dl" [class]="d().ent.classe">@if (d().ent.icone) {<img [src]="d().ent.icone" alt="" width="16" height="10" />}{{ d().ent.texto }}</span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'canc'" (click)="store.selecionar('canc')">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/canceladas.svg" alt="" width="18" height="18" /></span>Canceladas</span>
          <strong>{{ nf(a.canc) }}</strong>
          <small>desistências do solicitante</small>
          <span class="dl" [class]="d().canc.classe">@if (d().canc.icone) {<img [src]="d().canc.icone" alt="" width="16" height="10" />}{{ d().canc.texto }}</span>
        </button>
        <button type="button" class="sc" [attr.aria-pressed]="store.indicador() === 'concl'" (click)="store.selecionar('concl')">
          <span class="sc-h"><span class="ib ib-l"><img src="figma/canceladas.svg" alt="" width="18" height="18" /></span>Concluídas</span>
          <strong>{{ nf(a.concl) }}</strong>
          <small title="Indeferidas sem recurso pendente">{{ nf(a.def) }} deferidas · {{ nf(a.ind - a.irecp) }} indeferidas</small>
          <span class="dl" [class]="d().concl.classe">@if (d().concl.icone) {<img [src]="d().concl.icone" alt="" width="16" height="10" />}{{ d().concl.texto }}</span>
        </button>
      </div>
    </div>`,
})
export class Resumo {
  protected readonly store = inject(Store);
  protected readonly nf = nf;
  protected readonly pct = pct;
  protected readonly Math = Math;
  protected readonly estrela = ESTRELA;

  /** estrelas douradas = parcela da base com tempo igual ou abaixo da média nacional */
  protected readonly arco = computed(() => {
    const ac = this.store.acima();
    const cheias = ac.base ? Math.round((ac.qb / ac.base) * N_ESTRELAS) : 0;
    return ARCO.map((s, i) => ({ ...s, cheia: i < cheias }));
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

