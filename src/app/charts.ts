import { Component, computed, input, output, signal } from '@angular/core';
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
        <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" [attr.fill]="b.cor" [class.apagada]="(ativa() !== null && ativa() !== b.i) || (selecionada() >= 0 && selecionada() !== b.i)" [attr.stroke]="selecionada() === b.i ? '#111213' : null" stroke-width="2" />
      }
      @for (e of c.eixo; track $index) {
        <text [attr.x]="e.x" y="232" text-anchor="middle">{{ e.texto }}</text>
      }
      @if (c.ref; as r) {
        <line [attr.x1]="r.x" [attr.x2]="r.x" y1="8" y2="216" stroke="var(--pf-black)" stroke-width="1.5" stroke-dasharray="4 3" />
        <text [attr.x]="r.x + (r.x > 480 ? -6 : 6)" y="18" [attr.text-anchor]="r.x > 480 ? 'end' : 'start'" font-weight="500" fill="var(--pf-black)">{{ r.texto }}</text>
      }
      @for (z of c.zonas; track $index) {
        <rect class="zona" [attr.x]="z.x" y="0" [attr.width]="z.w" height="216" tabindex="0" role="button" [attr.aria-pressed]="selecionada() === $index" [style.cursor]="clicavel() ? 'pointer' : null" [attr.aria-label]="z.rotulo" (click)="clicavel() && escolher.emit($index)" (keydown.enter)="clicavel() && escolher.emit($index)" (mouseenter)="ativa.set($index)" (mouseleave)="ativa.set(null)" (focus)="ativa.set($index)" (blur)="ativa.set(null)" />
      }
    </svg>
    @if (dica(); as d) {
      <div class="tip" role="status" [style.left.%]="d.pos" [class.dir]="d.pos > 60">
        <b>{{ d.titulo }}</b>
        @for (l of d.linhas; track l.nome) {<span><i [style.background]="l.cor"></i>{{ l.nome }}<em>{{ l.valor }}</em></span>}
      </div>
    }`,
  host: { class: 'chart-h' },
})
export class Columns {
  protected readonly ativa = signal<number | null>(null);
  protected readonly dica = computed(() => {
    const i = this.ativa();
    if (i === null) return null;
    const series = this.series(), cores = this.cores(), emp = this.empilhado();
    const tot = sum(series.map((s) => s.valores[i]));
    const linhas = series.map((s) => ({ nome: s.nome, cor: cores ? cores[i] : s.cor, valor: nf(s.valores[i]) }));
    if (emp && series.length > 1) linhas.push({ nome: 'Total', cor: 'transparent', valor: nf(tot) });
    if (!emp && series.length === 1) {
      const t = sum(series[0].valores);
      linhas.push({ nome: '% da base', cor: 'transparent', valor: t ? ((series[0].valores[i] / t) * 100).toFixed(1).replace('.', ',') + '%' : '–' });
    }
    return { titulo: this.cats()[i], linhas, pos: ((48 + (i + 0.5) * ((640 - 48) / this.cats().length)) / 640) * 100 };
  });

  readonly cats = input.required<string[]>();
  readonly series = input.required<SerieValores[]>();
  readonly empilhado = input(false);
  /** clique nas colunas (filtro por faixa) */
  readonly clicavel = input(false);
  readonly selecionada = input(-1);
  readonly escolher = output<number>();
  /** cor por categoria (substitui a cor da série) */
  readonly cores = input<string[]>();
  /** linha vertical de referência: posição ao longo do eixo (0 a 1) e rótulo */
  readonly referencia = input<{ pos: number; texto: string }>();

  protected readonly grafico = computed(() => {
    const W = 640, H = 240, L = 48, B = 24, T = 8;
    const cats = this.cats(), series = this.series(), emp = this.empilhado(), cores = this.cores();
    const max = teto(Math.max(...cats.map((_, i) => (emp ? sum(series.map((s) => s.valores[i])) : Math.max(...series.map((s) => s.valores[i]))))));
    const y = (v: number) => T + (H - T - B) * (1 - v / max);
    const gw = (W - L) / cats.length;
    const passo = Math.ceil(cats.length / 12);
    const barras: { i: number; x: number; y: number; w: number; h: number; cor: string }[] = [];
    const zonas: { x: number; w: number; rotulo: string }[] = [];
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
        barras.push({ i, x: emp ? x : x + j * bw, y: top, w: Math.max(bw - 1, 1), h: Math.max(h, 0), cor: cores ? cores[i] : s.cor });
      });
      zonas.push({ x: L + i * gw, w: gw, rotulo: `${c}: ${series.map((s) => s.nome + ' ' + nf(s.valores[i])).join(', ')}` });
      if (i % passo == 0) eixo.push({ x: x + w / 2, texto: c });
    });
    const linhas = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: y(max * f), texto: nf(max * f) }));
    const rf = this.referencia();
    const ref = rf ? { x: L + rf.pos * (W - L), texto: rf.texto } : null;
    return { linhas, barras, eixo, ref, zonas };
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

/** Barras de pontos (Por UF, Figma 38466:9190): 24 pontos por linha, preenchidos em proporção ao valor. */
@Component({
  selector: 'div[appDotbars]',
  host: { class: 'dotbars' },
  template: `@for (l of linhas(); track l.nome) {
    <button type="button" class="dr" [class.sel]="l.sel" [class.apagada]="selecionada().length && !l.sel" [attr.aria-pressed]="l.sel" [attr.aria-label]="l.nome + ': ' + l.total" (click)="escolher.emit(l.nome)">
      <span class="dr-uf">{{ l.nome }}</span>
      <span class="dr-p" aria-hidden="true">@for (p of pontos; track p) {<i [class.on]="p < l.n" [style.background]="l.cor && p < l.n && (!selecionada().length || l.sel) ? l.cor : null"></i>}</span>
      <b>{{ l.total }}</b>
    </button>
  }`,
})
export class DotBars {
  readonly itens = input.required<{ nome: string; valor: number; cor?: string }[]>();
  readonly selecionada = input<string[]>([]);
  readonly formato = input<(v: number) => string>(nf);
  readonly escolher = output<string>();
  protected readonly pontos = Array.from({ length: 24 }, (_, i) => i);

  protected readonly linhas = computed(() => {
    const max = Math.max(1, ...this.itens().map((i) => i.valor));
    return this.itens().map((i) => ({ nome: i.nome, total: this.formato()(i.valor), cor: i.cor, n: Math.round((i.valor / max) * 24), sel: this.selecionada().includes(i.nome) }));
  });
}

/** Mapa de árvore (treemap): área proporcional ao valor, layout squarified, com hover e clique. */
@Component({
  selector: 'div[appTreemap]',
  host: { class: 'tmap', role: 'group', '[attr.aria-label]': '"Mapa de árvore: Em andamento por serviço"', '(mouseleave)': 'dica.set(null)' },
  template: `@for (r of retangulos(); track r.nome) {
    <button type="button" class="tm" [class.apagada]="dica() && dica()!.nome !== r.nome" [class.sel]="selecionado().includes(r.nome)" [attr.aria-pressed]="selecionado().includes(r.nome)"
      [attr.aria-label]="r.dica" [style.left.%]="r.x" [style.top.%]="r.y" [style.width.%]="r.w" [style.height.%]="r.h" [style.background]="r.cor"
      (mousemove)="mover($event, r)" (mouseenter)="mover($event, r)" (focus)="focar($event, r)" (blur)="dica.set(null)" (click)="escolher.emit(r.nome)">
      <span>{{ r.nome }}</span><b>{{ r.total }}</b>
    </button>
  }
  @if (dica(); as d) {
    <div class="tip" role="status" [style.left.px]="d.x" [style.top.px]="d.y" [class.dir]="d.dir">
      <b>{{ d.nome }}</b>
      <span>Em andamento<em>{{ d.total }}</em></span>
      <span>% do total<em>{{ d.pct }}</em></span>
    </div>
  }`,
})
export class Treemap {
  readonly itens = input.required<{ nome: string; valor: number }[]>();
  readonly selecionado = input<string[]>([]);
  readonly escolher = output<string>();
  protected readonly dica = signal<{ nome: string; total: string; pct: string; x: number; y: number; dir: boolean } | null>(null);

  protected mover(e: MouseEvent, r: { nome: string; total: string; pct: string }) {
    const host = (e.currentTarget as HTMLElement).parentElement!, b = host.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    this.dica.set({ nome: r.nome, total: r.total, pct: r.pct, x, y, dir: x > b.width / 2 });
  }
  protected focar(e: FocusEvent, r: { nome: string; total: string; pct: string }) {
    const el = e.currentTarget as HTMLElement, host = el.parentElement!, b = host.getBoundingClientRect(), t = el.getBoundingClientRect();
    this.dica.set({ nome: r.nome, total: r.total, pct: r.pct, x: t.left - b.left + t.width / 2, y: t.top - b.top + 16, dir: t.left - b.left > b.width / 2 });
  }

  protected readonly retangulos = computed(() => {
    const itens = this.itens().filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor);
    const tot = sum(itens.map((i) => i.valor)) || 1;
    const max = itens[0]?.valor || 1;
    const out: { nome: string; total: string; pct: string; x: number; y: number; w: number; h: number; cor: string; dica: string }[] = [];
    const lista = itens.map((i) => ({ ...i, area: (i.valor / tot) * 10000 }));
    let x = 0, y = 0, w = 100, h = 100;
    const pior = (linha: number[], lado: number) => {
      const s = sum(linha), mx = Math.max(...linha), mn = Math.min(...linha);
      return Math.max((lado * lado * mx) / (s * s), (s * s) / (lado * lado * mn));
    };
    let i = 0;
    while (i < lista.length) {
      const lado = Math.min(w, h);
      const linha = [lista[i].area];
      let j = i + 1;
      while (j < lista.length && pior([...linha, lista[j].area], lado) <= pior(linha, lado)) linha.push(lista[j++].area);
      const s = sum(linha);
      const horizontal = w >= h;
      const esp = s / lado;
      let pos = 0;
      for (let k = i; k < j; k++) {
        const len = lista[k].area / esp;
        const it = lista[k];
        const rect = horizontal ? { x, y: y + pos, w: esp, h: len } : { x: x + pos, y, w: len, h: esp };
        const p = ((it.valor / tot) * 100).toFixed(1).replace('.', ',') + '%';
        out.push({ nome: it.nome, total: nf(it.valor), pct: p, ...rect, cor: `rgba(193,149,21,${(0.12 + (it.valor / max) * 0.5).toFixed(2)})`, dica: `${it.nome}: ${nf(it.valor)} (${p})` });
        pos += len;
      }
      if (horizontal) { x += esp; w -= esp; } else { y += esp; h -= esp; }
      i = j;
    }
    return out;
  });
}
