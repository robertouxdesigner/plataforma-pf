import { Component, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Modal, Trilha } from './shared';
import { DocumentoFinal } from './documento-final';
import { AdmStore, Cobranca, DocFinal, PESSOAS, RECURSO_PADRAO } from './store';

@Component({
  selector: 'app-servico-form',
  imports: [RouterLink, Trilha, Modal, DocumentoFinal],
  template: `<main class="adm">
    <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: tema()?.nome || 'Serviços', link: '/administracao/temas/' + temaId() }, ...(existente() ? [{ rotulo: existente()!.nome, link: '/administracao/temas/' + temaId() + '/servicos/' + servicoId() }] : []), { rotulo: existente() ? 'Edição de Serviço' : 'Inclusão de Serviço' }]" />
    <h1>{{ existente() ? 'Edição de Serviço' : 'Inclusão de Serviço' }}</h1>
    <form (submit)="$event.preventDefault(); salvar()" novalidate>
    <section class="bloco">
      <h2 class="azul">Dados gerais</h2>
      <label class="campo">Nome do Serviço
        <input type="text" [value]="nome()" (input)="nome.set($any($event.target).value)" [attr.aria-invalid]="enviado() && !nome().trim()" />
        @if (enviado() && !nome().trim()) { <em>Informe o nome do serviço.</em> }
      </label>
      <div class="campo">
        <div class="topo">
          <span id="rot-desc">Descrição:</span>
          <button type="button" class="btn texto" (click)="vendo.set(true)"><i class="fa-regular fa-eye" aria-hidden="true"></i>Visualizar descrição</button>
        </div>
        <div class="editor">
          <div class="ferramentas" role="toolbar" aria-label="Formatação">
            @for (f of ferramentas; track f.cmd) {
              <button type="button" [attr.aria-label]="f.rotulo" [title]="f.rotulo" (mousedown)="$event.preventDefault()" (click)="formatar(f.cmd)"><i class="fa-solid {{ f.icone }}" aria-hidden="true"></i></button>
            }
          </div>
          <div #area class="area" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="rot-desc" data-vazio="Digite a descrição do serviço" (input)="digitar()"></div>
          <p class="conta" [class.passou]="tamanho() > 2000">{{ tamanho() }}/2000</p>
        </div>
      </div>
      <h2 class="azul">Configuração de Cobrança</h2>
      <div class="cobrancas" role="radiogroup" aria-label="Configuração de Cobrança">
        @for (c of opcoes; track c.id) {
          <label class="cobranca" [class.escolhida]="cobranca() === c.id">
            <input type="radio" name="cobranca" [checked]="cobranca() === c.id" (change)="cobranca.set(c.id)" />
            <span class="bola">
              @if (c.img) { <img [src]="c.img" alt="" /> } @else { <i class="fa-regular fa-star" aria-hidden="true"></i> }
            </span>
            <b>{{ c.titulo }}</b>
            <span>{{ c.texto }}</span>
            <span class="campo" [class.off]="c.id === 'gratuito'">Valor
              <input type="text" inputmode="decimal" placeholder="R$ 0,00" [disabled]="cobranca() !== c.id || c.id === 'gratuito'" [value]="cobranca() === c.id ? valor() : ''" (input)="valor.set($any($event.target).value)" />
            </span>
          </label>
        }
      </div>
      @if (enviado() && !cobrancaOk()) { <em class="erro-form">Escolha a cobrança e, se houver taxa, informe o valor.</em> }
    </section>
    <section class="bloco">
      <h2 class="azul">Responsáveis</h2>
      <label class="campo">Gestor titular do serviço
        <input type="text" list="pessoas" placeholder="Buscar por nome, matrícula, login ou CPF" [value]="gestor()" (input)="gestor.set($any($event.target).value)" />
      </label>
      <label class="campo">Gestor substituto do serviço
        <input type="text" list="pessoas" placeholder="Buscar por nome, matrícula, login ou CPF" [value]="substituto()" (input)="substituto.set($any($event.target).value)" />
      </label>
      <datalist id="pessoas">
        @for (p of pessoas; track p) { <option [value]="p"></option> }
      </datalist>
    </section>
    <app-documento-final [doc]="docFinal()" (docChange)="docFinal.set($event)" />
    </form>
    <div class="doc-rodape rodape-servico">
      <a class="btn sec doc-botao" [routerLink]="existente() ? ['/administracao/temas', temaId(), 'servicos', servicoId()] : ['/administracao/temas', temaId()]">Voltar</a>
      <span class="rodape-esq">
        <button type="button" class="btn sec doc-botao" (click)="limpar()">Limpar</button>
        <button type="button" class="btn verde doc-botao" (click)="salvar()">Salvar</button>
      </span>
    </div>
  </main>
  @if (vendo()) {
    <app-modal titulo="Descrição do serviço" (fechar)="vendo.set(false)">
      <div [innerHTML]="html() || 'Nenhuma descrição digitada.'"></div>
    </app-modal>
  }`,
})
export class ServicoForm {
  readonly temaId = input.required<string>();
  /** Presente na rota de edição; ausente na inclusão. */
  readonly servicoId = input<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly existente = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly pessoas = PESSOAS;
  protected readonly gestor = signal('');
  protected readonly substituto = signal('');
  protected readonly docFinal = signal<DocFinal | null>(null);
  protected readonly nome = signal('');
  protected readonly html = signal('');
  protected readonly tamanho = signal(0);
  protected readonly cobranca = signal<Cobranca | ''>('');
  protected readonly valor = signal('');
  protected readonly enviado = signal(false);
  protected readonly vendo = signal(false);
  protected readonly cobrancaOk = computed(() => this.cobranca() === 'gratuito' || (!!this.cobranca() && /[1-9]/.test(this.valor())));
  protected readonly ferramentas = [
    { cmd: 'bold', rotulo: 'Negrito', icone: 'fa-bold' },
    { cmd: 'italic', rotulo: 'Itálico', icone: 'fa-italic' },
    { cmd: 'underline', rotulo: 'Sublinhado', icone: 'fa-underline' },
    { cmd: 'insertOrderedList', rotulo: 'Lista numerada', icone: 'fa-list-ol' },
    { cmd: 'insertUnorderedList', rotulo: 'Lista com marcadores', icone: 'fa-list-ul' },
    { cmd: 'removeFormat', rotulo: 'Limpar formatação', icone: 'fa-text-slash' },
  ];
  protected readonly opcoes: { id: Cobranca; titulo: string; texto: string; img: string }[] = [
    { id: 'gratuito', titulo: 'GRATUITO', texto: 'Isento de taxa', img: 'adm/gratuito.svg' },
    { id: 'unica', titulo: 'COBRANÇA ÚNICA', texto: 'Exige taxa', img: 'adm/cobranca-unica.svg' },
    { id: 'item', titulo: 'COBRANÇA POR ITEM', texto: 'Valor por item', img: '' },
  ];

  constructor() {
    afterNextRender(() => {
      const s = this.existente();
      if (!s) return;
      this.nome.set(s.nome);
      this.gestor.set(s.responsavel);
      this.docFinal.set(s.docFinal ?? null);
      this.substituto.set(s.substituto ?? '');
      this.area().nativeElement.textContent = s.descricao;
      this.digitar();
      this.cobranca.set(s.cobranca);
      this.valor.set(s.valor);
    });
  }

  protected formatar(cmd: string) {
    this.area().nativeElement.focus();
    document.execCommand(cmd);
    this.digitar();
  }
  protected digitar() {
    const el = this.area().nativeElement;
    this.tamanho.set(el.textContent!.length);
    this.html.set(el.textContent ? el.innerHTML : '');
  }
  protected limpar() {
    this.nome.set('');
    this.gestor.set('');
    this.substituto.set('');
    this.docFinal.set(null);
    this.area().nativeElement.innerHTML = '';
    this.digitar();
    this.cobranca.set('');
    this.valor.set('');
    this.enviado.set(false);
  }
  protected salvar() {
    this.enviado.set(true);
    if (!this.nome().trim() || !this.cobrancaOk() || this.tamanho() > 2000) return;
    const atual = this.existente();
    if (atual) {
      // editar um serviço publicado abre uma nova versão em rascunho
      const novaVersao = atual.rascunho ? {} : { rascunho: true, versao: atual.versao + 1, status: 'Em construção' as const };
      this.store.alterar(atual.id, {
        ...novaVersao, nome: this.nome().trim(), responsavel: this.gestor().trim(), substituto: this.substituto().trim(), docFinal: this.docFinal(), descricao: this.area().nativeElement.textContent!,
        cobranca: this.cobranca() as Cobranca, valor: this.cobranca() === 'gratuito' ? '' : this.valor(),
        atualizacao: new Date(), aprovado: false,
      });
      this.store.avisar('Serviço atualizado.');
      this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', atual.id]);
      return;
    }
    const id = `servico-${Date.now()}`;
    const agora = new Date();
    this.store.incluirServico({
      id, temaId: this.temaId(), nome: this.nome().trim(), descricao: this.area().nativeElement.textContent!,
      cobranca: this.cobranca() as Cobranca, valor: this.cobranca() === 'gratuito' ? '' : this.valor(),
      ativo: false, secaoAtiva: true, responsavel: this.gestor().trim(), substituto: this.substituto().trim(), docFinal: this.docFinal(), criacao: agora, atualizacao: agora,
      publicacao: null, agendamento: null, status: 'Em construção', versao: 1, aprovado: false, rascunho: true, usado: false,
      formulario: { atual: null, rascunho: null },
      recurso: { ...RECURSO_PADRAO },
      documentos: { atual: null, rascunho: null },
    });
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', id]);
  }
}
