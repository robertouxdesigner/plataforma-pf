import { Component, inject, signal } from '@angular/core';
import { Filters } from './filters';
import { Panel } from './panel';
import { Periodo, Store } from './store';
import { UfMap } from './uf-map';

@Component({
  selector: 'app-solicitacoes',
  imports: [Filters, Panel, UfMap],
  templateUrl: './solicitacoes.html',
  host: { style: 'display: contents', '(document:keydown.escape)': 'store.expandido.set("")' },
})
export class Solicitacoes {
  protected readonly store = inject(Store);
  protected readonly hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  protected readonly periodos: { v: Periodo; t: string }[] = [{ v: 'semana', t: 'Semana' }, { v: 'mes', t: 'Mês' }, { v: 'ano', t: 'Ano' }];
  protected readonly semResultado = signal(false);

  protected buscar(texto: string) {
    this.semResultado.set(!this.store.buscar(texto));
  }

  protected abrir(tab: 'painel' | 'mapa') {
    this.store.tab.set(tab);
    this.store.expandido.set('');
  }
}
