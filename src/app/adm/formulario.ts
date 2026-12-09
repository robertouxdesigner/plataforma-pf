import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CampoPainel } from './campo-painel';
import { CampoView } from './campo-view';
import { PALETA, novoCampo } from './campos';
import { Aviso, Modal, Trilha } from './shared';
import { AdmStore, Campo, FormVersao, TipoCampo } from './store';

type Painel = { campo: Campo; indice: number | null; editando: boolean };

@Component({
  selector: 'app-formulario',
  imports: [Trilha, Modal, Aviso, CampoPainel, CampoView],
  template: `
    @if (s(); as s) {
      <div class="construtor-pagina">
        <header class="barra-form">
          <h1>{{ s.nome }}</h1>
          <button type="button" class="btn verde" (click)="salvar(true)">Salvar e Publicar</button>
        </header>

        <div class="construtor">
          <section class="paleta" aria-label="Campos">
            <div class="paleta-topo">
              <h2>Campos</h2>
              <p>Selecione os campos abaixo e arraste para a construção de formulário à direita.</p>
              @for (p of paleta; track p.tipo) {
                <button type="button" class="item-paleta" draggable="true" (click)="incluirPadrao(p.tipo)" (dragstart)="arrastar($event, 'novo:' + p.tipo)">
                  <img class="arraste" src="adm/pal-arraste.svg" alt="" width="16" height="16" />
                  @if (p.tipo === 'toggle') { <span class="ico-switch"><img [src]="p.icone" alt="" /></span> }
                  @else { <img [src]="p.icone" alt="" width="24" height="24" /> }
                  <span>{{ p.rotulo }}</span>
                </button>
              }
            </div>
            <button type="button" class="btn azul-botao" (click)="novo('texto')">Adicionar Campo</button>
          </section>

          <div class="area-form">
            <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: 'Serviços', link: '/administracao/temas/' + temaId() }, { rotulo: s.nome, link: '/administracao/temas/' + temaId() + '/servicos/' + servicoId() }, { rotulo: 'Detalhes do Serviço', link: '/administracao/temas/' + temaId() + '/servicos/' + servicoId() }, { rotulo: 'Construtor de Formulário' }]" />
            <section class="cartao-form" aria-label="Formulário">
              <div class="secao-form">
                <div class="cab-secao">
                <div class="textos-secao">
                <input class="titulo-form" type="text" [value]="titulo()" placeholder="Clique aqui para escrever o título do formulário" aria-label="Título do formulário" [attr.aria-invalid]="erroTitulo()" (input)="titulo.set($any($event.target).value); erroTitulo.set(false)" />
                @if (erroTitulo()) { <em class="erro-form">Informe o título do formulário.</em> }
                <input class="subtitulo-form" type="text" [value]="subtitulo()" placeholder="Clique para adicionar um subtítulo" aria-label="Subtítulo do formulário" (input)="subtitulo.set($any($event.target).value)" />
                </div>
                <div class="acoes-secao">
                  <button type="button" class="botao-icone" aria-label="Colunas da seção" aria-controls="propriedades" [attr.aria-expanded]="propriedades()" (click)="propriedades.set(true)"><img src="adm/secao-colunas.svg" alt="" width="20" height="20" /></button>
                  <button type="button" class="botao-icone" aria-label="Configurações da seção" aria-controls="propriedades" [attr.aria-expanded]="propriedades()" (click)="propriedades.set(true)"><img src="adm/secao-config.svg" alt="" width="20" height="20" /></button>
                </div>
                </div>

                <div class="lista" (dragover)="sobre($event)" (drop)="soltar($event, campos().length)">
                  @for (c of campos(); track c.id; let i = $index) {
                    <div class="item-campo" [class.alvo]="alvo() === i" draggable="true" (dragstart)="arrastar($event, 'mover:' + i)" (dragover)="sobre($event, i)" (drop)="soltar($event, i)">
                      <div class="acoes">
                        <button type="button" [attr.aria-label]="'Excluir campo ' + (c.titulo || (i + 1))" (click)="excluir.set(i)"><img src="adm/lixeira.svg" alt="" width="16" height="16" /></button>
                        <button type="button" [attr.aria-label]="'Editar campo ' + (c.titulo || (i + 1))" (click)="editar(i)"><img src="adm/lapis.svg" alt="" width="16" height="16" /></button>
                      </div>
                      <app-campo-view [campo]="c" />
                    </div>
                  }
                  <div class="solte" [class.alvo]="alvo() === campos().length">Arraste campos aqui</div>
                </div>
              </div>

              <footer class="rodape-form">
                <button type="button" class="btn sec" (click)="voltar()">Cancelar</button>
                <span>
                  <button type="button" class="btn sec" [disabled]="!campos().length" (click)="limpar.set(true)">Limpar</button>
                  <button type="button" class="btn verde" (click)="salvar(false)">Salvar</button>
                </span>
              </footer>
            </section>
          </div>

          @if (propriedades()) {
            <aside class="propriedades" id="propriedades" aria-label="Propriedades">
              <header>
                <h2>Propriedades</h2>
                <button type="button" class="botao-icone" aria-label="Fechar propriedades" (click)="propriedades.set(false)"><img src="adm/fechar.svg" alt="" width="20" height="20" /></button>
              </header>
              <div class="corpo-prop">
                <label>Título da Seção
                  <input type="text" [value]="titulo()" placeholder="Digite o título" (input)="titulo.set($any($event.target).value); erroTitulo.set(false)" />
                </label>
                <label>Subtítulo
                  <input type="text" [value]="subtitulo()" placeholder="Digite o subtítulo" (input)="subtitulo.set($any($event.target).value)" />
                </label>
                <label>Visibilidade
                  <select><option>Sempre visível</option></select>
                </label>
                <label class="marca-prop"><input type="checkbox" [checked]="secaoObrigatoria()" (change)="secaoObrigatoria.set($any($event.target).checked)" />Seção obrigatória</label>
              </div>
            </aside>
          }
        </div>
        <app-aviso />
      </div>

      @if (painel(); as p) {
        <app-campo-painel [campo]="p.campo" [editando]="p.editando" [anteriores]="anteriores()" (salvar)="gravar($event)" (fechar)="painel.set(null)" />
      }
      @if (excluir() !== null) {
        <app-modal titulo="Excluir" (fechar)="excluir.set(null)">
          <p>Você deseja excluir este item? Os seus dados serão excluídos permanentemente.</p>
          <footer>
            <button type="button" class="btn sec" (click)="excluir.set(null)">Cancelar</button>
            <button type="button" class="btn perigo" (click)="remover()">Sim</button>
          </footer>
        </app-modal>
      }
      @if (limpar()) {
        <app-modal titulo="Limpar formulário" (fechar)="limpar.set(false)">
          <p>Você deseja remover todos os campos do formulário? Os seus dados serão excluídos permanentemente.</p>
          <footer>
            <button type="button" class="btn sec" (click)="limpar.set(false)">Cancelar</button>
            <button type="button" class="btn perigo" (click)="limparTudo()">Sim</button>
          </footer>
        </app-modal>
      }
    }
  `,
})
export class Formulario {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly paleta = PALETA;
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly titulo = signal('');
  protected readonly subtitulo = signal('');
  protected readonly campos = signal<Campo[]>([]);
  protected readonly erroTitulo = signal(false);
  protected readonly propriedades = signal(false);
  protected readonly secaoObrigatoria = signal(false);
  protected readonly painel = signal<Painel | null>(null);
  protected readonly excluir = signal<number | null>(null);
  protected readonly limpar = signal(false);
  protected readonly alvo = signal<number | null>(null);
  protected readonly anteriores = computed(() => {
    const p = this.painel();
    return this.campos().slice(0, p?.indice ?? this.campos().length).filter((c) => c.id !== p?.campo.id);
  });
  private carregado = '';

  constructor() {
    effect(() => {
      const id = this.servicoId();
      if (this.carregado === id || !this.s()) return;
      this.carregado = id;
      this.store.iniciarFormulario(id);
      const r = this.store.servicos().find((x) => x.id === id)!.formulario.rascunho;
      if (!r) return;
      this.titulo.set(r.titulo);
      this.subtitulo.set(r.subtitulo);
      this.secaoObrigatoria.set(!!r.secaoObrigatoria);
      this.campos.set(structuredClone(r.campos));
    });
  }

  protected novo(tipo: TipoCampo, indice: number | null = null) {
    this.painel.set({ campo: novoCampo(tipo), indice, editando: false });
  }
  /** Campo predefinido: entra no formulário como está, sem abrir a aba lateral. */
  protected incluirPadrao(tipo: TipoCampo, indice: number = this.campos().length) {
    this.campos.update((l) => {
      const novo = [...l];
      novo.splice(indice, 0, novoCampo(tipo));
      return novo;
    });
  }
  protected editar(i: number) {
    this.painel.set({ campo: structuredClone(this.campos()[i]), indice: i, editando: true });
  }
  protected gravar(c: Campo) {
    const p = this.painel()!;
    this.campos.update((l) => {
      if (p.editando && p.indice !== null) return l.map((x, i) => (i === p.indice ? c : x));
      const novo = [...l];
      novo.splice(p.indice ?? l.length, 0, c);
      return novo;
    });
    this.painel.set(null);
  }
  protected remover() {
    const i = this.excluir();
    if (i !== null) this.campos.update((l) => l.filter((_, j) => j !== i));
    this.excluir.set(null);
  }
  protected limparTudo() {
    this.campos.set([]);
    this.limpar.set(false);
  }

  protected arrastar(e: DragEvent, dado: string) {
    e.dataTransfer?.setData('text/plain', dado);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copyMove';
  }
  protected sobre(e: DragEvent, i: number | null = null) {
    e.preventDefault();
    e.stopPropagation();
    this.alvo.set(i ?? this.campos().length);
  }
  protected soltar(e: DragEvent, i: number) {
    e.preventDefault();
    e.stopPropagation();
    this.alvo.set(null);
    const dado = e.dataTransfer?.getData('text/plain') ?? '';
    if (dado.startsWith('novo:')) this.incluirPadrao(dado.slice(5) as TipoCampo, i);
    else if (dado.startsWith('mover:')) {
      const de = Number(dado.slice(6));
      this.campos.update((l) => {
        const novo = [...l];
        const [c] = novo.splice(de, 1);
        novo.splice(i > de ? i - 1 : i, 0, c);
        return novo;
      });
    }
  }

  private versao(): FormVersao {
    const r = this.s()!.formulario.rascunho!;
    return { ...r, titulo: this.titulo().trim(), subtitulo: this.subtitulo().trim(), campos: this.campos(), secaoObrigatoria: this.secaoObrigatoria() };
  }
  protected salvar(publicar: boolean) {
    if (publicar && !this.titulo().trim()) return this.erroTitulo.set(true);
    if (publicar && !this.campos().length) return this.store.avisar('Inclua ao menos um campo para publicar o formulário.');
    this.store.salvarFormulario(this.servicoId(), this.versao(), publicar);
    this.store.avisar(publicar ? 'Formulário publicado.' : 'Rascunho do formulário salvo.');
    this.voltar();
  }
  protected voltar() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId()]);
  }
}
