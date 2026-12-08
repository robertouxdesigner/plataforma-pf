import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Modal, Trilha, dataHora, restante } from './shared';
import { AdmStore, Tema } from './store';

@Component({
  selector: 'app-temas',
  imports: [RouterLink, Trilha, Modal],
  host: { '(document:click)': 'menu.set("")', '(document:keydown.escape)': 'menu.set("")' },
  template: `@if (store.proximo(); as p) {
      <aside class="tarja">
        <i class="fa-regular fa-calendar" aria-hidden="true"></i>
        <div>
          <b>Próxima publicação</b>
          <a [routerLink]="['/administracao/temas', p.temaId]">Visualizar as demais publicações</a>
        </div>
        <div><b>{{ p.nome }}</b><small>{{ quando() }}</small></div>
        <ul class="contador" aria-label="Tempo restante">
          @for (t of tempo(); track t.r) {
            <li><b>{{ t.v }}</b><small>{{ t.r }}</small></li>
          }
        </ul>
      </aside>
    }
    <main class="adm">
      <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas' }]" />
      <h1>Temas</h1>
      <ul class="temas">
        <li><a class="tema novo" routerLink="novo"><img src="adm/tema-adicionar.svg" alt="" width="71" height="71" /><b>Adicionar</b></a></li>
        @for (t of lista(); track t.id) {
          <li>
            <a class="tema" [routerLink]="t.id">
              @if (t.icone.startsWith('adm/tema-')) {
                <img [src]="t.icone" alt="" width="71" height="71" />
              } @else {
                <span class="circulo"><img [src]="t.icone" alt="" width="32" height="32" /></span>
              }
              <b>{{ t.nome }}</b>
              <small>{{ t.agendados }} agendados | {{ t.publicados }} publicados</small>
            </a>
            <button type="button" class="mais-acoes" [attr.aria-label]="'Ações do tema ' + t.nome" [attr.aria-expanded]="menu() === t.id" (click)="$event.stopPropagation(); menu.set(menu() === t.id ? '' : t.id)">
              <img src="adm/reticencias.svg" alt="" />
            </button>
            @if (menu() === t.id) {
              <div class="popover">
                <a [routerLink]="[t.id, 'editar']"><i class="fa-solid fa-pen" aria-hidden="true"></i>Editar</a>
                <button type="button" (click)="excluir.set(t)"><i class="fa-regular fa-trash-can" aria-hidden="true"></i>Excluir</button>
              </div>
            }
          </li>
        }
      </ul>
    </main>
    @if (excluir(); as t) {
      <app-modal titulo="Excluir tema" (fechar)="excluir.set(null)">
        <p>Você deseja excluir o tema <b>{{ t.nome }}</b>? Os seus dados serão excluídos permanentemente.</p>
        <footer>
          <button type="button" class="btn sec" (click)="excluir.set(null)">Cancelar</button>
          <button type="button" class="btn erro" (click)="confirmar(t)">Excluir</button>
        </footer>
      </app-modal>
    }`,
})
export class Temas {
  protected readonly store = inject(AdmStore);
  protected readonly menu = signal('');
  protected readonly excluir = signal<Tema | null>(null);
  protected readonly lista = computed(() =>
    this.store.temas().map((t) => {
      const s = this.store.doTema(t.id);
      return { ...t, agendados: s.filter((x) => x.agendamento).length, publicados: s.filter((x) => x.status === 'Publicado').length };
    }),
  );
  protected readonly tempo = computed(() => restante(this.store.proximo()!.agendamento!, this.store.agora()));
  protected readonly quando = computed(() => dataHora(this.store.proximo()!.agendamento!));

  protected confirmar(t: Tema) {
    this.store.excluirTema(t.id);
    this.excluir.set(null);
  }
}
