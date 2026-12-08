import { Component, input, output } from '@angular/core';

export interface Delta {
  texto: string;
  classe: 'up' | 'down' | '';
  path: string;
}

/** Variação sobre o mês anterior; inv = subir é ruim. */
export function delta(a: number, b: number, inv = false): Delta {
  if (!b) return { texto: '— sem base de comparação', classe: '', path: '' };
  const p = ((a - b) / b) * 100;
  const up = p >= 0;
  return {
    texto: `${up ? '+' : '−'}${Math.abs(p).toFixed(1).replace('.', ',')}% vs mês anterior`,
    classe: (inv ? !up : up) ? 'up' : 'down',
    path: up ? 'M1 9l4-5 3 3 7-6' : 'M1 1l4 5 3-3 7 6',
  };
}

@Component({
  selector: 'section[appKpi]',
  host: {
    class: 'kpi',
    role: 'button',
    tabindex: '0',
    '[class.neg]': 'neg()',
    '[attr.aria-pressed]': 'selecionado()',
    '(click)': 'selecionar.emit()',
    '(keydown.enter)': 'selecionar.emit()',
    '(keydown.space)': '$event.preventDefault(); selecionar.emit()',
  },
  template: `<h2 class="kpi-h">
      <span class="ico-s"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path [attr.d]="icone()" /></svg></span
      >{{ titulo() }}
    </h2>
    <div class="kpi-b"><strong>{{ valor() }}</strong></div>
    <small>{{ nota() }}</small>
    <span class="delta" [class]="variacao().classe">
      @if (variacao().path) {
        <svg viewBox="0 0 16 10" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path [attr.d]="variacao().path" /></svg>
      }
      {{ variacao().texto }}
    </span>`,
})
export class Kpi {
  readonly icone = input.required<string>();
  readonly titulo = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly variacao = input.required<Delta>();
  readonly nota = input('');
  readonly neg = input(false);
  readonly selecionado = input(false);
  readonly selecionar = output<void>();
}
