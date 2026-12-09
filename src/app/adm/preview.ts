import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CampoView } from './campo-view';
import { Aviso, Trilha } from './shared';
import { AdmStore } from './store';

const PASSOS = ['Serviço', 'Formulário', 'Documentos', 'Termos', 'GRU'];

/** Termos de exemplo (o construtor de Termos ainda não existe no protótipo). */
const TERMOS = [
  {
    titulo: 'Termo de Ciência, Compromisso e Responsabilidade*',
    texto: 'Declaro que tenho conhecimento das obrigações inerentes ao serviço solicitado, dos preceitos legais e regulamentares aplicáveis, e que assumo a responsabilidade por todo e qualquer ato ou fato relativo à minha pessoa ou aos produtos controlados sob minha posse e guarda.',
  },
  {
    titulo: 'Declaração de Segurança do Acervo*',
    texto: 'Declaro que o local de guarda do meu acervo atende às condições de segurança previstas na norma aplicável ao serviço solicitado.',
  },
];

@Component({
  selector: 'app-preview',
  imports: [CampoView, Trilha, Aviso],
  template: `
    @if (s(); as s) {
      <main class="adm">
        <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: tema()?.nome || 'Tema', link: '/administracao/temas/' + temaId() }, { rotulo: s.nome, link: voltarLink() }, { rotulo: 'Preview' }]" />
        <h1>Pré-visualização</h1>

        <ol class="pv-passos" aria-label="Etapas do serviço">
          @for (p of passos; track p; let i = $index) {
            <li [class.atual]="i === passo()" [class.feito]="i < passo()" [class.inicio]="i === 0" [attr.aria-current]="i === passo() ? 'step' : null">
              <span class="pv-bola">{{ i + 1 }}</span>
              <span class="pv-nome">{{ p }}</span>
            </li>
          }
        </ol>

        @switch (passo()) {
          @case (0) {
            <section class="pv-cartao" aria-label="Motivo da solicitação">
              <h2>Motivo da solicitação</h2>
              <div class="pv-linha">
                <div class="pv-selecao">
                  <label class="pv-campo">
                    <span class="pv-rotulo">Serviço*</span>
                    <select (change)="trocarServico($any($event.target).value)">
                      @for (x of servicosTema(); track x.id) { <option [value]="x.id" [selected]="x.id === s.id">{{ x.nome }}</option> }
                    </select>
                  </label>
                  <span class="pv-alerta" aria-hidden="true">!</span>
                </div>
                <div class="pv-taxa" role="note">
                  <span>{{ s.cobranca === 'gratuito' ? 'Serviço sem cobrança' : 'Taxa do serviço' }}</span>
                  <b>{{ s.cobranca === 'gratuito' ? 'Gratuito' : s.valor + (s.cobranca === 'item' ? ' por item' : '') }}</b>
                </div>
              </div>
            </section>
          }
          @case (1) {
            @for (sec of secoes(); track sec.id; let i = $index) {
              <section class="pv-cartao" [attr.aria-label]="sec.titulo || 'Seção ' + (i + 1)">
                <h2>{{ sec.titulo || 'Seção ' + (i + 1) }}</h2>
                @if (sec.subtitulo) { <p class="pv-sub">{{ sec.subtitulo }}</p> }
                <div class="grade" [style.--colunas]="sec.colunas">
                  @for (c of sec.campos; track c.id) { <app-campo-view [campo]="c" /> }
                </div>
              </section>
            } @empty {
              <section class="pv-cartao"><h2>Formulário</h2><p class="pv-sub">Este serviço ainda não possui formulário.</p></section>
            }
          }
          @case (2) {
            <section class="pv-cartao" aria-label="Documentos">
              <h2>Documentos</h2>
              <div class="pv-docs">
                @for (d of documentos(); track d.id; let i = $index) {
                  <div class="pv-doc">
                    <div class="pv-doc-info">
                      <p class="pv-doc-titulo">{{ i + 1 }} - {{ d.titulo || 'Documento sem título' }}{{ d.obrigatorio ? '*' : '' }}</p>
                      @if (d.possuiTipos) {
                        <label class="pv-campo pv-tipo">
                          <span class="pv-rotulo">Tipo de documento enviado</span>
                          <select><option value="">Selecionar</option>@for (t of d.tipos; track t) { <option>{{ t }}</option> }</select>
                        </label>
                      }
                    </div>
                    <div class="pv-anexo" [class.vazio]="!arquivos()[d.id]">
                      @if (arquivos()[d.id]; as n) {
                        <div class="pv-arquivo">
                          <span class="pv-arquivo-nome"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>{{ n > 1 ? 'Vários arquivos enviados' : 'Documento.pdf' }}</span>
                          <small>{{ n > 1 ? (n * 2.5).toFixed(1) + ' mbytes' : '345 kbytes' }}</small>
                        </div>
                        <div class="pv-anexo-acoes">
                          <button type="button" class="btn pv-azul" (click)="anexar(d.id, 1)">Anexar mais <i class="fa-solid fa-plus" aria-hidden="true"></i></button>
                          <button type="button" class="btn sec pv-vermelho" (click)="anexar(d.id, 0)">Excluir <i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>
                        </div>
                      } @else {
                        <button type="button" class="btn pv-azul" (click)="anexar(d.id, 1)">Anexar Documentos <i class="fa-solid fa-paperclip" aria-hidden="true"></i></button>
                      }
                    </div>
                  </div>
                } @empty {
                  <p class="pv-sub">Este serviço ainda não possui documentos.</p>
                }
              </div>
            </section>
            <section class="pv-cartao" aria-label="Informações adicionais">
              <label class="pv-campo">
                <span class="pv-titulo-cartao">Informações adicionais</span>
                <textarea rows="3" placeholder="Digite"></textarea>
              </label>
            </section>
          }
          @case (3) {
            @for (t of termos; track t.titulo) {
              <section class="pv-cartao" [attr.aria-label]="t.titulo">
                <h2>{{ t.titulo }}</h2>
                <p class="pv-termo">{{ t.texto }}</p>
                <label class="pv-aceite"><input type="checkbox" checked />Declaro estar ciente e de acordo com o exposto acima.</label>
              </section>
            }
          }
          @case (4) {
            <section class="pv-cartao" aria-label="Dados para pagamento da GRU">
              <h2>Dados para pagamento da GRU</h2>
              @if (s.cobranca === 'gratuito') {
                <p class="pv-sub">Este serviço não possui GRU.</p>
              } @else {
                <dl class="pv-dados">
                  <div><dt>Nome do Contribuinte</dt><dd>Nome do requerente</dd></div>
                  <div><dt>CPF</dt><dd>000.000.000-00</dd></div>
                </dl>
                <hr />
                <div class="pv-gru">
                  <dl class="pv-dados">
                    <div><dt>UG/Gestão</dt><dd>167086/00001</dd></div>
                    <div><dt>Nome da Unidade Favorecida</dt><dd>Fundo do Exército</dd></div>
                    <div><dt>Código de Recolhimento</dt><dd>11300-0</dd></div>
                    <div><dt>Data de Vencimento</dt><dd>20/11/2025</dd></div>
                    <div class="largo"><dt>Instruções</dt><dd>Recolhimento de taxa do serviço {{ s.nome }}</dd></div>
                  </dl>
                  <div class="pv-valor" role="note">
                    <span>Valor da GRU</span>
                    <b>{{ s.valor }}</b>
                  </div>
                </div>
              }
            </section>
          }
        }

        <div class="pv-rodape">
          <button type="button" class="btn sec" (click)="voltar()">Voltar</button>
          <button type="button" class="btn" (click)="continuar()">{{ ultimo() ? (publicar() ? 'Publicar' : 'Concluir') : 'Continuar' }}</button>
        </div>
        <app-aviso />
      </main>
    } @else {
      <main class="adm"><p>Serviço não encontrado.</p></main>
    }
  `,
})
export class Preview {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  /** Quando presente, o último passo publica o serviço. */
  readonly publicar = input<string>();

  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);

  protected readonly passos = PASSOS;
  protected readonly termos = TERMOS;
  protected readonly passo = signal(0);
  protected readonly arquivos = signal<Record<string, number>>({});

  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly servicosTema = computed(() => this.store.servicos().filter((x) => x.temaId === this.temaId()));
  protected readonly secoes = computed(() => {
    const f = this.s()?.formulario;
    return (f?.rascunho ?? f?.atual)?.secoes.filter((x) => x.campos.length) ?? [];
  });
  protected readonly documentos = computed(() => {
    const d = this.s()?.documentos;
    return (d?.rascunho ?? d?.atual)?.itens.filter((x) => x.titulo.trim()) ?? [];
  });
  protected readonly ultimo = computed(() => this.passo() === PASSOS.length - 1);

  protected voltarLink() {
    return `/administracao/temas/${this.temaId()}/servicos/${this.servicoId()}`;
  }
  protected trocarServico(id: string) {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', id, 'preview'], { queryParamsHandling: 'preserve' });
    this.passo.set(0);
  }
  protected anexar(id: string, delta: number) {
    this.arquivos.update((a) => ({ ...a, [id]: delta ? (a[id] ?? 0) + 1 : 0 }));
  }
  protected voltar() {
    if (this.passo() === 0) this.router.navigateByUrl(this.voltarLink());
    else this.passo.update((p) => p - 1);
  }
  protected continuar() {
    if (!this.ultimo()) return this.passo.update((p) => p + 1);
    if (this.publicar()) {
      this.store.publicar(this.servicoId());
      this.store.avisar('Serviço publicado.');
    } else this.store.avisar('Fim da pré-visualização.');
    this.router.navigateByUrl(this.voltarLink());
  }
}
