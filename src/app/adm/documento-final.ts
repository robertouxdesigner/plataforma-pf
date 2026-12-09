import { Component, input, output, signal } from '@angular/core';
import { Modal } from './shared';
import { DocFinal, TEMPLATES_DOC, docFinalPadrao } from './store';

const SUGESTOES = ['Nome completo', 'RG', 'CPF', 'CNPJ', 'Data de nascimento', 'Endereço', 'Filiação'];

@Component({
  selector: 'app-documento-final',
  imports: [Modal],
  template: `<section class="bloco">
    <div class="topo">
      <h2 class="azul">Documento Final gerado</h2>
      <div>
        <button type="button" class="seta" aria-label="Mostrar ou ocultar Documento Final gerado" [attr.aria-expanded]="aberto()" (click)="aberto.set(!aberto())"><i class="fa-solid" [class.fa-angle-up]="aberto()" [class.fa-angle-down]="!aberto()" aria-hidden="true"></i></button>
      </div>
    </div>
    @if (aberto()) {
      <p class="df-desc">Este documento virá a ser o documento oficialmente gerado após o Deferimento da Polícia Federal.</p>
      <div class="df-linha">
        <label class="campo df-select">Template do documento final gerado (opcional)
          <select [value]="doc()?.template ?? ''" (change)="escolher($any($event.target).value)">
            <option value="">Selecione o template do documento</option>
            @for (t of templates; track t) { <option [value]="t" [selected]="doc()?.template === t">{{ t }}</option> }
          </select>
        </label>
        @if (doc()) {
          <button type="button" class="btn sec" (click)="abrirEdicao()"><i class="fa-solid fa-pen-ruler" aria-hidden="true"></i>Customizar campos</button>
        }
      </div>
      @if (doc(); as d) {
        <div class="df-doc" [style.background-image]="d.fundo ? 'url(' + d.fundo + ')' : null" role="img" [attr.aria-label]="'Exemplo do documento ' + d.template">
          <header>
            @for (l of d.cabecalho; track $index) { <span>{{ l }}</span> }
          </header>
          <h3>{{ d.titulo }}</h3>
          <dl>
            @for (c of d.campos; track c.id) {
              <div><dt>{{ c.rotulo }}</dt><dd>{{ c.exemplo }}</dd></div>
            }
          </dl>
          <small>Documento de exemplo — os dados reais serão preenchidos na emissão.</small>
        </div>
      }
    }
  </section>
  @if (edit(); as e) {
    <app-modal titulo="Customizar campos" (fechar)="edit.set(null)">
      <div class="df-edit">
        <h3>Imagem de fundo</h3>
        <div class="df-fundo">
          @if (e.fundo) { <img [src]="e.fundo" alt="Imagem de fundo atual" /> } @else { <span>Sem imagem de fundo</span> }
          <label class="btn sec">{{ e.fundo ? 'Trocar imagem' : 'Acrescentar imagem' }}<input type="file" accept="image/*" hidden (change)="imagem($event)" /></label>
          @if (e.fundo) { <button type="button" class="btn erro" (click)="mudar({ fundo: '' })">Remover imagem</button> }
        </div>
        <h3>Textos do cabeçalho</h3>
        @for (l of e.cabecalho; track $index) {
          <div class="df-item">
            <input type="text" [attr.aria-label]="'Texto ' + ($index + 1)" [value]="l" (input)="texto($index, $any($event.target).value)" />
            <button type="button" class="olho perigo" aria-label="Remover texto" (click)="removerTexto($index)"><i class="fa-regular fa-trash-can" aria-hidden="true"></i></button>
          </div>
        }
        <button type="button" class="btn texto" (click)="mudar({ cabecalho: [...e.cabecalho, ''] })"><i class="fa-solid fa-plus" aria-hidden="true"></i>Acrescentar texto</button>
        <h3>Título do documento</h3>
        <input type="text" class="df-titulo" aria-label="Título do documento" [value]="e.titulo" (input)="mudar({ titulo: $any($event.target).value })" />
        <h3>Campos</h3>
        @for (c of e.campos; track c.id) {
          <div class="df-item">
            <input type="text" [attr.aria-label]="'Nome do campo'" placeholder="Nome do campo" [value]="c.rotulo" (input)="campo(c.id, 'rotulo', $any($event.target).value)" />
            <input type="text" aria-label="Exemplo do valor" placeholder="Exemplo do valor" [value]="c.exemplo" (input)="campo(c.id, 'exemplo', $any($event.target).value)" />
            <button type="button" class="olho perigo" [attr.aria-label]="'Remover campo ' + c.rotulo" (click)="mudar({ campos: e.campos.filter(x => x.id !== c.id) })"><i class="fa-regular fa-trash-can" aria-hidden="true"></i></button>
          </div>
        }
        <div class="df-chips" role="group" aria-label="Acrescentar campo">
          @for (s of sugestoes; track s) {
            <button type="button" class="df-chip" (click)="acrescentar(s)"><i class="fa-solid fa-plus" aria-hidden="true"></i>{{ s }}</button>
          }
          <button type="button" class="df-chip" (click)="acrescentar('')"><i class="fa-solid fa-plus" aria-hidden="true"></i>Outro campo</button>
        </div>
      </div>
      <footer>
        <button type="button" class="btn sec doc-botao" (click)="edit.set(null)">Cancelar</button>
        <button type="button" class="btn verde doc-botao" (click)="salvar()">Salvar</button>
      </footer>
    </app-modal>
  }`,
})
export class DocumentoFinal {
  readonly doc = input<DocFinal | null>(null);
  readonly docChange = output<DocFinal | null>();
  protected readonly templates = TEMPLATES_DOC;
  protected readonly sugestoes = SUGESTOES;
  protected readonly aberto = signal(true);
  protected readonly edit = signal<DocFinal | null>(null);
  private seq = 0;

  protected escolher(t: string) {
    this.docChange.emit(t ? docFinalPadrao(t) : null);
  }
  protected abrirEdicao() {
    const d = this.doc();
    if (d) this.edit.set({ ...d, cabecalho: [...d.cabecalho], campos: d.campos.map((c) => ({ ...c })) });
  }
  protected mudar(p: Partial<DocFinal>) {
    this.edit.update((e) => (e ? { ...e, ...p } : e));
  }
  protected texto(i: number, v: string) {
    this.edit.update((e) => (e ? { ...e, cabecalho: e.cabecalho.map((l, j) => (j === i ? v : l)) } : e));
  }
  protected removerTexto(i: number) {
    this.edit.update((e) => (e ? { ...e, cabecalho: e.cabecalho.filter((_, j) => j !== i) } : e));
  }
  protected campo(id: string, chave: 'rotulo' | 'exemplo', v: string) {
    this.edit.update((e) => (e ? { ...e, campos: e.campos.map((c) => (c.id === id ? { ...c, [chave]: v } : c)) } : e));
  }
  protected acrescentar(rotulo: string) {
    const e = this.edit();
    if (!e || (rotulo && e.campos.some((c) => c.rotulo === rotulo))) return;
    this.mudar({ campos: [...e.campos, { id: `n${Date.now()}${this.seq++}`, rotulo, exemplo: rotulo ? `(${rotulo.toLowerCase()})` : '' }] });
  }
  protected imagem(ev: Event) {
    const arq = (ev.target as HTMLInputElement).files?.[0];
    if (!arq) return;
    const r = new FileReader();
    r.onload = () => this.mudar({ fundo: String(r.result) });
    r.readAsDataURL(arq);
  }
  protected salvar() {
    const e = this.edit();
    if (!e) return;
    this.docChange.emit({ ...e, campos: e.campos.filter((c) => c.rotulo.trim()), cabecalho: e.cabecalho.filter((l) => l.trim()) });
    this.edit.set(null);
  }
}
