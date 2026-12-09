import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, afterNextRender, computed, input, output, signal, viewChild } from '@angular/core';
import { NoticiaConteudo, NoticiaServico, Servico } from './store';

type Etapa = 'pergunta' | 'datas' | 'externo' | 'interno';
const ETAPAS: Etapa[] = ['datas', 'externo', 'interno'];
const ROTULOS = ['Data das publicações', 'Notícia público externo', 'Notícia público interno'];
const vazio = (): NoticiaConteudo => ({ tipo: 'normal', titulo: '', link: '', descricao: '' });

/** Fluxo de notícia ao publicar: pergunta → datas → notícia externa → notícia interna. */
@Component({
  selector: 'app-publicar-noticia',
  template: `
    <dialog #d class="pn-modal" [class.pn-largo]="etapa() !== 'pergunta'" aria-labelledby="pn-titulo" (cancel)="$event.preventDefault(); fechar.emit()">
      <header class="pn-cab">
        <div>
          <h2 id="pn-titulo">{{ etapa() === 'pergunta' ? 'Deseja criar Banner de Notícia para este Serviço?' : 'Notícia' }}</h2>
          @if (etapa() !== 'pergunta') { <p>Crie notícias para grupo de usuários.</p> }
        </div>
        <button type="button" class="pn-fechar" aria-label="Fechar" (click)="fechar.emit()">×</button>
      </header>
      @if (etapa() !== 'pergunta') { <hr class="pn-linha" /> }

      @if (etapa() === 'pergunta') {
        <div class="pn-aviso">
          <img src="adm/pub-calendario.svg" alt="" width="46.5" height="55.5" />
          <p>Esta notícia será vinculada ao serviço {{ servico().nome }} e poderá ser agendada para os usuários do Portal PF.</p>
        </div>
        <div class="pn-ilustra" aria-hidden="true">
          <div class="pn-notebook"><img src="adm/pub-notebook.png" alt="" /></div>
          <span class="pn-etiqueta">Banner Notícia</span>
          <img class="pn-seta" src="adm/pub-seta.svg" alt="" />
        </div>
        <footer class="pn-rodape">
          <button type="button" class="btn sec" (click)="fechar.emit()">Voltar</button>
          <span class="pn-direita">
            <button type="button" class="btn sec pn-largo-btn" (click)="etapa.set('datas')">Criar Banner</button>
            <button type="button" class="btn pn-largo-btn" (click)="semBanner.emit()">Publicar sem Banner</button>
          </span>
        </footer>
      } @else {
        <ol class="pn-passos" aria-label="Etapas da notícia">
          @for (r of rotulos; track r; let i = $index) {
            <li [class.atual]="i === indice()" [class.feito]="i <= indice()" [attr.aria-current]="i === indice() ? 'step' : null">
              <span class="pn-bolinha">{{ i + 1 }}</span><span class="pn-rotulo">{{ r }}</span>
            </li>
          }
        </ol>

        @switch (etapa()) {
          @case ('datas') {
            <section class="pn-corpo">
              <h3>Serviço: {{ servico().nome }}</h3>
              <p class="pn-desc">Estabeleça o dia e horário em que o <b>Serviço</b> estará disponível para os usuários.</p>
              <label class="pn-campo pn-meio">
                <span class="pn-r">Data de início*</span>
                <input type="datetime-local" [value]="inicioServico()" [attr.aria-invalid]="tentou() && !inicioServico()" (input)="inicioServico.set($any($event.target).value)" />
              </label>
              <hr class="pn-div" />
              <div class="pn-cab-sec">
                <div>
                  <h3>Notícia</h3>
                  <p class="pn-desc">Estabeleça o período em que o Banner de Notícia estará visível para os usuários.</p>
                </div>
                <span class="pn-info" title="O banner aparece no Portal PF apenas dentro deste período." aria-label="O banner aparece no Portal PF apenas dentro deste período." role="img"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></span>
              </div>
              <div class="pn-duas">
                <label class="pn-campo">
                  <span class="pn-r">Início (inclusão)*</span>
                  <input type="datetime-local" [value]="inicio()" [attr.aria-invalid]="tentou() && !inicio()" (input)="inicio.set($any($event.target).value)" />
                </label>
                <label class="pn-campo">
                  <span class="pn-r">Fim (remoção)*</span>
                  <input type="datetime-local" [value]="fim()" [attr.aria-invalid]="tentou() && (!fim() || fim() <= inicio())" (input)="fim.set($any($event.target).value)" />
                </label>
              </div>
              @if (tentou() && !datasOk()) { <em class="pn-erro">Preencha as datas; o fim deve ser posterior ao início.</em> }
            </section>
          }
          @case ('externo') {
            <section class="pn-corpo">
              <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ n: externo, externo: true }" />
            </section>
          }
          @case ('interno') {
            <section class="pn-corpo">
              <p class="pn-pergunta">{{ manter() ? 'Deseja manter a mesma Notícia do público externo para o público interno?' : 'Deseja manter as mesmas informações anteriores do público externo para o público interno?' }}<span class="pn-req">*</span></p>
              <div class="pn-opcoes" role="radiogroup" aria-label="Notícia do público interno">
                <button type="button" role="radio" [attr.aria-checked]="manter()" [class.marcada]="manter()" (click)="manter.set(true)">
                  @if (manter()) { <i class="fa-solid fa-circle-check pn-ok" aria-hidden="true"></i> }
                  {{ manter() ? 'Sim, manter a mesma Notícia' : 'Manter a mesma Notícia' }}
                </button>
                <button type="button" role="radio" [attr.aria-checked]="!manter()" [class.marcada]="!manter()" (click)="manter.set(false)">
                  @if (!manter()) { <i class="fa-solid fa-circle-check pn-ok" aria-hidden="true"></i> }
                  {{ manter() ? 'Não, criar nova Notícia' : 'Criar nova Notícia para público interno' }}
                </button>
              </div>
              @if (!manter()) {
                <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ n: interno, externo: false }" />
              }
            </section>
          }
        }

        <footer class="pn-rodape">
          <button type="button" class="btn sec" (click)="voltar()">Voltar</button>
          <button type="button" class="btn" (click)="continuar()">{{ etapa() === 'interno' ? 'Publicar' : 'Continuar' }}</button>
        </footer>
      }
    </dialog>

    <ng-template #formulario let-n="n" let-ext="externo">
      @let c = n();
      <div class="pn-cores">
        <div class="pn-cores-cab">
          <p>{{ ext ? 'Habilite a cor para o tipo de notícia. (Normal e Alerta)' : 'Habilite a cor de acordo com a Previsualização.' }}</p>
          <div class="pn-tipos" role="radiogroup" aria-label="Tipo de notícia">
            <button type="button" role="radio" class="normal" [attr.aria-checked]="c.tipo === 'normal'" [class.marcada]="c.tipo === 'normal'" (click)="tipo(n, 'normal')"><span class="pn-icone"><i class="fa-regular fa-newspaper" aria-hidden="true"></i></span>Normal</button>
            <button type="button" role="radio" class="alerta" [attr.aria-checked]="c.tipo === 'alerta'" [class.marcada]="c.tipo === 'alerta'" (click)="tipo(n, 'alerta')"><span class="pn-icone"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>Alerta</button>
          </div>
        </div>
        @if (ext) { <p class="pn-mini">PREVIEW BANNER NOTÍCIA</p> }
        <div class="pn-banner" [class.alerta]="c.tipo === 'alerta'" aria-label="Previsualização do banner">
          <i class="pn-marca fa-solid" [class.fa-newspaper]="c.tipo === 'normal'" [class.fa-shield-halved]="c.tipo === 'alerta'" aria-hidden="true"></i>
          <div class="pn-texto">
            <b>{{ c.titulo || 'Nova seção de Formulário Dinâmico no Portal' }}</b>
            <span>{{ c.descricao || 'Esta seção irá permitir que gestores possibilitem formulários dinâmicos para registro das solicitações.' }}</span>
          </div>
          <span class="pn-acesse"><i class="fa-regular fa-paper-plane" aria-hidden="true"></i><u>Acesse aqui</u></span>
        </div>
      </div>
      <p class="pn-desc">Elabore o banner notícia para a publicação do serviço.</p>
      <div class="pn-duas">
        <label class="pn-campo">
          <span class="pn-r">Título da Notícia*</span>
          <input type="text" placeholder="Descreva aqui" [value]="c.titulo" [attr.aria-invalid]="tentou() && !c.titulo.trim()" (input)="campo(n, 'titulo', $any($event.target).value)" />
        </label>
        <label class="pn-campo">
          <span class="pn-r">Link para página externa <span class="pn-opc">(opcional)</span></span>
          <input type="text" placeholder="Ex: www.gov.br" [disabled]="!ext" [value]="c.link" (input)="campo(n, 'link', $any($event.target).value)" />
        </label>
      </div>
      <label class="pn-campo">
        <span class="pn-r">Descrição <span class="pn-opc">{{ ext ? '(Texto complementar à mensagem padrão).' : '(Texto complementar ao título da notícia)' }}</span></span>
        <textarea rows="5" maxlength="250" placeholder="Descreva aqui" [value]="c.descricao" (input)="campo(n, 'descricao', $any($event.target).value)"></textarea>
        <span class="pn-conta">{{ c.descricao.length }}/250 caracteres</span>
      </label>
      @if (tentou() && !c.titulo.trim()) { <em class="pn-erro">Informe o título da notícia.</em> }
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
})
export class PublicarNoticia {
  readonly servico = input.required<Servico>();
  readonly fechar = output<void>();
  /** Publicar sem criar banner: segue para o modal de data. */
  readonly semBanner = output<void>();
  readonly publicar = output<{ inicioServico: string; noticia: NoticiaServico }>();

  private readonly d = viewChild.required<ElementRef<HTMLDialogElement>>('d');
  protected readonly rotulos = ROTULOS;
  protected readonly etapa = signal<Etapa>('pergunta');
  protected readonly indice = computed(() => ETAPAS.indexOf(this.etapa()));
  protected readonly tentou = signal(false);

  protected readonly inicioServico = signal('');
  protected readonly inicio = signal('');
  protected readonly fim = signal('');
  protected readonly externo = signal<NoticiaConteudo>(vazio());
  protected readonly interno = signal<NoticiaConteudo>(vazio());
  protected readonly manter = signal(true);
  protected readonly datasOk = computed(() => !!this.inicioServico() && !!this.inicio() && !!this.fim() && this.fim() > this.inicio());

  constructor() {
    afterNextRender(() => this.d().nativeElement.showModal());
  }

  protected tipo(n: { update: (f: (c: NoticiaConteudo) => NoticiaConteudo) => void }, t: 'normal' | 'alerta') {
    n.update((c) => ({ ...c, tipo: t }));
  }
  protected campo(n: { update: (f: (c: NoticiaConteudo) => NoticiaConteudo) => void }, k: 'titulo' | 'link' | 'descricao', v: string) {
    n.update((c) => ({ ...c, [k]: v }));
  }
  protected voltar() {
    const i = this.indice();
    this.tentou.set(false);
    this.etapa.set(i === 0 ? 'pergunta' : ETAPAS[i - 1]);
  }
  protected continuar() {
    const e = this.etapa();
    if (e === 'datas') {
      if (!this.datasOk()) return this.tentou.set(true);
    } else if (e === 'externo') {
      if (!this.externo().titulo.trim()) return this.tentou.set(true);
    } else if (!this.manter() && !this.interno().titulo.trim()) return this.tentou.set(true);
    this.tentou.set(false);
    if (e !== 'interno') return this.etapa.set(ETAPAS[this.indice() + 1]);
    this.publicar.emit({
      inicioServico: this.inicioServico(),
      noticia: { inicio: this.inicio(), fim: this.fim(), externo: this.externo(), interno: this.manter() ? null : this.interno() },
    });
  }
}
