import { Component, ElementRef, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdmStore } from './store';

export interface Passo {
  rotulo: string;
  link?: string;
}

@Component({
  selector: 'app-trilha',
  imports: [RouterLink],
  template: `<nav class="trilha" aria-label="Você está em">
    <a routerLink="/solicitacoes" aria-label="Início"><img src="adm/home.svg" alt="" width="16" height="14.2" /></a>
    @for (p of passos(); track p.rotulo) {
      <i class="fa-solid fa-angle-right" aria-hidden="true"></i>
      @if (p.link) {
        <a [routerLink]="p.link">{{ p.rotulo }}</a>
      } @else {
        <span aria-current="page">{{ p.rotulo }}</span>
      }
    }
  </nav>`,
})
export class Trilha {
  readonly passos = input.required<Passo[]>();
}

@Component({
  selector: 'app-modal',
  template: `<dialog #d class="modal" [attr.aria-label]="titulo()" (cancel)="$event.preventDefault(); fechar.emit()">
    <header>
      <h2>{{ titulo() }}</h2>
      <button type="button" class="x" aria-label="Fechar" (click)="fechar.emit()"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </header>
    <ng-content />
  </dialog>`,
})
export class Modal {
  readonly titulo = input.required<string>();
  readonly fechar = output<void>();
  private readonly d = viewChild.required<ElementRef<HTMLDialogElement>>('d');

  constructor() {
    afterNextRender(() => this.d().nativeElement.showModal());
  }
}

@Component({
  selector: 'app-aviso',
  template: `<p class="aviso" role="status" [hidden]="!store.aviso()">{{ store.aviso() }}</p>`,
})
export class Aviso {
  protected readonly store = inject(AdmStore);
}

/** Tempo restante dividido em dias, horas, minutos e segundos. */
export function restante(ate: Date, agora: number) {
  const s = Math.max(0, Math.floor((+ate - agora) / 1000));
  return [
    [Math.floor(s / 86400), 'dias'],
    [Math.floor(s / 3600) % 24, 'horas'],
    [Math.floor(s / 60) % 60, 'min'],
    [s % 60, 'seg'],
  ].map(([v, r]) => ({ v: String(v).padStart(2, '0'), r: r as string }));
}

export const data = (d: Date | null) => (d ? d.toLocaleDateString('pt-BR') : '—');
export const dataHora = (d: Date) => `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
