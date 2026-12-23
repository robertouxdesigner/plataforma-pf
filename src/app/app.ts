import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  protected readonly recolhido = signal(false);

  constructor() {
    // abaixo de 1366px o menu nasce retraído (flutuante); a partir daí volta ao estado natural
    const mq = matchMedia('(max-width: 1365px)');
    this.recolhido.set(mq.matches);
    mq.addEventListener('change', e => this.recolhido.set(e.matches));
  }
}
