import { Component, computed, inject } from '@angular/core';
import { LINHAS, UFS, UNIDADES, agg, grupo, nf, pct } from './data';
import { BANDAS_CLASSE, estatistica, faixaDe } from './normal';
import { Store } from './store';

// posição [linha, coluna] de cada UF no mapa em blocos
const GRID: Record<string, [number, number]> = { RR: [0, 3], AP: [0, 4], AM: [1, 2], PA: [1, 3], MA: [1, 4], CE: [1, 5], RN: [1, 6], AC: [2, 1], RO: [2, 2], MT: [2, 3], TO: [2, 4], PI: [2, 5], PB: [2, 6], MS: [3, 2], GO: [3, 3], DF: [3, 4], BA: [3, 5], PE: [3, 6], AL: [3, 7], SP: [4, 3], MG: [4, 4], ES: [4, 5], SE: [4, 6], PR: [5, 3], RJ: [5, 4], SC: [6, 3], RS: [7, 3] };
const CELULAS = Array.from({ length: 64 }, (_, i) => UFS.find((u) => GRID[u][0] === Math.floor(i / 8) && GRID[u][1] === i % 8) ?? '');

@Component({
  selector: 'app-uf-map',
  template: `@let d = dados();
    <section class="mapa" aria-labelledby="mapa-t">
      <h3 id="mapa-t">Processos por UF</h3>
      <div class="uf">
        <div class="tiles" role="group" aria-label="Mapa de UFs">
          @for (u of celulas; track $index) {
            @if (u) {
              <button type="button" class="tile" [class]="d.classe[u]" [attr.aria-pressed]="store.ufsSel().includes(u)" [attr.aria-label]="u + ': ' + d.total[u] + ' solicitações'" [title]="u + ': ' + d.total[u]" (click)="filtrar(u)">
                {{ u }}<small>{{ d.total[u] }}</small>
              </button>
            } @else {
              <span class="tile empty"></span>
            }
          }
        </div>
        <div>
          <div class="ufstats" aria-live="polite">
            <div><small>Total de processos</small><strong>{{ d.soma }}</strong></div>
            <div><small>Média por UF</small><strong>{{ d.media }}</strong></div>
            @if (store.ufsSel().length === 1; as uni) {
              @let uf = store.ufsSel()[0];
              <div class="parcial"><small>Total · {{ uf }}</small><strong>{{ d.total[uf] }}</strong><span>{{ d.parte[uf] }} do total</span></div>
            }
          </div>
          <p class="mapa-sub tot"><b>Totais por UF</b> · {{ d.acima }} UFs acima da média</p>
          <div class="uflist">
            @for (u of d.ordem; track u) {
              <button type="button" class="ufrow" [attr.aria-pressed]="store.ufsSel().includes(u)" (click)="filtrar(u)">
                <i class="dot" [class]="d.classe[u]"></i>{{ u }}<b>{{ d.total[u] }}</b>
              </button>
            }
          </div>
        </div>
      </div>
      <div class="ufleg">
        <span><i class="dot b0"></i>Abaixo de μ − σ</span><span><i class="dot b1"></i>μ − σ a μ</span><span><i class="dot b2"></i>μ a μ + σ</span><span><i class="dot b3"></i>Acima de μ + σ</span>
      </div>
    </section>`,
})
export class UfMap {
  protected readonly store = inject(Store);
  protected readonly celulas = CELULAS;

  // respeita todos os filtros, menos a UF (que o próprio mapa seleciona)
  protected readonly dados = computed(() => {
    const f = this.store.filtro();
    const linhas = LINHAS.filter((l) => l.m == this.store.mes() && this.store.servicosDoTema().includes(l.s) && (f.ui === '' || f.ui.split(',').includes(String(l.ui))) && (f.s === '' || f.s.split(',').includes(String(l.s))));
    const valor: Record<string, number> = Object.fromEntries(UFS.map((u) => [u, 0]));
    for (const g of grupo(linhas, (l) => UNIDADES[l.ui].uf)) valor[g.k] = g.and;
    const soma = agg(linhas).and;
    const media = soma / UFS.length;
    const est = estatistica(UFS.map((u) => ({ nome: u, valor: valor[u] })));
    return {
      soma: nf(soma),
      media: media.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      acima: UFS.filter((u) => valor[u] > media).length,
      ordem: [...UFS].sort((a, b) => valor[b] - valor[a]),
      total: Object.fromEntries(UFS.map((u) => [u, nf(valor[u])])),
      parte: Object.fromEntries(UFS.map((u) => [u, pct(valor[u], soma)])),
      classe: Object.fromEntries(UFS.map((u) => [u, BANDAS_CLASSE[faixaDe(valor[u], est.mu, est.sd)]])),
    };
  });

  protected filtrar(u: string) {
    this.store.alternarUf(u);
  }
}
