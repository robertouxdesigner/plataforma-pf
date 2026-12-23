import { Component, computed, inject, input } from '@angular/core';
import { nf } from './data';
import { Store } from './store';

export interface Coluna {
  nome: string;
  tipo?: 'num' | 'tempo' | 'pct';
}
export type Celula = string | number;

@Component({
  selector: 'div[appSortTable]',
  host: { class: 'scroll' },
  template: `<table>
    <thead>
      <tr>
        @for (c of colunas(); track c.nome; let i = $index) {
          <th [attr.aria-sort]="i === col() ? (dir() > 0 ? 'ascending' : 'descending') : 'none'">
            <button type="button" (click)="store.ordenar(tabela(), i)">{{ c.nome }}{{ i === col() ? (dir() > 0 ? ' ▲' : ' ▼') : '' }}</button>
          </th>
        }
      </tr>
    </thead>
    <tbody>
      @for (l of ordenadas(); track $index) {
        <tr>
          @for (v of l; track $index; let i = $index) {
            <td>
              @switch (colunas()[i].tipo) {
                @case ('pct') {<span class="pill" [class]="faixa(v)">{{ arredonda(v) }}%</span>}
                @case ('num') { {{ numero(v) }} }
                @case ('tempo') {<span class="tempo" [class.mais]="+v > referencia()" [class.menos]="+v <= referencia()">{{ v }}</span>}
                @default { {{ v }} }
              }
            </td>
          }
        </tr>
      }
    </tbody>
  </table>`,
})
export class SortTable {
  readonly tabela = input.required<'rank'>();
  /** média nacional (dias): referência de cor da coluna de tempo */
  readonly referencia = input(0);
  readonly colunas = input.required<Coluna[]>();
  readonly linhas = input.required<Celula[][]>();
  /** máximo de linhas exibidas (0 = todas) */
  readonly limite = input(0);
  /** página atual (a partir de 0), com `limite` linhas por página */
  readonly pagina = input(0);
  protected readonly store = inject(Store);

  protected readonly col = computed(() => this.store.ordem()[this.tabela()][0]);
  protected readonly dir = computed(() => this.store.ordem()[this.tabela()][1]);
  protected readonly ordenadas = computed(() => {
    const c = this.col(), d = this.dir();
    const o = [...this.linhas()].sort((a, b) => (typeof a[c] == 'string' ? (a[c] as string).localeCompare(b[c] as string) : (a[c] as number) - (b[c] as number)) * d);
    return this.limite() ? o.slice(this.pagina() * this.limite(), (this.pagina() + 1) * this.limite()) : o;
  });

  protected numero = (v: Celula) => nf(+v);
  protected arredonda = (v: Celula) => Math.round(+v);
  protected faixa = (v: Celula) => (+v <= 32 ? 'ok' : +v <= 45 ? 'warn' : 'err');
}
