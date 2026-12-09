import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';

export interface OpcaoMulti {
  valor: string;
  rotulo: string;
  detalhe?: string;
}

/** Lista suspensa com caixas de seleção (várias opções). */
@Component({
  selector: 'app-multi-select',
  host: { '(document:click)': 'fora($event)', '(keydown.escape)': 'aberto.set(false)' },
  template: `
    <button type="button" class="multi-botao" aria-haspopup="listbox" [attr.aria-expanded]="aberto()" [attr.aria-label]="rotulo()" [attr.aria-invalid]="invalido()" (click)="aberto.set(!aberto())">
      <span [class.vazio-ph]="!selecionados().length">{{ texto() }}</span>
      <img src="adm/doc-seta.svg" alt="" width="8.24" height="4.88" />
    </button>
    @if (aberto()) {
      <ul class="multi-lista" role="listbox" aria-multiselectable="true" [attr.aria-label]="rotulo()">
        @for (o of opcoes(); track o.valor) {
          <li role="option" [attr.aria-selected]="selecionados().includes(o.valor)">
            <label [class.marcada]="selecionados().includes(o.valor)">
              <input type="checkbox" [checked]="selecionados().includes(o.valor)" (change)="alternar(o.valor)" />
              <span>@if (o.detalhe) { <b>{{ o.rotulo }}</b> {{ o.detalhe }} } @else { {{ o.rotulo }} }</span>
            </label>
          </li>
        } @empty {
          <li class="multi-vazio">Nenhuma opção disponível.</li>
        }
      </ul>
    }
  `,
})
export class MultiSelect {
  readonly opcoes = input.required<OpcaoMulti[]>();
  readonly selecionados = input<string[]>([]);
  readonly rotulo = input('Opções');
  readonly invalido = input(false);
  readonly mudou = output<string[]>();
  protected readonly aberto = signal(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly texto = computed(() => {
    const sel = this.opcoes().filter((o) => this.selecionados().includes(o.valor));
    return sel.length ? sel.map((o) => o.rotulo).join(', ') : 'Selecione';
  });

  protected alternar(v: string) {
    const s = this.selecionados();
    this.mudou.emit(s.includes(v) ? s.filter((x) => x !== v) : [...s, v]);
  }
  protected fora(e: Event) {
    if (!this.el.nativeElement.contains(e.target as Node)) this.aberto.set(false);
  }
}
