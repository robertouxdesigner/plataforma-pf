import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Aviso, Modal, Trilha, data } from './shared';
import { AdmStore, Servico } from './store';

const COLUNAS: { rotulo: string; valor: (s: Servico) => string }[] = [
  { rotulo: 'Habilitado', valor: (s) => (s.ativo ? 'Ativo' : 'Inativo') },
  { rotulo: 'Nome do Serviço', valor: (s) => s.nome },
  { rotulo: 'Responsável', valor: (s) => s.responsavel },
  { rotulo: 'Data de Criação', valor: (s) => data(s.criacao) },
  { rotulo: 'Data de Atualização', valor: (s) => data(s.atualizacao) },
  { rotulo: 'Data de Publicação', valor: (s) => data(s.publicacao) },
  { rotulo: 'Status', valor: (s) => s.status },
  { rotulo: 'Versão', valor: (s) => `v${s.versao}` },
];

@Component({
  selector: 'app-tema',
  imports: [RouterLink, Trilha, Modal, Aviso],
  template: `@if (tema(); as t) {
      <main class="adm">
        <app-trilha [passos]="[{ rotulo: 'Gestão de Serviços', link: '/administracao' }, { rotulo: 'Temas', link: '/administracao/temas' }, { rotulo: t.nome }]" />
        <div class="topo">
          <h1>{{ t.nome }}</h1>
          <div>
            @if (podeExcluir()) {
              <button type="button" class="btn erro" (click)="excluindo.set(true)">Excluir Tema</button>
            }
            <a class="btn sec" routerLink="editar"><i class="fa-solid fa-pen" aria-hidden="true"></i>Editar Tema</a>
          </div>
        </div>
        <hr />
        <h2>Dados</h2>
        <h3>Descrição do tema</h3>
        <p>{{ t.descricao }}</p>
        <div class="meta">
          <div>
            <h3>Ícone do tema:</h3>
            <span class="icone-tema"><img [src]="t.icone" alt="" /></span>
          </div>
          <div>
            <h3>Responsáveis</h3>
            <p><b>Gestor do Tema:</b> {{ t.gestorTema }}; <b>Gestor do Serviço:</b> {{ t.gestorServico }}; <b>Editor do Serviço:</b> {{ t.editor }}.</p>
          </div>
        </div>
        <hr />
        @if (!todos().length) {
          <h2 class="apagado">Lista de serviços</h2>
          <div class="vazio">
            <img src="adm/caixa-vazia.svg" alt="" width="144" height="185" />
            <p>O serviço ainda não foi criado. Clique no botão abaixo.</p>
            <a class="btn" routerLink="servicos/novo"><img src="adm/mais.svg" alt="" />Novo Serviço</a>
          </div>
        } @else {
          <div class="topo">
            <h2>Lista de serviços</h2>
            <a class="btn" routerLink="servicos/novo"><img src="adm/mais.svg" alt="" />Novo Serviço</a>
          </div>
          <div class="tabela">
            <table>
              <thead>
                <tr>
                  @for (c of colunas; track c.rotulo; let i = $index) {
                    <th scope="col">
                      {{ c.rotulo }}
                      <button type="button" class="filtro" [class.ligado]="filtros()[i]" [attr.aria-label]="'Filtrar por ' + c.rotulo" [attr.aria-expanded]="aberto() === i" (click)="aberto.set(aberto() === i ? -1 : i)"><i class="fa-solid fa-filter" aria-hidden="true"></i></button>
                      @if (aberto() === i) {
                        <input type="search" [attr.aria-label]="c.rotulo" placeholder="Filtrar" [value]="filtros()[i] || ''" (input)="filtrar(i, $any($event.target).value)" />
                      }
                    </th>
                  }
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (s of pagina(); track s.id) {
                  <tr>
                    <td><span class="tag" [class.on]="s.ativo">{{ s.ativo ? 'Ativo' : 'Inativo' }}</span></td>
                    @for (c of colunas.slice(1, 6); track c.rotulo) { <td>{{ c.valor(s) }}</td> }
                    <td><span class="status" [attr.data-status]="s.status">{{ s.status }}</span></td>
                    <td>v{{ s.versao }}</td>
                    <td><div class="acoes-tabela">
                      <a class="olho" [routerLink]="['servicos', s.id]" [attr.aria-label]="'Ver ' + s.nome" [title]="'Ver ' + s.nome"><i class="fa-regular fa-eye" aria-hidden="true"></i></a>
                      <a class="olho" [routerLink]="['servicos', s.id, 'editar']" [attr.aria-label]="'Editar ' + s.nome" [title]="'Editar ' + s.nome"><i class="fa-solid fa-pen" aria-hidden="true"></i></a>
                      <button type="button" class="olho perigo" [disabled]="s.usado" [attr.aria-label]="'Excluir ' + s.nome" [title]="s.usado ? 'Serviço em uso não pode ser excluído' : 'Excluir ' + s.nome" (click)="servicoExcluir.set(s)"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>
                    </div></td>
                  </tr>
                } @empty {
                  <tr><td colspan="9">Nenhum serviço encontrado com esse filtro.</td></tr>
                }
              </tbody>
            </table>
          </div>
          <div class="paginacao">
            <span>{{ faixa() }}</span>
            <button type="button" aria-label="Página anterior" [disabled]="atual() === 0" (click)="num.set(atual() - 1)"><i class="fa-solid fa-caret-left" aria-hidden="true"></i></button>
            @for (p of paginas(); track p) {
              <button type="button" [attr.aria-current]="p === atual() ? 'page' : null" (click)="num.set(p)">{{ p + 1 }}</button>
            }
            <button type="button" aria-label="Próxima página" [disabled]="atual() >= paginas().length - 1" (click)="num.set(atual() + 1)"><i class="fa-solid fa-caret-right" aria-hidden="true"></i></button>
            <select aria-label="Itens por página" (change)="tamanho.set(+$any($event.target).value); num.set(0)">
              <option value="5">05</option><option value="10">10</option><option value="20">20</option>
            </select>
          </div>
        }
      </main>
      <app-aviso />
      @if (servicoExcluir(); as sv) {
        <app-modal titulo="Excluir Serviço" (fechar)="servicoExcluir.set(null)">
          <p>Você deseja excluir o serviço <b>{{ sv.nome }}</b>? Os seus dados serão excluídos permanentemente.</p>
          <footer>
            <button type="button" class="btn sec" (click)="servicoExcluir.set(null)">Cancelar</button>
            <button type="button" class="btn erro" (click)="excluirServico(sv)">Excluir</button>
          </footer>
        </app-modal>
      }
      @if (excluindo()) {
        <app-modal titulo="Excluir tema" (fechar)="excluindo.set(false)">
          <p>Você deseja excluir este item? Os seus dados serão excluídos permanentemente.</p>
          <footer>
            <button type="button" class="btn sec" (click)="excluindo.set(false)">Cancelar</button>
            <button type="button" class="btn erro" (click)="excluir()">Excluir</button>
          </footer>
        </app-modal>
      }
    } @else {
      <main class="adm"><p>Tema não encontrado. <a routerLink="/administracao/temas">Voltar para Temas</a></p></main>
    }`,
})
export class TemaDetalhe {
  readonly temaId = input.required<string>();
  private readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  protected readonly colunas = COLUNAS;
  protected readonly excluindo = signal(false);
  protected readonly servicoExcluir = signal<Servico | null>(null);
  protected readonly aberto = signal(-1);
  protected excluirServico(s: Servico) {
    this.store.excluirServico(s.id);
    this.servicoExcluir.set(null);
    this.store.avisar('Serviço excluído.');
  }
  protected readonly filtros = signal<Record<number, string>>({});
  protected readonly tamanho = signal(5);
  protected readonly num = signal(0);
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly todos = computed(() => this.store.doTema(this.temaId()));
  /** Só é possível excluir enquanto nenhum serviço do tema tiver sido utilizado. */
  protected readonly podeExcluir = computed(() => !this.todos().some((s) => s.usado));
  private readonly filtrados = computed(() =>
    this.todos().filter((s) => Object.entries(this.filtros()).every(([i, v]) => COLUNAS[+i].valor(s).toLowerCase().includes(v.toLowerCase()))),
  );
  protected readonly paginas = computed(() => Array.from({ length: Math.max(1, Math.ceil(this.filtrados().length / this.tamanho())) }, (_, i) => i));
  protected readonly atual = computed(() => Math.min(this.num(), this.paginas().length - 1));
  protected readonly pagina = computed(() => this.filtrados().slice(this.atual() * this.tamanho(), (this.atual() + 1) * this.tamanho()));
  protected readonly faixa = computed(() => {
    const total = this.filtrados().length;
    const ini = total ? this.atual() * this.tamanho() + 1 : 0;
    return `${ini} - ${Math.min((this.atual() + 1) * this.tamanho(), total)} de ${total}`;
  });

  protected filtrar(i: number, v: string) {
    this.filtros.update((f) => ({ ...f, [i]: v }));
    this.num.set(0);
  }
  protected excluir() {
    this.store.excluirTema(this.temaId());
    this.router.navigate(['/administracao/temas']);
  }
}
