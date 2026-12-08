import { agg, nf } from './data';

export type Indicador = 'tram' | 'novo' | 'anal' | 'devo' | 'idade' | 'acima' | 'ent' | 'dec' | 'enc';

export interface Metrica {
  rotulo: string;
  valor: (a: ReturnType<typeof agg>) => number;
  formato: (v: number) => string;
  /** coluna destacada em "Serviço × status" */
  colServico?: number;
  /** coluna que passa a ordenar o ranking (padrão: Em andamento) */
  colRank?: number;
}

const dias = (v: number) => Math.round(v) + 'd';
const percentual = (v: number) => v.toFixed(1).replace('.', ',') + '%';

export const INDICADORES: Record<Indicador, Metrica> = {
  tram: { rotulo: 'Em tramitação', valor: (a) => a.tram, formato: nf, colServico: 7 },
  novo: { rotulo: 'Novo (aguardando análise)', valor: (a) => a.novo, formato: nf, colServico: 1, colRank: 1 },
  anal: { rotulo: 'Em análise, não decididas', valor: (a) => a.anal, formato: nf, colServico: 2, colRank: 2 },
  devo: { rotulo: 'Devolução ao solicitante', valor: (a) => a.devo, formato: nf, colServico: 3 },
  idade: { rotulo: 'Idade média (dias)', valor: (a) => a.idade, formato: dias, colRank: 5 },
  acima: { rotulo: 'Acima da meta (21 dias)', valor: (a) => (a.and ? (a.acima / a.and) * 100 : 0), formato: percentual, colRank: 6 },
  ent: { rotulo: 'Entradas', valor: (a) => a.ent, formato: nf },
  dec: { rotulo: 'Decididas', valor: (a) => a.dec, formato: nf, colServico: 5, colRank: 4 },
  enc: { rotulo: 'Canceladas / arquivadas', valor: (a) => a.enc, formato: nf, colServico: 6 },
};
