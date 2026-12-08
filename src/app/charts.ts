import { Component, computed, input } from '@angular/core';
import { nf, sum } from './data';

export interface Serie {
  nome: string;
  cor: string;
}
export interface SerieValores extends Serie {
  valores: number[];
}
export interface Item {
  nome: string;
  valores: number[];
}

const teto = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  return (Math.ceil((v / p) * 2) / 2) * p;
};

@Component({
  selector: 'app-legend',
  host: { class: 'legend' },
  template: `@for (s of series(); track s.nome) {<span><i [style.background]="s.cor"></i>{{ s.nome }}</span>}`,
})
export class Legend {
  readonly series = input.required<Serie[]>();
}

/** Colunas em SVG, agrupadas ou empilhadas. */
@Component({
  selector: 'app-columns',
  template: `@let c = grafico();
    <svg viewBox="0 0 640 240" role="img">
      @for (l of c.linhas; track $index) {
        <line x1="48" x2="640" [attr.y1]="l.y" [attr.y2]="l.y" stroke="var(--border)" />
        <text x="42" [attr.y]="l.y + 4" text-anchor="end">{{ l.texto }}</text>
      }
      @for (b of c.barras; track $index) {
        <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" [attr.fill]="b.cor"><svg:title>{{ b.dica }}</svg:title></rect>
      }
      @for (e of c.eixo; track $index) {
        <text [attr.x]="e.x" y="232" text-anchor="middle">{{ e.texto }}</text>
      }
    </svg>`,
})
export class Columns {
  readonly cats = input.required<string[]>();
  readonly series = input.required<SerieValores[]>();
  readonly empilhado = input(false);
  /** cor por categoria (substitui a cor da série) */
  readonly cores = input<string[]>();

  protected readonly grafico = computed(() => {
    const W = 640, H = 240, L = 48, B = 24, T = 8;
    const cats = this.cats(), series = this.series(), emp = this.empilhado(), cores = this.cores();
    const max = teto(Math.max(...cats.map((_, i) => (emp ? sum(series.map((s) => s.valores[i])) : Math.max(...series.map((s) => s.valores[i]))))));
    const y = (v: number) => T + (H - T - B) * (1 - v / max);
    const gw = (W - L) / cats.length;
    const passo = Math.ceil(cats.length / 12);
    const barras: { x: number; y: number; w: number; h: number; cor: string; dica: string }[] = [];
    const eixo: { x: number; texto: string }[] = [];
    cats.forEach((c, i) => {
      let ac = 0;
      const x = L + i * gw + gw * 0.15, w = gw * 0.7;
      series.forEach((s, j) => {
        const val = s.valores[i];
        const bw = emp ? w : w / series.length;
        const top = y(emp ? ac + val : val);
        const h = y(emp ? ac : 0) - top;
        ac += val;
        barras.push({ x: emp ? x : x + j * bw, y: top, w: Math.max(bw - 1, 1), h: Math.max(h, 0), cor: cores ? cores[i] : s.cor, dica: `${c} · ${s.nome}: ${nf(val)}` });
      });
      if (i % passo == 0) eixo.push({ x: x + w / 2, texto: c });
    });
    const linhas = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: y(max * f), texto: nf(max * f) }));
    return { linhas, barras, eixo };
  });
}

/** Barras horizontais em SVG (Por UF). */
@Component({
  selector: 'app-bars',
  template: `<svg [attr.viewBox]="'0 0 480 ' + (linhas().length * 22 + 8)" role="img">
    @for (l of linhas(); track l.nome; let i = $index) {
      <text x="26" [attr.y]="i * 22 + 14" text-anchor="end">{{ l.nome }}</text>
      <rect x="32" [attr.y]="i * 22 + 4" [attr.width]="l.w" height="14" [attr.fill]="cor()"><svg:title>{{ l.nome }}: {{ l.total }}</svg:title></rect>
      <text [attr.x]="32 + l.w + 6" [attr.y]="i * 22 + 15">{{ l.total }}</text>
    }
  </svg>`,
})
export class Bars {
  readonly itens = input.required<{ nome: string; valor: number }[]>();
  readonly cor = input.required<string>();
  readonly formato = input<(v: number) => string>(nf);

  protected readonly linhas = computed(() => {
    const max = Math.max(1, ...this.itens().map((i) => i.valor));
    return this.itens().map((i) => ({ nome: i.nome, total: this.formato()(i.valor), w: (i.valor / max) * (480 - 32 - 48) }));
  });
}

/** Barras em HTML: o texto não encolhe com o card e as linhas preenchem a altura. */
@Component({
  selector: 'div[appHbars]',
  host: { class: 'hbars' },
  template: `@for (l of linhas(); track l.nome) {
    <div class="hb">
      <span>{{ l.nome }}</span>
      <span class="hb-t">
        @for (p of l.partes; track $index) {<i [style.width.%]="p.w" [style.background]="p.cor" [title]="p.dica"></i>}
      </span>
      <b>{{ l.total }}</b>
    </div>
  }`,
})
export class HBars {
  readonly itens = input.required<Item[]>();
  readonly series = input.required<Serie[]>();
  readonly formato = input<(v: number) => string>(nf);

  protected readonly linhas = computed(() => {
    const max = Math.max(1, ...this.itens().map((i) => sum(i.valores)));
    return this.itens().map((i) => ({
      nome: i.nome,
      total: this.formato()(sum(i.valores)),
      partes: i.valores.map((v, j) => ({ w: (v / max) * 100, cor: this.series()[j].cor, dica: `${i.nome} · ${this.series()[j].nome}: ${this.formato()(v)}` })),
    }));
  });
}

/** Visão de tabela dos gráficos. */
@Component({
  selector: 'div[appDataTable]',
  host: { class: 'scroll' },
  template: `<table>
    <thead>
      <tr>@for (c of cabecalho(); track $index) {<th>{{ c }}</th>}</tr>
    </thead>
    <tbody>
      @for (l of linhas(); track $index) {
        <tr>@for (v of l; track $index) {<td>{{ v }}</td>}</tr>
      }
    </tbody>
  </table>`,
})
export class DataTable {
  readonly cabecalho = input.required<string[]>();
  readonly linhas = input.required<string[][]>();
}
