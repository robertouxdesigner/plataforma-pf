import { agg, nf } from './data';

/** Em andamento, Tempo médio e Tempo frente à média nacional não filtram por status (HU 203, CA 5.6). */
export type Indicador = 'novo' | 'anal' | 'devo' | 'ent' | 'dec' | 'def' | 'ind' | 'irec' | 'canc' | 'concl';

export interface Metrica {
  rotulo: string;
  valor: (a: ReturnType<typeof agg>) => number;
  formato: (v: number) => string;
  /** coluna destacada em "Serviço × status" */
  colServico?: number;
  /** coluna que passa a ordenar o ranking (padrão: Em andamento) */
  colRank?: number;
}

export const INDICADORES: Record<Indicador, Metrica> = {
  novo: { rotulo: 'Aguardando análise', valor: (a) => a.novo, formato: nf, colServico: 1, colRank: 1 },
  anal: { rotulo: 'Em análise', valor: (a) => a.anal, formato: nf, colServico: 2, colRank: 2 },
  devo: { rotulo: 'Devolvido ao solicitante', valor: (a) => a.devo, formato: nf, colServico: 3, colRank: 3 },
  ent: { rotulo: 'Entradas', valor: (a) => a.ent, formato: nf, colRank: 8 },
  dec: { rotulo: 'Decididas', valor: (a) => a.dec, formato: nf, colServico: 6, colRank: 5 },
  def: { rotulo: 'Deferidas', valor: (a) => a.def, formato: nf, colRank: 8 },
  ind: { rotulo: 'Indeferidas', valor: (a) => a.ind, formato: nf, colRank: 8 },
  irec: { rotulo: 'Indeferidas com recurso', valor: (a) => a.irec, formato: nf, colRank: 8 },
  canc: { rotulo: 'Canceladas', valor: (a) => a.canc, formato: nf, colServico: 7, colRank: 8 },
  concl: { rotulo: 'Concluídas', valor: (a) => a.concl, formato: nf, colRank: 8 },
};
