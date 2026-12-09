import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Aviso, Trilha } from './shared';
import { AdmStore, BIBLIOTECA, NOMES_ICONE, PESSOAS, Tema } from './store';

@Component({
  selector: 'app-tema-form',
  imports: [RouterLink, Trilha, Aviso],
  template: `<main class="adm">
    <app-trilha [passos]="[{ rotulo: 'Administração', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: temaId() ? 'Editar Tema' : 'Adicionar Temas' }]" />
    <h1>{{ temaId() ? 'Edição de Tema' : 'Inclusão de Tema' }}</h1>
    @if (!temaId()) {
      <p class="lead">Inclua o tema para abranger a cartela de serviços para o usuário externo.</p>
    }
    <form (submit)="$event.preventDefault(); salvar(false)" novalidate>
      <section class="bloco">
        <h2>Dados do Tema</h2>
        <label class="campo">Título do tema*
          <input type="text" placeholder="Digite" [value]="t().nome" (input)="mudar('nome', $any($event.target).value)" [attr.aria-invalid]="enviado() && !t().nome.trim()" />
          @if (enviado() && !t().nome.trim()) { <em>Informe o título do tema.</em> }
        </label>
        <fieldset class="campo">
          <legend>Biblioteca de ícones para tema <span class="req">*</span></legend>
          <div class="biblioteca">
            @for (i of icones; track i) {
              <button type="button" [attr.aria-label]="'Ícone ' + nomes[i]" [title]="nomes[i]" [attr.aria-pressed]="t().icone === 'adm/lib-' + i + '.svg'" (click)="mudar('icone', 'adm/lib-' + i + '.svg')">
                <img [src]="'adm/lib-' + i + '.svg'" alt="" width="22" height="22" />
              </button>
            }
          </div>
          @if (enviado() && !t().icone) { <em>Escolha um ícone ou envie um arquivo.</em> }
        </fieldset>
        <div class="campo">Upload
          <label class="solta" (dragover)="$event.preventDefault()" (drop)="$event.preventDefault(); enviar($event.dataTransfer?.files)">
            <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i>
            <span>Arraste arquivo ou <b>clique para enviar</b></span>
            <small>{{ arquivo() || 'SVG ou PNG até 1MB' }}</small>
            <input type="file" accept=".svg,.png" (change)="enviar($any($event.target).files)" />
          </label>
        </div>
        <label class="campo">Descrição
          <textarea rows="5" maxlength="500" placeholder="Digite" [value]="t().descricao" (input)="mudar('descricao', $any($event.target).value)"></textarea>
        </label>
        <p class="conta">{{ t().descricao.length }}/500 caracteres</p>
      </section>
      <section class="bloco">
        <h2>Responsáveis</h2>
        @for (r of responsaveis; track r.chave) {
          <label class="campo"><span>{{ r.rotulo }}<span class="req">*</span></span>
            <input type="text" list="pessoas" placeholder="Buscar por nome, matrícula, login ou CPF" [value]="t()[r.chave]" (input)="mudar(r.chave, $any($event.target).value)" [attr.aria-invalid]="enviado() && !t()[r.chave].trim()" />
            @if (enviado() && !t()[r.chave].trim()) { <em>Informe o {{ r.rotulo.toLowerCase() }}.</em> }
          </label>
        }
        <datalist id="pessoas">
          @for (p of pessoas; track p) { <option [value]="p"></option> }
        </datalist>
      </section>
      <div class="acoes">
        <a class="btn sec" [routerLink]="temaId() ? ['/administracao/temas', temaId()] : ['/administracao/temas']">Cancelar</a>
        <span></span>
        @if (temaId()) {
          <button type="submit" class="btn">Salvar</button>
        } @else {
          <button type="submit" class="btn sec">Salvar Tema</button>
          <button type="button" class="btn" (click)="salvar(true)">Continuar para Serviço</button>
        }
      </div>
    </form>
    <app-aviso />
  </main>`,
})
export class TemaForm implements OnInit {
  readonly temaId = input<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly icones = BIBLIOTECA;
  protected readonly nomes = NOMES_ICONE;
  protected readonly pessoas = PESSOAS;
  protected readonly responsaveis = [
    { chave: 'gestorTema', rotulo: 'Gestor do tema' },
    { chave: 'gestorServico', rotulo: 'Gestor do Serviço' },
    { chave: 'editor', rotulo: 'Editor do Serviço' },
  ] as const;
  protected readonly t = signal<Tema>({ id: '', nome: '', descricao: '', icone: '', gestorTema: '', gestorServico: '', editor: '' });
  protected readonly enviado = signal(false);
  protected readonly arquivo = signal('');

  ngOnInit() {
    const atual = this.store.tema(this.temaId() ?? '');
    if (atual) this.t.set({ ...atual });
  }
  protected mudar(chave: keyof Tema, valor: string) {
    this.t.update((t) => ({ ...t, [chave]: valor }));
  }
  protected enviar(files: FileList | null | undefined) {
    const f = files?.[0];
    if (!f) return;
    if (!/\.(svg|png)$/i.test(f.name) || f.size > 1024 * 1024) {
      this.store.avisar('Envie um arquivo SVG ou PNG de até 1MB.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      this.mudar('icone', leitor.result as string);
      this.arquivo.set(f.name);
    };
    leitor.readAsDataURL(f);
  }
  protected salvar(continuar: boolean) {
    this.enviado.set(true);
    const t = this.t();
    if (![t.nome, t.icone, t.gestorTema, t.gestorServico, t.editor].every((v) => v.trim())) return;
    const salvo = { ...t, id: t.id || `tema-${Date.now()}` };
    this.store.salvarTema(salvo);
    this.router.navigate(['/administracao/temas', salvo.id, ...(continuar ? ['servicos', 'novo'] : [])]);
  }
}
