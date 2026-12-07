import { Component, inject } from '@angular/core';
import { Dictionary } from './dictionary';
import { Filters } from './filters';
import { Panel } from './panel';
import { Store } from './store';

@Component({
  selector: 'app-root',
  imports: [Filters, Panel, Dictionary],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'store.expandido.set("")' },
})
export class App {
  protected readonly store = inject(Store);
  protected readonly hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  protected abrir(tab: 'painel' | 'dic') {
    this.store.tab.set(tab);
    this.store.expandido.set('');
  }
}
