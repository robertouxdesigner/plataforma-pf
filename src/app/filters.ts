import { Component, computed, inject } from '@angular/core';
import { SERVICOS, TEMAS, UFS, UNIDADES, nf } from './data';
import { Campo, DATA_MAX, DATA_MIN, Store } from './store';

@Component({
  selector: 'section[appFilters]',
  host: { class: 'filters', id: 'filters', 'aria-label': 'Refinar resultados de filtro', '(document:click)': 'fechar($event)' },
  template: `<div class="filters-h">
      <div>
        <h2>Refinar resultados de filtro</h2>
        <small>Os filtros são aplicados automaticamente e atualizam todos os indicadores. O período define a data de referência (data final).</small>
      </div>
      <button class="link" type="button" (click)="store.filtroAberto.set(false)">Recolher filtro</button>
    </div>
    <div class="fgrid">
      <div class="field fperiodo" role="group" aria-labelledby="fPerLbl">
        <span id="fPerLbl" class="lbl">Período</span>
        <div class="fdatas">
          <input id="fIni" type="date" aria-label="Data inicial" [class.on]="periodoAtivo()" [min]="min" [max]="store.filtro().fim" [value]="store.filtro().ini" (change)="data('ini', $event)" />
          <span aria-hidden="true">até</span>
          <input id="fFim" type="date" aria-label="Data final" [class.on]="periodoAtivo()" [min]="store.filtro().ini" [max]="max" [value]="store.filtro().fim" (change)="data('fim', $event)" />
        </div>
      </div>
      @for (c of campos(); track c.k) {
        <div class="field">
          @if (c.multi) {
            <span class="lbl" [id]="c.id + 'L'">{{ c.label }}</span>
            <details class="ms" [class.on]="ligado(c.k)">
              <summary [attr.aria-labelledby]="c.id + 'L'">{{ resumo(c) }}</summary>
              <div class="ms-l" role="group" [attr.aria-labelledby]="c.id + 'L'">
                @for (o of c.opcoes; track o.v) {
                  <label><input type="checkbox" [checked]="marcado(c.k, o.v)" (change)="alternar(c.k, o.v)" />{{ o.t }}</label>
                }
              </div>
            </details>
          } @else {
          <label [for]="c.id">{{ c.label }}</label>
          <select [id]="c.id" [class.on]="ligado(c.k)" (change)="alterar(c.k, $event)">
            @for (o of c.opcoes; track o.v) {<option [value]="o.v" [selected]="o.v === store.filtro()[c.k]">{{ o.t }}</option>}
          </select>
          }
        </div>
      }
    </div>
    <div class="fsum">
      <div class="chips">
        @for (a of store.ativos(); track a.k) {
          <button class="chip" type="button" [attr.aria-label]="'Remover filtro ' + a.nome + ': ' + a.texto" (click)="store.limpar(a.k, a.v)">
            {{ a.nome }}: {{ a.texto }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        } @empty {
          Nenhum filtro aplicado.
        }
        @if (store.ativos().length) {<button class="link" type="button" (click)="store.limpar()">Limpar filtros</button>}
      </div>
      <span><b>{{ tramitacao() }}</b> solicitações em andamento · {{ store.competencia() }}</span>
    </div>`,
})
export class Filters {
  protected readonly store = inject(Store);
  protected readonly tramitacao = computed(() => nf(this.store.total().and));

  protected readonly campos = computed(() => {
    const uf = this.store.ufsSel();
    const todos = (t: string) => ({ v: '', t });
    return [
      { k: 't' as Campo, id: 'fTema', label: 'Tema', opcoes: [todos('Todos os temas'), ...TEMAS.map((t, i) => ({ v: String(i), t: t.n }))] },
      { k: 'uf' as Campo, id: 'fUf', label: 'UF', multi: true, todos: 'Todas as UFs', opcoes: UFS.map((u) => ({ v: u, t: u })) },
      { k: 'ui' as Campo, id: 'fUni', label: 'Unidade de atendimento', opcoes: [todos('Todas as unidades'), ...UNIDADES.map((u, i) => ({ v: String(i), t: u.n, uf: u.uf })).filter((o) => !uf.length || uf.includes(o.uf))] },
      { k: 's' as Campo, id: 'fSrv', label: 'Serviço', multi: true, todos: 'Todos os serviços', opcoes: [...SERVICOS.map((t, i) => ({ v: String(i), t })).filter((o) => this.store.servicosDoTema().includes(+o.v))] },
    ];
  });

  protected readonly min = DATA_MIN;
  protected readonly max = DATA_MAX;
  protected readonly periodoAtivo = computed(() => this.store.ativos().some((a) => a.k === 'ini'));
  protected data(k: 'ini' | 'fim', e: Event) {
    const el = e.target as HTMLInputElement;
    this.store.alterar(k, el.value);
    el.value = this.store.filtro()[k]; // reflete a correção de limites
  }
  protected marcado(k: Campo, v: string) {
    return k == 'uf' ? this.store.ufsSel().includes(v) : this.store.servicosSel().includes(+v);
  }
  protected alternar(k: Campo, v: string) {
    if (k == 'uf') this.store.alternarUf(v);
    else this.store.alternarServico(+v);
  }
  protected resumo(c: { k: Campo; todos?: string; opcoes: { v: string; t: string }[] }) {
    const sel = c.opcoes.filter((o) => this.marcado(c.k, o.v)).map((o) => o.t);
    return sel.length == 0 ? c.todos! : sel.length <= 2 ? sel.join(', ') : sel.length + ' selecionados';
  }
  /** fecha as listas de seleção múltipla ao clicar fora */
  protected fechar(e: Event) {
    document.querySelectorAll<HTMLDetailsElement>('details.ms[open]').forEach((d) => {
      if (!d.contains(e.target as Node)) d.open = false;
    });
  }
  protected ligado(k: Campo) {
    return this.store.ativos().some((a) => a.k === k);
  }
  protected alterar(k: Campo, e: Event) {
    this.store.alterar(k, (e.target as HTMLSelectElement).value);
  }
}
