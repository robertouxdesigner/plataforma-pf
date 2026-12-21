import { Component, inject, input } from '@angular/core';
import { Store } from './store';

@Component({
  selector: 'section[appCard]',
  host: {
    class: 'box card',
    '[id]': 'cardId()',
    '[class.full]': 'store.expandido() === cardId()',
    '[class.largo]': 'largo()',
  },
  template: `<div class="card-h">
      <div>
        <h3>{{ heading() }}@if (fonte()) {<span class="src">{{ fonte() }}</span>}</h3>
        @if (sub()) {<p>{{ sub() }}</p>}
      </div>
      <div class="card-a">
        <ng-content select="[acoes]" />
        <button class="exp" type="button" [attr.aria-label]="'Expandir ' + heading()" title="Expandir (Esc fecha)" (click)="alternar()">⤢</button>
      </div>
    </div>
    <ng-content />`,
})
export class Card {
  readonly cardId = input.required<string>();
  readonly heading = input.required<string>();
  readonly fonte = input('');
  readonly sub = input('');
  /** ocupa a linha inteira da grade */
  readonly largo = input(false);
  protected readonly store = inject(Store);

  protected alternar() {
    this.store.expandido.update((id) => (id === this.cardId() ? '' : this.cardId()));
  }
}
