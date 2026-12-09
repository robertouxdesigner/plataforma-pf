import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { CampoView } from './campo-view';
import { MASCARAS, MAX_OPCOES, MODELOS_DATA, PALETA } from './campos';
import { Campo, TipoCampo } from './store';

/** Gaveta de parâmetros do campo (à esquerda) com a visualização ao lado. */
@Component({
  selector: 'app-campo-painel',
  imports: [CampoView, NgTemplateOutlet],
  host: { '(document:keydown.escape)': 'fechar.emit()' },
  template: `
    <div class="fundo" (click)="fechar.emit()"></div>
    <aside class="gaveta" role="dialog" aria-modal="true" aria-label="Parâmetros do campo">
      <header>
        <button type="button" class="voltar" (click)="fechar.emit()"><img src="adm/voltar.svg" alt="" width="16" height="16" />Voltar</button>
        <h2>{{ editando() ? 'Editar campo' : 'Adicionar campo' }}</h2>
      </header>
      <div class="miolo">
        <h3>Parâmetros</h3>
        <label class="campo">Selecionar o tipo de campo
          <select [value]="c().tipo" (change)="trocar($any($event.target).value)">
            @for (p of paleta; track p.tipo) { <option [value]="p.tipo" [selected]="p.tipo === c().tipo">{{ p.titulo }}</option> }
          </select>
        </label>

        @if (c().tipo === 'toggle') { <p class="dica-painel">Defina os items abaixo para compor as ações finais do formulário.</p> }
        @if (c().tipo === 'data') { <p class="dica-painel">Escolha tipo de data a ser definida.</p> }

        <label class="campo">
          <span>Título do campo<span class="req">*</span></span>
          <input type="text" [value]="c().titulo" [placeholder]="exTitulo()" [attr.aria-invalid]="tentou() && !c().titulo.trim()" (input)="set('titulo', $any($event.target).value)" />
          @if (tentou() && !c().titulo.trim()) { <em>Informe o título do campo.</em> }
          @else if (c().tipo === 'texto') { <small>Este é o texto que o requerente verá acima do campo.</small> }
        </label>

        @switch (c().tipo) {
          @case ('texto') {
            <label class="campo">Exemplo de preenchimento
              <input type="text" [value]="c().exemplo" placeholder="Ex: num_passaporte_anterior (sem espaços/acentos)" (input)="set('exemplo', $any($event.target).value)" />
            </label>
            <label class="marca"><input type="checkbox" [checked]="c().textoLongo" (change)="set('textoLongo', $any($event.target).checked)" />Habilitar campo de texto longo</label>
            <label class="marca"><input type="checkbox" [checked]="c().obrigatorio" (change)="set('obrigatorio', $any($event.target).checked)" />Campo Obrigatório</label>
            <label class="marca"><input type="checkbox" [checked]="c().apenasNumeros" (change)="set('apenasNumeros', $any($event.target).checked)" />Permitir apenas números</label>
            <label class="campo">Máximo de Caracteres
              <input type="text" inputmode="numeric" [value]="c().max" placeholder="Ex: 140" (input)="set('max', $any($event.target).value.replace(/\\D/g, ''))" />
            </label>
          }
          @case ('multipla') { <ng-container [ngTemplateOutlet]="escolha" /> }
          @case ('unica') { <ng-container [ngTemplateOutlet]="escolha" /> }
          @case ('select') { <ng-container [ngTemplateOutlet]="escolha" /> }
          @case ('toggle') {
            <label class="marca"><input type="checkbox" [checked]="c().obrigatorio" (change)="set('obrigatorio', $any($event.target).checked)" />Campo Obrigatório</label>
          }
          @case ('data') {
            <fieldset class="campo">
              <legend>Tipo de modelo:</legend>
              @for (m of modelos; track m.id) {
                <label class="marca"><input type="radio" name="modelo" [checked]="c().modeloData === m.id" (change)="set('modeloData', m.id)" />{{ m.rotulo }}</label>
              }
            </fieldset>
            <label class="marca"><input type="checkbox" [checked]="c().obrigatorio" (change)="set('obrigatorio', $any($event.target).checked)" />Campo Obrigatório</label>
          }
          @case ('alfa') {
            <label class="campo">Máscara
              <select (change)="set('mascara', $any($event.target).value)">
                <option value="" [selected]="!c().mascara" disabled>Selecione</option>
                @for (m of mascaras; track m.id) { <option [value]="m.id" [selected]="c().mascara === m.id">{{ m.rotulo }}</option> }
              </select>
              @if (tentou() && !c().mascara) { <em>Escolha uma máscara.</em> }
            </label>
            @if (c().mascara === 'custom') {
              <label class="campo">Máscara personalizada (A = letras, 9 = números)
                <input type="text" [value]="c().mascaraCustom" placeholder="Ex: AA-9999" [attr.aria-invalid]="tentou() && !c().mascaraCustom.trim()" (input)="set('mascaraCustom', $any($event.target).value.replace(/[^A-Za-z0-9./\\- ]/g, '').toUpperCase())" />
                @if (tentou() && !c().mascaraCustom.trim()) { <em>Informe a máscara.</em> }
              </label>
            }
            <h4>Regras de validação</h4>
            <label class="campo">Limite de quantidade de caracteres
              <input type="text" inputmode="numeric" [value]="c().limite" placeholder="Ex: 150" (input)="set('limite', $any($event.target).value.replace(/\\D/g, ''))" />
            </label>
            <label class="marca"><input type="checkbox" [checked]="c().obrigatorio" (change)="set('obrigatorio', $any($event.target).checked)" />Campo Obrigatório</label>
            <fieldset class="campo">
              <legend>Condicionante</legend>
              <label class="marca"><input type="radio" name="cond" [checked]="c().condicao === 'sempre'" (change)="set('condicao', 'sempre')" />Exibir sempre</label>
              <label class="marca"><input type="radio" name="cond" [checked]="c().condicao === 'quando'" [disabled]="!anteriores().length" (change)="set('condicao', 'quando')" />Exibir quando (preencher um campo anterior)</label>
            </fieldset>
            @if (c().condicao === 'quando') {
              <label class="campo">Campo
                <select [attr.aria-invalid]="tentou() && !c().condCampo" (change)="set('condCampo', $any($event.target).value)">
                  <option value="" [selected]="!c().condCampo" disabled>Selecione</option>
                  @for (a of anteriores(); track a.id) { <option [value]="a.id" [selected]="a.id === c().condCampo">{{ a.titulo || 'Campo sem título' }}</option> }
                </select>
                @if (tentou() && !c().condCampo) { <em>Escolha o campo anterior.</em> }
              </label>
            }
          }
        }

        <ng-template #escolha>
          <label class="campo">Exemplo de preenchimento (opcional)
            <input type="text" [value]="c().exemplo" placeholder="Ex: Escolha a resposta coerente ao serviço específico" (input)="set('exemplo', $any($event.target).value)" />
          </label>
          <label class="marca"><input type="checkbox" [checked]="c().obrigatorio" (change)="set('obrigatorio', $any($event.target).checked)" />Campo Obrigatório</label>
          <fieldset class="campo opcoes">
            <legend>Opções de respostas</legend>
            @for (o of c().opcoes; track $index) {
              <div class="linha-opcao">
                <input type="text" [value]="o" [attr.aria-label]="'Opção ' + ($index + 1)" [placeholder]="'Opção de resposta 0' + ($index + 1)" (input)="opcao($index, $any($event.target).value)" />
                <button type="button" class="lixo" [attr.aria-label]="'Remover opção ' + ($index + 1)" [disabled]="c().opcoes.length <= 2" (click)="remover($index)"><img src="adm/lixeira.svg" alt="" width="16" height="16" /></button>
              </div>
            }
            @if (tentou() && opcoesValidas() < 2) { <em>Informe ao menos 2 opções de resposta.</em> }
            <button type="button" class="mais" aria-label="Adicionar opção" [disabled]="c().opcoes.length >= max" (click)="adicionar()"><img src="adm/mais-circulo.svg" alt="" width="32" height="32" /></button>
            @if (c().opcoes.length >= max) { <small>Limite de {{ max }} opções.</small> }
          </fieldset>
        </ng-template>

        <div class="fim"><button type="button" class="btn verde" (click)="incluir()">{{ editando() ? 'Salvar' : 'Incluir' }}</button></div>
      </div>
    </aside>
    <section class="previa" aria-label="Visualização">
      <div class="cartao-previa">
        <h2>Visualização: <span>{{ nomeTipo() }}</span></h2>
        <div class="caixa"><app-campo-view [campo]="c()" [previa]="true" /></div>
      </div>
    </section>
  `,
})
export class CampoPainel {
  readonly campo = input.required<Campo>();
  readonly editando = input(false);
  readonly anteriores = input<Campo[]>([]);
  readonly salvar = output<Campo>();
  readonly fechar = output<void>();

  protected readonly paleta = PALETA;
  protected readonly modelos = MODELOS_DATA;
  protected readonly mascaras = MASCARAS;
  protected readonly max = MAX_OPCOES;
  protected readonly rascunho = signal<Campo | null>(null);
  protected readonly tentou = signal(false);
  protected readonly c = computed(() => this.rascunho() ?? this.campo());
  protected readonly nomeTipo = computed(() => PALETA.find((p) => p.tipo === this.c().tipo)!.titulo);
  protected readonly opcoesValidas = computed(() => this.c().opcoes.filter((o) => o.trim()).length);
  protected readonly exTitulo = computed(
    () => ({ texto: 'Ex: Nº do Passaporte Anterior (se houver)', multipla: 'Ex: Quais tipos de serviços', unica: 'Ex: Quais tipos de serviços', select: 'Ex: Estado de residência', toggle: 'Ex: Você possui registro?', data: 'Ex: Data de nascimento', alfa: 'Ex: Código' })[this.c().tipo],
  );

  protected set<K extends keyof Campo>(k: K, v: Campo[K]) {
    this.rascunho.set({ ...this.c(), [k]: v });
  }
  protected trocar(tipo: TipoCampo) {
    const atual = this.c();
    const precisa = tipo === 'multipla' || tipo === 'unica' || tipo === 'select';
    this.rascunho.set({ ...atual, tipo, opcoes: precisa ? (atual.opcoes.length ? atual.opcoes : ['', '']) : atual.opcoes });
    this.tentou.set(false);
  }
  protected opcao(i: number, v: string) {
    this.set('opcoes', this.c().opcoes.map((o, j) => (j === i ? v : o)));
  }
  protected adicionar() {
    if (this.c().opcoes.length < MAX_OPCOES) this.set('opcoes', [...this.c().opcoes, '']);
  }
  protected remover(i: number) {
    if (this.c().opcoes.length > 2) this.set('opcoes', this.c().opcoes.filter((_, j) => j !== i));
  }
  protected incluir() {
    const c = this.c();
    const escolha = c.tipo === 'multipla' || c.tipo === 'unica' || c.tipo === 'select';
    const ok =
      !!c.titulo.trim() &&
      (!escolha || this.opcoesValidas() >= 2) &&
      (c.tipo !== 'alfa' || (!!c.mascara && (c.mascara !== 'custom' || !!c.mascaraCustom.trim()) && (c.condicao === 'sempre' || !!c.condCampo)));
    if (!ok) return this.tentou.set(true);
    this.salvar.emit({ ...c, titulo: c.titulo.trim(), opcoes: escolha ? c.opcoes.filter((o) => o.trim()) : [] });
  }
}
