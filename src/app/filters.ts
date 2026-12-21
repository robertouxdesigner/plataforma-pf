import { Component, computed, inject } from '@angular/core';
import { MESES, MES_ATUAL, SERVICOS, TEMAS, UFS, UNIDADES, nf } from './data';
import { Campo, Store } from './store';

@Component({
  selector: 'section[appFilters]',
  host: { class: 'filters', id: 'filters', 'aria-label': 'Refinar resultados de filtro' },
  template: `<div class="filters-h">
      <div>
        <h2>Refinar resultados de filtro</h2>
        <small>Os filtros são aplicados automaticamente e atualizam todos os indicadores. O mês só vale no período Mês.</small>
      </div>
      <button class="link" type="button" (click)="store.filtroAberto.set(false)">Recolher filtro</button>
    </div>
    <div class="fgrid">
      @for (c of campos(); track c.k) {
        <div class="field">
          <label [for]="c.id">{{ c.label }}</label>
          <select [id]="c.id" [class.on]="ligado(c.k)" [disabled]="c.desligado" (change)="alterar(c.k, $event)">
            @for (o of c.opcoes; track o.v) {<option [value]="o.v" [selected]="o.v === store.filtro()[c.k]">{{ o.t }}</option>}
          </select>
        </div>
      }
    </div>
    <div class="fsum">
      <div class="chips">
        @for (a of store.ativos(); track a.k) {
          <button class="chip" type="button" [attr.aria-label]="'Remover filtro ' + a.nome + ': ' + a.texto" (click)="store.limpar(a.k)">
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
    const uf = this.store.filtro().uf;
    const todos = (t: string) => ({ v: '', t });
    return [
      { k: 'm' as Campo, id: 'fComp', label: 'Mês', desligado: this.store.periodo() != 'mes', opcoes: MESES.map((m, i) => ({ v: String(i), t: i == MES_ATUAL ? m + ' (parcial, até 02/12)' : m })) },
      { k: 't' as Campo, id: 'fTema', label: 'Tema', opcoes: [todos('Todos os temas'), ...TEMAS.map((t, i) => ({ v: String(i), t: t.n }))] },
      { k: 'uf' as Campo, id: 'fUf', label: 'UF', opcoes: [todos('Todas as UFs'), ...UFS.map((u) => ({ v: u, t: u }))] },
      { k: 'ui' as Campo, id: 'fUni', label: 'Unidade de distribuição', opcoes: [todos('Todas as unidades'), ...UNIDADES.map((u, i) => ({ v: String(i), t: u.n, uf: u.uf })).filter((o) => !uf || o.uf == uf)] },
      { k: 's' as Campo, id: 'fSrv', label: 'Serviço', opcoes: [todos('Todos os serviços'), ...SERVICOS.map((t, i) => ({ v: String(i), t })).filter((o) => this.store.servicosDoTema().includes(+o.v))] },
    ];
  });

  protected ligado(k: Campo) {
    return this.store.ativos().some((a) => a.k === k);
  }
  protected alterar(k: Campo, e: Event) {
    this.store.alterar(k, (e.target as HTMLSelectElement).value);
  }
}
