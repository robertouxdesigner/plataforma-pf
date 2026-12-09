import { Component, computed, input, signal } from '@angular/core';
import { MODELOS_DATA, aplicarMascara, mascaraDe, nomeMascara } from './campos';
import { Campo } from './store';

/** Mostra como o requerente verá o campo. Usado na visualização do painel e na estrutura do formulário. */
@Component({
  selector: 'app-campo-view',
  host: { class: 'campo-view' },
  template: `
    @let c = campo();
    @if (c.tipo === 'toggle') {
      <label class="toggle-linha">
        <span>{{ titulo() }}@if (c.obrigatorio || (previa() && !c.titulo.trim())) {<span class="req">*</span>}</span>
        <input type="checkbox" class="interruptor" role="switch" [checked]="ligado()" (change)="ligado.set($any($event.target).checked)" />
      </label>
    } @else {
      <div class="rotulo">
        <span>{{ titulo() }}@if (c.obrigatorio || (previa() && !c.titulo.trim())) {<span class="req">*</span>}</span>
        @if (c.tipo === 'alfa') {
          <span class="info" tabindex="0" role="img" aria-label="Legenda de caracteres: A igual a letras, 9 igual a números">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            <span class="dica" role="tooltip">Legenda de caracteres:<br />A = Letras<br />9 = números</span>
          </span>
        }
      </div>
      @if (orientacao()) { <p class="orienta">{{ orientacao() }}</p> }
      @switch (c.tipo) {
        @case ('texto') {
          @if (c.textoLongo || previa()) {
            <textarea rows="4" [class.alto]="previa()" [placeholder]="c.exemplo || 'Digite'" [attr.maxlength]="c.max || null" (input)="contar($any($event.target))"></textarea>
          } @else {
            <input type="text" [placeholder]="c.exemplo || 'Digite'" [attr.maxlength]="c.max || null" [attr.inputmode]="c.apenasNumeros ? 'numeric' : null" (input)="contar($any($event.target))" />
          }
          <small class="contagem">{{ digitado() }}/{{ c.max || 140 }} caracteres</small>
        }
        @case ('multipla') {
          @for (o of opcoes(); track $index) {
            <label class="opcao"><input type="checkbox" /><span>{{ o }}</span></label>
          }
        }
        @case ('unica') {
          @for (o of opcoes(); track $index) {
            <label class="opcao"><input type="radio" [name]="c.id" /><span>{{ o }}</span></label>
          }
        }
        @case ('select') {
          <select [attr.aria-label]="titulo()">
            <option value="">Selecione</option>
            @for (o of opcoes(); track $index) { <option>{{ o }}</option> }
          </select>
        }
        @case ('data') {
          @let m = modelo();
          <div class="datas">
            <span class="data-campo"><input type="text" [placeholder]="placeholder()" [attr.aria-label]="titulo()" (input)="$any($event.target).value = mascarar($event, m.mascara)" /><i class="fa-regular fa-calendar-days" aria-hidden="true"></i></span>
            @if (c.modeloData === 'periodo') {
              <span class="ate">até</span>
              <span class="data-campo"><input type="text" [placeholder]="placeholder()" aria-label="Data final" (input)="$any($event.target).value = mascarar($event, m.mascara)" /><i class="fa-regular fa-calendar-days" aria-hidden="true"></i></span>
            }
          </div>
        }
        @case ('alfa') {
          <input type="text" [placeholder]="mascara()" [attr.maxlength]="c.limite || mascara().length || null" (input)="$any($event.target).value = mascarar($event, mascara())" />
        }
      }
    }
  `,
})
export class CampoView {
  readonly campo = input.required<Campo>();
  readonly previa = input(false);
  protected readonly ligado = signal(false);
  protected readonly digitado = signal(0);
  protected readonly modelo = computed(() => MODELOS_DATA.find((m) => m.id === this.campo().modeloData) ?? MODELOS_DATA[0]);
  protected readonly mascara = computed(() => mascaraDe(this.campo()));
  protected readonly placeholder = computed(() => this.modelo().mascara.replace(/99\/99\/9999/, 'DD/MM/AAAA').replace(/^99\/9999$/, 'MM/AAAA').replace(/^9999$/, 'AAAA'));
  protected readonly titulo = computed(() => {
    const c = this.campo();
    if (c.titulo.trim()) return c.titulo;
    return { texto: 'Nome do Campo', multipla: 'Título do campo', unica: 'Título do campo', select: 'Título do campo', toggle: 'Título do campo', data: 'Data', alfa: nomeMascara(c) || 'Alfanumérico' }[c.tipo];
  });
  protected readonly orientacao = computed(() => {
    const c = this.campo();
    if (c.tipo === 'multipla') return c.exemplo || 'Selecione todos os itens que se aplicam.';
    if (c.tipo === 'unica') return c.exemplo || 'Selecione uma das opções.';
    if (c.tipo === 'select') return c.exemplo || 'Selecione uma opção na lista.';
    return '';
  });
  protected readonly opcoes = computed(() => this.campo().opcoes.map((o, i) => o.trim() || `Opção de resposta ${String(i + 1).padStart(2, '0')}`));

  protected contar(el: HTMLInputElement | HTMLTextAreaElement) {
    if (this.campo().apenasNumeros) el.value = el.value.replace(/\D/g, '');
    this.digitado.set(el.value.length);
  }
  protected mascarar(e: Event, mascara: string) {
    return aplicarMascara((e.target as HTMLInputElement).value, mascara);
  }
}
