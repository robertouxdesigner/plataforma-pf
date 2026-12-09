import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MultiSelect, OpcaoMulti } from './multi-select';
import { Aviso, Trilha } from './shared';
import { AdmStore, Campo, DocVersao, Documento, RegraDoc } from './store';

const CONDICOES: OpcaoMulti[] = [
  { valor: 'igual', rotulo: 'Igual', detalhe: '(caso o usuário opte apenas por esta opção)' },
  { valor: 'diferente', rotulo: 'Diferente', detalhe: '(caso o usuário não escolha a opção pré-selecionada)' },
  { valor: 'incluso', rotulo: 'Incluso', detalhe: '(caso escolha uma das opções selecionada)' },
];
const SUGESTOES = ['Comprovante de residência', 'Documento de identificação', 'Certidão de nascimento', 'Comprovante de renda'];

@Component({
  selector: 'app-documentos',
  imports: [MultiSelect, Trilha, Aviso],
  template: `
    @if (s(); as s) {
      <main class="adm">
        <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: tema()?.nome || 'Tema', link: '/administracao/temas/' + temaId() }, { rotulo: s.nome, link: voltarLink() }, { rotulo: 'Construtor de Documentos' }]" />
        <h1>Construtor de Documentos</h1>

        <section class="doc-cartao" aria-label="Documentos">
          <header class="doc-cab">
            <h2>Documentos</h2>
            <p>Configure os documentos que serão solicitados ao usuário durante o preenchimento do documento.</p>
          </header>

          <div class="doc-lista">
            @for (d of docs(); track d.id; let i = $index) {
              <article class="doc-item" [attr.aria-label]="'Documento ' + (i + 1)">
                <header class="doc-titulo-linha">
                  <span class="doc-numero" aria-hidden="true">{{ i + 1 }}</span>
                  <h3>Documento</h3>
                </header>
                @if (docs().length > 1) {
                  <button type="button" class="doc-remover" [attr.aria-label]="'Excluir documento ' + (i + 1)" (click)="remover(d.id)"><img src="adm/doc-lixeira-vermelha.svg" alt="" width="17.5" height="17.5" /></button>
                }

                <div class="doc-linha">
                  <label class="doc-campo doc-titulo">
                    <span class="doc-rotulo">Título do documento*</span>
                    <input type="text" placeholder="Ex: Comprovante de residência" [value]="d.titulo" [attr.aria-invalid]="tentou() && !d.titulo.trim()" (input)="alterar(d.id, { titulo: $any($event.target).value })" />
                    @if (tentou() && !d.titulo.trim()) { <em>Informe o título do documento.</em> }
                  </label>
                  <fieldset class="doc-radios">
                    <legend class="doc-rotulo">Este documento é obrigatório?*</legend>
                    <div>
                      <label><input type="radio" [name]="'obr-' + d.id" [checked]="d.obrigatorio === true" (change)="alterar(d.id, { obrigatorio: true })" />Sim</label>
                      <label><input type="radio" [name]="'obr-' + d.id" [checked]="d.obrigatorio === false" (change)="alterar(d.id, { obrigatorio: false })" />Não</label>
                    </div>
                    @if (tentou() && d.obrigatorio === null) { <em>Escolha uma opção.</em> }
                  </fieldset>
                  <fieldset class="doc-radios">
                    <legend class="doc-rotulo">Este documento possui tipos possíveis?*</legend>
                    <div>
                      <label><input type="radio" [name]="'tip-' + d.id" [checked]="d.possuiTipos === true" (change)="alterar(d.id, { possuiTipos: true })" />Sim</label>
                      <label><input type="radio" [name]="'tip-' + d.id" [checked]="d.possuiTipos === false" (change)="alterar(d.id, { possuiTipos: false, tipos: [] })" />Não</label>
                    </div>
                    @if (tentou() && d.possuiTipos === null) { <em>Escolha uma opção.</em> }
                  </fieldset>
                </div>

                @if (d.possuiTipos) {
                  <div class="doc-tipos-add">
                    <label class="doc-campo">
                      <span class="doc-rotulo">Tipos possíveis*</span>
                      <input type="text" class="com-seta" list="sugestoes-tipos" placeholder="Digite aqui" [value]="novoTipo()" [attr.aria-invalid]="tentou() && !d.tipos.length" (input)="novoTipo.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); adicionarTipo(d.id)" />
                    </label>
                    <button type="button" class="doc-mais-circulo" aria-label="Adicionar tipo" (click)="adicionarTipo(d.id)"><img src="adm/doc-mais-circulo.svg" alt="" width="18" height="18" /></button>
                  </div>
                  @if (tentou() && !d.tipos.length) { <em class="doc-erro">Inclua ao menos um tipo.</em> }
                  @if (d.tipos.length) {
                    <table class="doc-tabela">
                      <thead><tr><th scope="col">Tipos</th><th scope="col" class="doc-acao">Ação</th></tr></thead>
                      <tbody>
                        @for (t of d.tipos; track t) {
                          <tr>
                            <td>{{ t }}</td>
                            <td class="doc-acao"><button type="button" class="doc-lixo" [attr.aria-label]="'Excluir tipo ' + t" (click)="removerTipo(d.id, t)"><img src="adm/doc-lixeira.svg" alt="" width="17.5" height="17.5" /></button></td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  }
                }

                <hr class="doc-divisor" />
                <div class="doc-cond-cab">
                  <h4>Condicional de exibição do documento</h4>
                  <div class="doc-cond-texto">
                    <p>Configure a regras de exibição(ões) do(s) documento(os) para o usuário respondente abaixo. Nesta seção, selecione os dados previamente cadastrado do formulário e selecione o item para criar a condicional de exibição.</p>
                    <img src="adm/doc-info.svg" alt="" width="22" height="22" title="As regras usam os campos do formulário do serviço." />
                  </div>
                </div>

                <div class="doc-cond-linha">
                  <fieldset class="doc-radios">
                    <legend class="doc-rotulo">O documento possui regra de exibição condicional?*</legend>
                    <div>
                      <label><input type="radio" [name]="'cnd-' + d.id" [checked]="d.condicional === true" (change)="definirCondicional(d, true)" />Sim</label>
                      <label><input type="radio" [name]="'cnd-' + d.id" [checked]="d.condicional === false" (change)="definirCondicional(d, false)" />Não</label>
                    </div>
                    @if (tentou() && d.condicional === null) { <em>Escolha uma opção.</em> }
                  </fieldset>
                  <button type="button" class="btn sec doc-add-campo" [disabled]="d.condicional !== true" (click)="adicionarRegra(d)"><img src="adm/doc-mais.svg" alt="" width="10.33" height="10.33" />Adicionar campo</button>
                </div>

                @if (d.condicional) {
                  @for (r of d.regras; track $index; let k = $index) {
                    <hr class="doc-divisor" />
                    <div class="doc-item-regra">
                      <h4>{{ k + 1 }}- Item</h4>
                      @if (d.regras.length > 1) {
                        <button type="button" class="doc-lixo vermelho" [attr.aria-label]="'Excluir item ' + (k + 1)" (click)="removerRegra(d, k)"><img src="adm/doc-lixeira-vermelha.svg" alt="" width="17.5" height="17.5" /></button>
                      }
                    </div>
                    <div class="doc-regra">
                      <label class="doc-campo">
                        <span class="doc-rotulo">1 - Selecione o campo (originário do formulário)*</span>
                        <select class="com-seta" [attr.aria-invalid]="tentou() && !r.campo" (change)="alterarRegra(d, k, { campo: $any($event.target).value, opcoes: [] })">
                          <option value="" [selected]="!r.campo" disabled>Selecione</option>
                          @for (c of camposForm(); track c.id) { <option [value]="c.id" [selected]="c.id === r.campo">{{ c.titulo }}</option> }
                        </select>
                      </label>
                      <div class="doc-campo">
                        <span class="doc-rotulo">2 - Selecione a Condição para a opção a ser selecionada no item 3*</span>
                        <app-multi-select [opcoes]="condicoes" [selecionados]="r.condicoes" rotulo="Condição" [invalido]="tentou() && !r.condicoes.length" (mudou)="alterarRegra(d, k, { condicoes: $event })" />
                      </div>
                      <div class="doc-campo">
                        <span class="doc-rotulo">3 - Selecione(s) opção(ões) desejada(s) a ser respondida pelo usuário*</span>
                        <app-multi-select [opcoes]="opcoesDoCampo(r.campo)" [selecionados]="r.opcoes" rotulo="Opções do campo" [invalido]="tentou() && !r.opcoes.length" (mudou)="alterarRegra(d, k, { opcoes: $event })" />
                      </div>
                    </div>
                    @if (tentou() && (!r.campo || !r.condicoes.length || !r.opcoes.length)) { <em class="doc-erro">Preencha os três itens da regra.</em> }
                  }
                }
              </article>
            }

            <button type="button" class="btn sec doc-adicionar" (click)="adicionar()"><img src="adm/doc-mais.svg" alt="" width="10.33" height="10.33" />Adicionar</button>
          </div>
        </section>

        <div class="doc-rodape">
          <button type="button" class="btn sec doc-botao" (click)="voltar()">Voltar</button>
          <button type="button" class="btn verde doc-botao" (click)="salvar()">Salvar</button>
        </div>
        <datalist id="sugestoes-tipos">@for (t of sugestoes; track t) { <option [value]="t"></option> }</datalist>
        <app-aviso />
      </main>
    }
  `,
})
export class Documentos {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly condicoes = CONDICOES;
  protected readonly sugestoes = SUGESTOES;
  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly docs = signal<Documento[]>([]);
  protected readonly novoTipo = signal('');
  protected readonly tentou = signal(false);
  /** Campos do formulário do serviço (rascunho ou versão atual). */
  protected readonly camposForm = computed<Campo[]>(() => {
    const f = this.s()?.formulario;
    const v = f?.rascunho ?? f?.atual;
    return (v?.secoes ?? []).flatMap((x) => x.campos).filter((c) => c.titulo.trim());
  });
  private carregado = '';

  constructor() {
    effect(() => {
      const id = this.servicoId();
      if (this.carregado === id || !this.s()) return;
      this.carregado = id;
      this.store.iniciarDocumentos(id);
      const r = this.store.servicos().find((x) => x.id === id)!.documentos.rascunho;
      if (r) this.docs.set(structuredClone(r.itens));
    });
  }

  protected voltarLink() {
    return '/administracao/temas/' + this.temaId() + '/servicos/' + this.servicoId();
  }
  protected opcoesDoCampo(id: string): OpcaoMulti[] {
    const c = this.camposForm().find((x) => x.id === id);
    if (!c) return [];
    const lista = c.tipo === 'toggle' ? ['Sim', 'Não'] : c.opcoes;
    return lista.map((o) => ({ valor: o, rotulo: o }));
  }

  protected alterar(id: string, dados: Partial<Documento>) {
    this.docs.update((l) => l.map((d) => (d.id === id ? { ...d, ...dados } : d)));
  }
  protected adicionar() {
    this.docs.update((l) => [...l, { id: `doc-${Date.now().toString(36)}`, titulo: '', obrigatorio: null, possuiTipos: null, tipos: [], condicional: false, regras: [] }]);
  }
  protected remover(id: string) {
    this.docs.update((l) => (l.length > 1 ? l.filter((d) => d.id !== id) : l));
  }
  protected adicionarTipo(id: string) {
    const t = this.novoTipo().trim();
    const d = this.docs().find((x) => x.id === id);
    if (!t || !d || d.tipos.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    this.alterar(id, { tipos: [...d.tipos, t] });
    this.novoTipo.set('');
  }
  protected removerTipo(id: string, tipo: string) {
    const d = this.docs().find((x) => x.id === id);
    if (d) this.alterar(id, { tipos: d.tipos.filter((x) => x !== tipo) });
  }
  protected definirCondicional(d: Documento, sim: boolean) {
    this.alterar(d.id, { condicional: sim, regras: sim ? (d.regras.length ? d.regras : [this.regraVazia()]) : [] });
  }
  private regraVazia(): RegraDoc {
    return { campo: '', condicoes: [], opcoes: [] };
  }
  protected adicionarRegra(d: Documento) {
    this.alterar(d.id, { regras: [...d.regras, this.regraVazia()] });
  }
  protected removerRegra(d: Documento, k: number) {
    this.alterar(d.id, { regras: d.regras.filter((_, i) => i !== k) });
  }
  protected alterarRegra(d: Documento, k: number, dados: Partial<RegraDoc>) {
    this.alterar(d.id, { regras: d.regras.map((r, i) => (i === k ? { ...r, ...dados } : r)) });
  }

  private valido() {
    return this.docs().every(
      (d) =>
        d.titulo.trim() &&
        d.obrigatorio !== null &&
        d.possuiTipos !== null &&
        (!d.possuiTipos || d.tipos.length) &&
        d.condicional !== null &&
        (!d.condicional || d.regras.every((r) => r.campo && r.condicoes.length && r.opcoes.length)),
    );
  }
  protected salvar() {
    if (!this.valido()) return this.tentou.set(true);
    const r = this.s()!.documentos.rascunho!;
    const v: DocVersao = { ...r, itens: this.docs() };
    this.store.salvarDocumentos(this.servicoId(), v);
    this.store.avisar('Rascunho dos documentos salvo.');
    this.voltar();
  }
  protected voltar() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId()]);
  }
}
