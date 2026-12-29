import { Directive, ElementRef, effect, inject, input, OnDestroy } from '@angular/core';

const NUM = /(?<![\d\/.,])(?:\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)/g;
const DURACAO = 2200;

interface Token { valor: number; casas: number; }

/** Efeito counter-up: anima os números do texto (formato pt-BR) de 0 (ou do valor anterior) até o valor atual. */
@Directive({ selector: '[countUp]' })
export class CountUp implements OnDestroy {
  readonly countUp = input.required<string>();
  /** duração em ms (padrão 2200) */
  readonly countUpMs = input(DURACAO);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private quadro = 0;
  private atual: Token[] | null = null;

  constructor() {
    effect(() => this.animar(this.countUp()));
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.quadro);
  }

  private animar(texto: string) {
    cancelAnimationFrame(this.quadro);
    const tokens = [...texto.matchAll(NUM)];
    const alvo: Token[] = tokens.map((m) => {
      const v = m[0].replace(/\./g, '').replace(',', '.');
      return { valor: +v, casas: m[0].includes(',') ? m[0].split(',')[1].length : 0 };
    });
    const reduzido = typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const de = this.atual && this.atual.length == alvo.length ? this.atual : alvo.map((t) => ({ ...t, valor: 0 }));
    this.atual = alvo;
    const montar = (t: number) => {
      let i = 0;
      return texto.replace(NUM, () => {
        const a = alvo[i], d = de[i++];
        const v = d.valor + (a.valor - d.valor) * t;
        return v.toLocaleString('pt-BR', { minimumFractionDigits: a.casas, maximumFractionDigits: a.casas });
      });
    };
    if (!alvo.length || reduzido) {
      this.el.textContent = texto;
      return;
    }
    const ini = performance.now();
    this.el.textContent = montar(0);
    const passo = (agora: number) => {
      const p = Math.min(1, (agora - ini) / this.countUpMs());
      this.el.textContent = montar(1 - Math.pow(1 - p, 3));
      if (p < 1) this.quadro = requestAnimationFrame(passo);
    };
    this.quadro = requestAnimationFrame(passo);
  }
}
