import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Trilha } from './shared';

@Component({
  selector: 'app-adm-home',
  imports: [RouterLink, Trilha],
  template: `<main class="adm">
    <app-trilha [passos]="[{ rotulo: 'Administração' }]" />
    <h1>Painel de Administração</h1>
    <div class="paineis">
      @for (c of cartoes; track c.titulo) {
        @if (c.link) {
          <a class="painel-card" [routerLink]="c.link">
            <span class="bola"><i class="fa-solid {{ c.icone }}" aria-hidden="true"></i></span>
            <h2>{{ c.titulo }}</h2>
            <p>{{ c.texto }}</p>
          </a>
        } @else {
          <div class="painel-card" aria-disabled="true">
            <span class="bola"><i class="fa-solid {{ c.icone }}" aria-hidden="true"></i></span>
            <h2>{{ c.titulo }}</h2>
            <p>{{ c.texto }}</p>
          </div>
        }
      }
    </div>
  </main>`,
})
export class AdmHome {
  protected readonly cartoes = [
    { icone: 'fa-lock', titulo: 'Gestor de Permissões', texto: 'Atribuir papéis e gerenciar o acesso de usuários.', link: '' },
    { icone: 'fa-gears', titulo: 'Gestão de Serviços', texto: 'Gerenciar os serviços disponíveis no portal.', link: '/administracao/temas' },
    { icone: 'fa-screwdriver-wrench', titulo: 'Manutenções', texto: 'Agendar e gerenciar alertas de manutenção do Portal de Solicitações.', link: '' },
    { icone: 'fa-newspaper', titulo: 'Notícias', texto: 'Cadastrar e agendar notícias institucionais do Portal de Solicitações.', link: '' },
  ];
}
