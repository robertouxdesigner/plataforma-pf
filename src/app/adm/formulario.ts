import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CampoPainel } from './campo-painel';
import { CampoView } from './campo-view';
import { PALETA, novoId } from './campos';
import { Aviso, Modal } from './shared';
import { AdmStore, Campo, FormVersao, ItemBiblioteca, Secao } from './store';

type Destino = { biblioteca: true } | { biblioteca: false; secao: string; indice: number };
type Painel = { campo: Campo; destino: Destino; editando: boolean };

@Component({
  selector: 'app-formulario',
  imports: [NgTemplateOutlet, Modal, Aviso, CampoPainel, CampoView],
  host: { '(document:click)': 'menuColunas.set(null)', '(document:keydown.escape)': 'menuColunas.set(null)' },
  template: `
    @if (s(); as s) {
      <div class="construtor-pagina">
        <aside class="bib-campos" aria-label="Biblioteca de Campos">
          <h2>Biblioteca de Campos</h2>
          <div class="bib-corpo">
            <div class="bib-grupo-linha">
              <button type="button" class="bib-grupo negrito" [attr.aria-expanded]="customAberto()" (click)="customAberto.set(!customAberto())">
                <span>Campos Gerais</span>
                <img src="adm/bib-seta.svg" alt="" width="14" height="16" [class.girado]="!customAberto()" />
              </button>
            </div>
            <p class="bib-descricao">Selecione os campos abaixo e arraste para a construção de formulário à direita.</p>
            @if (customAberto()) {
              <label class="bib-busca">
                <img src="adm/bib-busca.svg" alt="" width="16" height="16" />
                <input type="text" placeholder="Buscar campo..." aria-label="Buscar campo" [value]="busca()" (input)="busca.set($any($event.target).value)" />
              </label>
              <h3 class="bib-titulo">Campos Gerais</h3>
              <div class="bib-lista">
                @for (b of reutilizaveis(); track b.campo.id) { <ng-container [ngTemplateOutlet]="itemBib" [ngTemplateOutletContext]="{ $implicit: b }" /> }
                @if (!reutilizaveis().length) { <p class="bib-vazio">Nenhum campo encontrado.</p> }
              </div>
            }

            <button type="button" class="bib-grupo" [attr.aria-expanded]="govAberto()" (click)="govAberto.set(!govAberto())">
              <span>1. Campos Integrados</span>
              <img src="adm/bib-seta.svg" alt="" width="16" height="16" [class.girado]="!govAberto()" />
            </button>
            <p class="bib-descricao">Selecione os campos abaixo e arraste para a construção de formulário à direita.</p>
            @if (govAberto()) {
              <div class="bib-sub">
                <button type="button" class="bib-grupo" [attr.aria-expanded]="sigmaAberto()" (click)="sigmaAberto.set(!sigmaAberto())">
                  <span>Sigma PF (CAC)</span>
                  <img src="adm/bib-seta.svg" alt="" width="16" height="16" [class.girado]="!sigmaAberto()" />
                </button>
                @if (sigmaAberto()) {
                  <div class="bib-lista">
                    @for (b of govbr(); track b.campo.id) { <ng-container [ngTemplateOutlet]="itemBib" [ngTemplateOutletContext]="{ $implicit: b }" /> }
                  </div>
                }
              </div>
            }
          </div>
          <footer class="bib-rodape">
            <button type="button" class="btn azul-botao" (click)="criar()"><img src="adm/bib-mais.svg" alt="" width="20" height="20" />Criar Novo Campo</button>
          </footer>
        </aside>

        <div class="centro">
          <header class="topo-centro">
            <h1>{{ s.nome }}</h1>
          </header>

          <div class="conteudo-centro">
            <section class="cartao-estrutura" aria-label="Estrutura do Formulário">
              <header class="cab-estrutura">
                <h2>Estrutura do Formulário</h2>
                <img src="adm/bib-info.svg" alt="" width="16" height="16" title="Arraste os campos da biblioteca para dentro das seções." />
              </header>
              <div class="corpo-estrutura">
                @for (sec of secoes(); track sec.id) {
                  <section class="secao" [attr.aria-label]="'Seção ' + ($index + 1)">
                    <div class="cab-secao">
                      <div class="textos-secao">
                        <input class="titulo-form" type="text" [value]="sec.titulo" placeholder="Clique aqui para escrever o título da seção" [attr.aria-label]="'Título da seção ' + ($index + 1)" (input)="alterarSecao(sec.id, { titulo: $any($event.target).value })" />
                        <input class="subtitulo-form" type="text" [value]="sec.subtitulo" placeholder="Clique para adicionar um subtítulo" [attr.aria-label]="'Subtítulo da seção ' + ($index + 1)" (input)="alterarSecao(sec.id, { subtitulo: $any($event.target).value })" />
                      </div>
                      <div class="acoes-secao">
                        <span class="menu-colunas" (click)="$event.stopPropagation()">
                          <button type="button" class="botao-icone" aria-label="Dividir seção em colunas" aria-haspopup="menu" [attr.aria-expanded]="menuColunas() === sec.id" (click)="alternarMenu(sec.id)"><img src="adm/secao-colunas.svg" alt="" width="20" height="20" /></button>
                          @if (menuColunas() === sec.id) {
                            <div class="popover colunas" role="menu" aria-label="Número de colunas">
                              @for (n of [1, 2, 3]; track n) {
                                <button type="button" role="menuitemradio" [attr.aria-checked]="sec.colunas === n" [class.marcado]="sec.colunas === n" (click)="colunas(sec.id, n)">
                                  <i class="fa-solid fa-check" aria-hidden="true"></i>{{ n }} {{ n === 1 ? 'coluna' : 'colunas' }}
                                </button>
                              }
                            </div>
                          }
                        </span>
                        <button type="button" class="botao-icone" aria-label="Configurações da seção" aria-controls="propriedades" [attr.aria-expanded]="propriedades() === sec.id" (click)="propriedades.set(sec.id); secaoAtiva.set(sec.id)"><img src="adm/secao-config.svg" alt="" width="20" height="20" /></button>
                      </div>
                    </div>

                    <div class="zona" [class.alvo]="alvo()?.secao === sec.id && alvo()?.i === sec.campos.length" (dragover)="sobre($event, sec.id, sec.campos.length)" (drop)="soltar($event, sec.id, sec.campos.length)" (click)="secaoAtiva.set(sec.id)">
                      @if (sec.campos.length) {
                        <div class="grade" [style.--colunas]="sec.colunas">
                          @for (c of sec.campos; track c.id; let i = $index) {
                            <div class="item-campo" [class.alvo]="alvo()?.secao === sec.id && alvo()?.i === i" draggable="true" (dragstart)="arrastar($event, 'mover:' + sec.id + ':' + i)" (dragover)="sobre($event, sec.id, i)" (drop)="soltar($event, sec.id, i)">
                              <div class="acoes">
                                <button type="button" [attr.aria-label]="'Excluir campo ' + (c.titulo || (i + 1))" (click)="excluir.set({ secao: sec.id, indice: i })"><img src="adm/lixeira.svg" alt="" width="16" height="16" /></button>
                                @if (!c.govbr) {
                                  <button type="button" [attr.aria-label]="'Editar campo ' + (c.titulo || (i + 1))" (click)="editar(sec.id, i)"><img src="adm/lapis.svg" alt="" width="16" height="16" /></button>
                                }
                              </div>
                              <app-campo-view [campo]="c" />
                            </div>
                          }
                        </div>
                      } @else {
                        <p class="zona-vazia">Arraste campos aqui</p>
                      }
                    </div>
                  </section>
                }
                <button type="button" class="nova-secao" (click)="novaSecao()"><img src="adm/bib-mais-cinza.svg" alt="" width="20" height="20" />Adicionar Nova Seção</button>
              </div>
            </section>
          </div>
          <footer class="rodape-centro">
            <button type="button" class="btn sec" (click)="voltar()">Voltar</button>
            <button type="button" class="btn" (click)="salvar()">Salvar</button>
          </footer>
          <app-aviso />
        </div>

        @if (secaoProp(); as sp) {
          <aside class="propriedades" id="propriedades" aria-label="Propriedades">
            <header>
              <h2>Propriedades</h2>
              <button type="button" class="botao-icone" aria-label="Fechar propriedades" (click)="propriedades.set(null)"><img src="adm/fechar.svg" alt="" width="20" height="20" /></button>
            </header>
            <div class="corpo-prop">
              <label>Título da Seção
                <input type="text" [value]="sp.titulo" placeholder="Digite o título" (input)="alterarSecao(sp.id, { titulo: $any($event.target).value })" />
              </label>
              <label>Subtítulo
                <input type="text" [value]="sp.subtitulo" placeholder="Digite o subtítulo" (input)="alterarSecao(sp.id, { subtitulo: $any($event.target).value })" />
              </label>
              <label class="marca-prop"><input type="checkbox" [checked]="sp.obrigatoria" (change)="alterarSecao(sp.id, { obrigatoria: $any($event.target).checked })" />Seção obrigatória</label>
            </div>
          </aside>
        }
      </div>

      @if (painel(); as p) {
        <app-campo-painel [campo]="p.campo" [editando]="p.editando" [anteriores]="anteriores()" (salvar)="gravar($event)" (fechar)="painel.set(null)" />
      }
      @if (excluir() !== null) {
        <app-modal titulo="Excluir" (fechar)="excluir.set(null)">
          <p>Você deseja excluir este item? Os seus dados serão excluídos permanentemente.</p>
          <footer>
            <button type="button" class="btn sec" (click)="excluir.set(null)">Cancelar</button>
            <button type="button" class="btn erro" (click)="remover()">Sim</button>
          </footer>
        </app-modal>
      }
    }

    <ng-template #itemBib let-b>
      <button type="button" class="bib-item" [class.govbr]="b.govbr" draggable="true" [attr.aria-label]="'Incluir ' + b.campo.titulo + ' no formulário'" (click)="incluirDaBiblioteca(b.campo.id)" (dragstart)="arrastar($event, 'lib:' + b.campo.id)">
        <img class="arraste" src="adm/bib-arraste.svg" alt="" width="16" height="16" />
        @if (b.govbr) { <span class="ponto" aria-hidden="true"></span> }
        <img [src]="b.icone" alt="" width="16" height="16" />
        <span>{{ b.campo.titulo }}</span>
      </button>
    </ng-template>
  `,
})
export class Formulario {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  protected readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly secoes = signal<Secao[]>([]);
  protected readonly secaoAtiva = signal('');
  protected readonly propriedades = signal<string | null>(null);
  protected readonly secaoProp = computed(() => this.secoes().find((x) => x.id === this.propriedades()));
  protected readonly menuColunas = signal<string | null>(null);
  protected readonly painel = signal<Painel | null>(null);
  protected readonly excluir = signal<{ secao: string; indice: number } | null>(null);
  protected readonly alvo = signal<{ secao: string; i: number } | null>(null);
  protected readonly govAberto = signal(true);
  protected readonly sigmaAberto = signal(true);
  protected readonly customAberto = signal(true);
  protected readonly busca = signal('');
  protected readonly govbr = computed(() => this.store.biblioteca().filter((b) => b.govbr));
  protected readonly reutilizaveis = computed(() => {
    const q = this.busca().trim().toLowerCase();
    return this.store.biblioteca().filter((b) => !b.govbr && b.campo.titulo.toLowerCase().includes(q));
  });
  /** Campos que vêm antes do campo em edição, para a regra "Exibir quando". */
  protected readonly anteriores = computed(() => {
    const p = this.painel();
    if (!p || p.destino.biblioteca) return [];
    const { secao, indice } = p.destino;
    const lista: Campo[] = [];
    for (const sec of this.secoes()) {
      if (sec.id === secao) return [...lista, ...sec.campos.slice(0, indice)].filter((c) => c.id !== p.campo.id);
      lista.push(...sec.campos);
    }
    return lista;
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
      this.secoes.set(structuredClone(r.secoes));
      this.secaoAtiva.set(r.secoes[0]?.id ?? '');
    });
  }

  protected alterarSecao(id: string, dados: Partial<Secao>) {
    this.secoes.update((l) => l.map((x) => (x.id === id ? { ...x, ...dados } : x)));
  }
  protected novaSecao() {
    const id = `secao-${Date.now().toString(36)}`;
    this.secoes.update((l) => [...l, { id, titulo: '', subtitulo: '', colunas: 1, obrigatoria: false, campos: [] }]);
    this.secaoAtiva.set(id);
  }
  protected alternarMenu(id: string) {
    this.menuColunas.set(this.menuColunas() === id ? null : id);
  }
  protected colunas(id: string, n: number) {
    this.alterarSecao(id, { colunas: n as 1 | 2 | 3 });
    this.menuColunas.set(null);
  }

  private inserir(secaoId: string, campo: Campo, indice?: number) {
    this.secoes.update((l) =>
      l.map((x) => {
        if (x.id !== secaoId) return x;
        const campos = [...x.campos];
        campos.splice(indice ?? campos.length, 0, campo);
        return { ...x, campos };
      }),
    );
  }
  /** Campo salvo na biblioteca: entra direto na estrutura, sem abrir a aba lateral. */
  protected incluirDaBiblioteca(idItem: string, secaoId = this.secaoAtiva(), indice?: number) {
    const item = this.store.biblioteca().find((b) => b.campo.id === idItem);
    if (!item || !this.secoes().some((x) => x.id === secaoId)) return;
    this.inserir(secaoId, { ...structuredClone(item.campo), id: novoId(), ...(item.govbr ? { govbr: true } : {}) }, indice);
  }

  /** "Criar Novo Campo": o campo é salvo na biblioteca, e não no formulário. */
  protected criar() {
    this.painel.set({
      campo: { id: novoId(), tipo: 'texto', titulo: '', exemplo: '', obrigatorio: false, textoLongo: false, apenasNumeros: false, max: '', opcoes: [], modeloData: 'dma', mascara: '', mascaraCustom: '', limite: '', condicao: 'sempre', condCampo: '' },
      destino: { biblioteca: true },
      editando: false,
    });
  }
  protected editar(secao: string, indice: number) {
    const campo = structuredClone(this.secoes().find((x) => x.id === secao)!.campos[indice]);
    this.painel.set({ campo, destino: { biblioteca: false, secao, indice }, editando: true });
  }
  protected gravar(c: Campo) {
    const p = this.painel()!;
    if (p.destino.biblioteca) {
      const icone = PALETA.find((t) => t.tipo === c.tipo)!.icone;
      // Always assign a new unique id to the campo before saving to biblioteca
      const campoWithUniqueId = { ...c, id: novoId() };
      this.store.biblioteca.update((l) => [...l, { campo: campoWithUniqueId, govbr: false, icone } as ItemBiblioteca]);
      this.customAberto.set(true);
      this.store.avisar('Campo salvo na biblioteca. Arraste-o para uma seção.');
    } else {
      const { secao, indice } = p.destino;
      this.secoes.update((l) => l.map((x) => (x.id === secao ? { ...x, campos: x.campos.map((k, i) => (i === indice ? c : k)) } : x)));
    }
    this.painel.set(null);
  }
  protected remover() {
    const e = this.excluir();
    if (e) this.secoes.update((l) => l.map((x) => (x.id === e.secao ? { ...x, campos: x.campos.filter((_, i) => i !== e.indice) } : x)));
    this.excluir.set(null);
  }

  protected arrastar(e: DragEvent, dado: string) {
    e.dataTransfer?.setData('text/plain', dado);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copyMove';
  }
  protected sobre(e: DragEvent, secao: string, i: number) {
    e.preventDefault();
    e.stopPropagation();
    this.alvo.set({ secao, i });
  }
  protected soltar(e: DragEvent, secao: string, i: number) {
    e.preventDefault();
    e.stopPropagation();
    this.alvo.set(null);
    this.secaoAtiva.set(secao);
    const dado = e.dataTransfer?.getData('text/plain') ?? '';
    if (dado.startsWith('lib:')) this.incluirDaBiblioteca(dado.slice(4), secao, i);
    else if (dado.startsWith('mover:')) {
      const [, de, pos] = dado.split(':');
      const campo = this.secoes().find((x) => x.id === de)?.campos[Number(pos)];
      if (!campo) return;
      const ajuste = de === secao && i > Number(pos) ? i - 1 : i;
      this.secoes.update((l) => l.map((x) => (x.id === de ? { ...x, campos: x.campos.filter((_, k) => k !== Number(pos)) } : x)));
      this.inserir(secao, campo, ajuste);
    }
  }

  private versao(): FormVersao {
    return { ...this.s()!.formulario.rascunho!, secoes: this.secoes() };
  }
  protected salvar() {
    this.store.salvarFormulario(this.servicoId(), this.versao(), false);
    this.store.avisar('Rascunho do formulário salvo.');
    this.voltar();
  }
  protected voltar() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId()]);
  }
}
