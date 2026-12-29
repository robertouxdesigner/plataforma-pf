import { Component, computed, input } from '@angular/core';
import { nf } from './data';

/** 4 faixas da curva normal (HU 203, CA 8.4): abaixo de μ−σ · μ−σ a μ · μ a μ+σ · acima de μ+σ. As mesmas cores valem no gráfico, no mapa e na curva. */
export const BANDAS = ['#A1C6ED', '#367ECC', '#F2B64E', '#856404'];
export const BANDAS_CLASSE = ['b0', 'b1', 'b2', 'b3'];

export interface Ponto {
  nome: string;
  valor: number;
  peso?: number;
}

/** média e desvio-padrão (ponderados) */
export function estatistica(pontos: Ponto[]) {
  const w = pontos.reduce((t, p) => t + (p.peso ?? 1), 0) || 1;
  const mu = pontos.reduce((t, p) => t + p.valor * (p.peso ?? 1), 0) / w;
  const sd = Math.sqrt(pontos.reduce((t, p) => t + (p.peso ?? 1) * (p.valor - mu) ** 2, 0) / w) || 1;
  return { mu, sd };
}
/** índice da faixa (0 a 3) de um valor */
export function faixaDe(v: number, mu: number, sd: number) {
  return v < mu - sd ? 0 : v < mu ? 1 : v < mu + sd ? 2 : 3;
}

const W = 640, H = 300, ML = 24, MR = 24, BASE = 236, ALT = 190;
const N = 160;

/** Curva normal com a média, as 4 faixas coloridas e a posição de cada ponto (UF) sobre a curva. */
@Component({
  selector: 'app-normal-curve',
  template: `@let c = curva();
    <figure class="curva">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="descricao()">
        @for (b of c.areas; track $index) {<path [attr.d]="b" [attr.fill]="cores[$index]" fill-opacity=".55" />}
        <path [attr.d]="c.linha" fill="none" stroke="#373C42" stroke-width="1.5" />
        <line [attr.x1]="ML" [attr.x2]="W - MR" [attr.y1]="BASE" [attr.y2]="BASE" stroke="#BDBEC3" />
        @for (t of c.ticks; track t.x) {
          <line [attr.x1]="t.x" [attr.x2]="t.x" [attr.y1]="BASE" [attr.y2]="BASE + 5" stroke="#8E919F" />
          <text [attr.x]="t.x" [attr.y]="BASE + 18" text-anchor="middle" class="cv-t">{{ t.rotulo }}</text>
        }
        <line [attr.x1]="c.xm" [attr.x2]="c.xm" y1="4" [attr.y2]="BASE" stroke="#111213" stroke-dasharray="4 3" />
        <text [attr.x]="c.xm + 6" y="14" class="cv-m">{{ rotuloMedia() }}: {{ formato()(c.mu) }}</text>
        @if (marcadores()) {
          @for (p of c.pts; track p.nome) {
            <circle [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="p.sel ? 6 : 4" [attr.fill]="cores[p.faixa]" stroke="#fff" stroke-width="1.5" [attr.opacity]="selecionadas().length && !p.sel ? .45 : 1"><title>{{ p.nome }}: {{ formato()(p.valor) }}</title></circle>
            @if (p.rotulo) {<text [attr.x]="p.x" [attr.y]="p.y - 10 - (p.i % 2) * 10" text-anchor="middle" class="cv-u" [class.sel]="p.sel">{{ p.nome }}</text>}
          }
        }
      </svg>
      <figcaption class="cv-l">
        @for (f of c.legenda; track $index) {<span><i [style.background]="cores[$index]"></i>{{ f }}</span>}
      </figcaption>
    </figure>`,
})
export class NormalCurve {
  readonly pontos = input.required<Ponto[]>();
  readonly selecionadas = input<string[]>([]);
  readonly formato = input<(v: number) => string>(nf);
  readonly rotuloMedia = input('Média');
  readonly marcadores = input(true);
  protected readonly W = W; protected readonly H = H; protected readonly ML = ML; protected readonly MR = MR;
  protected readonly BASE = BASE; protected readonly ALT = ALT;
  protected readonly cores = BANDAS;

  protected readonly descricao = computed(() => {
    const { mu, sd } = estatistica(this.pontos());
    return `Curva normal com média ${this.formato()(mu)} e desvio-padrão ${this.formato()(sd)}, em 4 faixas de cor.`;
  });

  protected readonly curva = computed(() => {
    const f = this.formato();
    const pts = this.pontos();
    const { mu, sd } = estatistica(pts);
    const lo = mu - 3 * sd, hi = mu + 3 * sd;
    const x = (v: number) => ML + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (W - ML - MR);
    const y = (v: number) => BASE - ALT * Math.exp(-0.5 * ((v - mu) / sd) ** 2);
    const lim = [lo, mu - sd, mu, mu + sd, hi];
    const areas = [0, 1, 2, 3].map((b) => {
      const n = Math.max(8, Math.round(N / 4));
      const seg = Array.from({ length: n + 1 }, (_, i) => lim[b] + ((lim[b + 1] - lim[b]) * i) / n);
      return `M${x(seg[0]).toFixed(1)} ${BASE}` + seg.map((v) => `L${x(v).toFixed(1)} ${y(v).toFixed(1)}`).join('') + `L${x(seg[n]).toFixed(1)} ${BASE}Z`;
    });
    const all = Array.from({ length: N + 1 }, (_, i) => lo + ((hi - lo) * i) / N);
    const linha = all.map((v, i) => `${i ? 'L' : 'M'}${x(v).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const sel = this.selecionadas();
    const marc = [...pts].sort((a, b) => a.valor - b.valor).map((p, i) => ({ nome: p.nome, x: x(p.valor), y: y(Math.min(hi, Math.max(lo, p.valor))), faixa: faixaDe(p.valor, mu, sd), valor: p.valor, sel: sel.includes(p.nome), rotulo: sel.includes(p.nome) || Math.abs(p.valor - mu) >= sd, i }));
    const ticks = [-2, -1, 0, 1, 2].map((k) => ({ x: x(mu + k * sd), rotulo: f(Math.max(0, mu + k * sd)) }));
    const legenda = [`Abaixo de ${f(Math.max(0, mu - sd))}`, `${f(Math.max(0, mu - sd))} a ${f(mu)}`, `${f(mu)} a ${f(mu + sd)}`, `Acima de ${f(mu + sd)}`];
    return { areas, linha, pts: marc, ticks, xm: x(mu), mu, legenda };
  });
}
