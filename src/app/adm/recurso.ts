import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Aviso, Trilha } from './shared';
import { AdmStore, FORMATOS_RECURSO, Recurso } from './store';

@Component({
  selector: 'app-recurso',
  imports: [Trilha, Aviso],
  template: `
    @if (s(); as s) {
      <main class="adm">
        <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: tema()?.nome || 'Tema', link: '/administracao/temas/' + temaId() }, { rotulo: s.nome, link: voltarLink() }, { rotulo: 'Parametrização' }]" />
        <div class="titulo-linha param-topo">
          <h1>Parametrização do recurso: {{ s.nome }}</h1>
        </div>
        <p class="lead">Defina parâmetros para decisão deste serviço.</p>

        <div class="param-cartoes">
          <section class="param-cartao" aria-label="Documento de suporte">
            <div class="param-linha">
              <div class="param-cab">
                <h3>Este serviço exige documento de suporte no recurso?<span class="req">*</span></h3>
                <p>Define se a anexação de documentos será obrigatória ou opcional.</p>
              </div>
              <div class="param-radios" role="radiogroup" aria-label="Este serviço exige documento de suporte no recurso?">
                <label><input type="radio" name="exige" [checked]="r().exigeDocumento" (change)="alterar({ exigeDocumento: true })" />Sim</label>
                <label><input type="radio" name="exige" [checked]="!r().exigeDocumento" (change)="alterar({ exigeDocumento: false })" />Não</label>
              </div>
            </div>

            <div class="param-grade">
              <label class="param-campo">
                <span class="param-rotulo">Quantidade máxima de arquivos <span class="req">*</span></span>
                <small>Limite de arquivos por recurso.</small>
                <input type="text" inputmode="numeric" [value]="r().maxArquivos" [disabled]="!r().exigeDocumento" [attr.aria-invalid]="tentou() && erroQtd()" (input)="alterar({ maxArquivos: somenteNumeros($event) })" />
                @if (tentou() && erroQtd()) { <em>Informe um número maior que zero.</em> }
              </label>
              <label class="param-campo">
                <span class="param-rotulo">Tamanho máximo por arquivo (MB) <span class="req">*</span></span>
                <small>Limite permitido para cada arquivo.</small>
                <span class="com-sufixo">
                  <input type="text" inputmode="numeric" [value]="r().tamanhoMb" [disabled]="!r().exigeDocumento" [attr.aria-invalid]="tentou() && erroTamanho()" (input)="alterar({ tamanhoMb: somenteNumeros($event) })" />
                  <span class="sufixo">MB</span>
                </span>
                @if (tentou() && erroTamanho()) { <em>Informe um número maior que zero.</em> }
              </label>
            </div>

            <fieldset class="param-formatos" [disabled]="!r().exigeDocumento">
              <legend>Formatos de arquivo permitidos <span class="req">*</span></legend>
              <small>Selecione um ou mais formatos aceitos no upload.</small>
              <div class="chips">
                @for (f of formatos; track f) {
                  <button type="button" class="chip-formato" [attr.aria-pressed]="r().formatos.includes(f)" (click)="alternarFormato(f)">{{ f }}</button>
                }
              </div>
              @if (tentou() && erroFormatos()) { <em>Selecione ao menos um formato.</em> }
            </fieldset>
          </section>

          <section class="param-cartao" aria-label="Razões do recurso">
            <header class="param-secao-cab">
              <h2>Razões do recurso</h2>
              <p>Defina o preenchimento e a orientação mostrada ao solicitante.</p>
            </header>
            <div class="param-descricao">
              <label for="descricao">Descricão</label>
              <textarea id="descricao" rows="4" maxlength="500" placeholder="Descreva aqui" [value]="r().descricao" (input)="alterar({ descricao: $any($event.target).value })"></textarea>
              <small class="param-conta">{{ r().descricao.length }}/500 caracteres</small>
            </div>
          </section>
        </div>
        <app-aviso />
        <div class="doc-rodape rodape-servico">
          <button type="button" class="btn sec doc-botao" (click)="voltar()">Voltar</button>
          <button type="button" class="btn verde doc-botao" (click)="salvar()">Salvar</button>
        </div>
      </main>
    }
  `,
})
export class ParametrizacaoRecurso {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly formatos = FORMATOS_RECURSO;
  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly r = signal<Recurso>({ exigeDocumento: true, maxArquivos: '', tamanhoMb: '', formatos: [], descricao: '' });
  protected readonly tentou = signal(false);
  protected readonly erroQtd = computed(() => this.r().exigeDocumento && !(Number(this.r().maxArquivos) > 0));
  protected readonly erroTamanho = computed(() => this.r().exigeDocumento && !(Number(this.r().tamanhoMb) > 0));
  protected readonly erroFormatos = computed(() => this.r().exigeDocumento && !this.r().formatos.length);
  private carregado = '';

  constructor() {
    effect(() => {
      const s = this.s();
      if (!s || this.carregado === s.id) return;
      this.carregado = s.id;
      this.r.set(structuredClone(s.recurso));
    });
  }

  protected voltarLink() {
    return '/administracao/temas/' + this.temaId() + '/servicos/' + this.servicoId();
  }
  protected alterar(dados: Partial<Recurso>) {
    this.r.update((x) => ({ ...x, ...dados }));
  }
  protected somenteNumeros(e: Event) {
    const el = e.target as HTMLInputElement;
    el.value = el.value.replace(/\D/g, '');
    return el.value;
  }
  protected alternarFormato(f: string) {
    this.r.update((x) => ({ ...x, formatos: x.formatos.includes(f) ? x.formatos.filter((k) => k !== f) : [...x.formatos, f] }));
  }
  protected salvar() {
    if (this.erroQtd() || this.erroTamanho() || this.erroFormatos()) return this.tentou.set(true);
    this.store.alterar(this.servicoId(), { recurso: this.r() });
    this.store.avisar('Parametrização do recurso salva.');
    this.voltar();
  }
  protected voltar() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId()]);
  }
}
