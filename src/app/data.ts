// Dados 100% fictícios (semente fixa) e agregações do painel.
export const nf = (n: number) => Math.round(n).toLocaleString('pt-BR');
export const pct = (a: number, b: number) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '–');
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

let seed = 20261204;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export const MESES = ['jun/26', 'jul/26', 'ago/26', 'set/26', 'out/26', 'nov/26', 'dez/26'];
export const MES_ATUAL = MESES.length - 1; // dez/26, parcial até 17/12/2026
/** dias corridos de cada mês (dez/26 é parcial, até 17/12) */
export const DIAS_MES = [30, 31, 31, 30, 31, 30, 17];
const CRESC = [0.62, 0.7, 0.78, 0.86, 0.94, 1, 1.01];
const PARCIAL = 17 / 31;

const SERVICOS_PESO: [string, number][] = [
  ['Aquisição de Arma de Fogo', 0.255],
  ['Registro de Arma de Fogo', 0.225],
  ['Renovação de Registro de Arma de Fogo', 0.155],
  ['Guia de Tráfego de Arma de Fogo', 0.11],
  ['Porte de Arma de Fogo', 0.085],
  ['Transferência de Registro de Arma de Fogo', 0.072],
  ['Segunda Via de Documento', 0.05],
  ['Registro de Ocorrência de Arma de Fogo', 0.028],
  ['Solicitação de Acesso Externo', 0.02],
];
export const SERVICOS = SERVICOS_PESO.map(([n]) => n);
/** tema → índices dos serviços */
export const TEMAS: { n: string; s: number[] }[] = [
  { n: 'Armas', s: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
  { n: 'Adoção Internacional', s: [] },
  { n: 'Segurança Aeroportuária', s: [] },
  { n: 'Segurança Portuária', s: [] },
  { n: 'Passaporte', s: [] },
  { n: 'Produtos Químicos', s: [] },
  { n: 'Segurança Privada', s: [] },
  { n: 'Migração', s: [] },
];

const UF_PESO: Record<string, number> = { SP: 14, MG: 10, RS: 10, RJ: 8, PR: 8, BA: 6, CE: 6, PE: 5, GO: 4, PA: 4, PB: 3, SC: 3, MA: 2.6, ES: 2.4, PI: 2, AL: 2, DF: 1.8, MT: 1.6, MS: 1.5, AM: 1.3, RN: 1.3, SE: 1, RO: 0.9, TO: 0.8, AC: 0.6, AP: 0.5, RR: 0.5 };
export const UFS = Object.keys(UF_PESO).sort();
const EXTRA: Record<string, string[]> = { AC: ['DPF/CZS/AC', 'DPF/EPA/AC'], SP: ['DPF/CAS/SP', 'DPF/SOD/SP'], MG: ['DPF/UDI/MG'], RS: ['DPF/CXS/RS'], PR: ['DPF/LDA/PR'], RJ: ['DPF/NIG/RJ'], PE: ['DPF/CRU/PE'], BA: ['DPF/VDC/BA'] };

export const UNIDADES = Object.entries(UF_PESO)
  .flatMap(([uf, p]) => {
    const ex = EXTRA[uf] || [];
    return [
      { n: 'SR/PF/' + uf, uf, p: p * (ex.length ? 0.7 : 1) },
      ...ex.map((n) => ({ n, uf, p: (p * 0.3) / ex.length })),
    ];
  })
  .map((u) => ({ ...u, lento: rnd() }));

const TOT_P = sum(UNIDADES.map((u) => u.p));
/** faixas de tempo na PF (dias): 0–7, 8–14, 15–21, 22–42, 43–60, 61+ */
export const FAIXAS_INI = [0, 8, 15, 22, 43, 61];
export const FAIXAS_FIM = [8, 15, 22, 43, 61, 91];
const MID = [4, 11, 18, 32, 51, 70]; // tempo representativo de cada faixa

export interface Linha {
  m: number;
  ui: number;
  s: number;
  st: Record<'NOVO' | 'EMAN' | 'PEND' | 'AGDE' | 'DEVO' | 'REC1' | 'REC2' | 'REC3', number>;
  fx: number[];
  fl: Record<'ent' | 'def' | 'ind' | 'canc' | 'irec' | 'irecp', number>;
}

export const LINHAS: Linha[] = [];
// Fator fixo por (unidade, serviço): mantém a série mensal coerente em vez de sortear a cada mês.
const FATOR = UNIDADES.map(() => SERVICOS_PESO.map(() => 0.85 + rnd() * 0.3));
// Estoque de Em andamento do mês anterior, por (unidade, serviço)
const anterior = new Map<string, number>();
/**
 * Fluxos coerentes com o estoque (balanço do período):
 *   estoque final = estoque inicial + entradas − decididas − canceladas
 * Entradas ≈ 1,05 × estoque/mês (residência ≈ 24 dias → tempo médio de quem espera ≈ 12 dias).
 */
const ENT_POR_ESTOQUE = 1.05, PCT_CANC = 0.065, PCT_IND = 0.18, PCT_REC = 0.2, PCT_REC_PEND = 0.4;
MESES.forEach((_, m) =>
  UNIDADES.forEach((u, ui) =>
    SERVICOS_PESO.forEach(([, ps], s) => {
      const base = 20000 * CRESC[m] * (u.p / TOT_P) * ps * FATOR[ui][s] * (0.97 + rnd() * 0.06);
      const v = (f: number) => Math.round(base * f * (0.95 + rnd() * 0.1));
      const st = { NOVO: v(0.208), EMAN: v(0.33), PEND: v(0.05), AGDE: v(0.083), DEVO: v(0.14), REC1: v(0.005), REC2: v(0.006), REC3: v(0.004) };
      const and = st.NOVO + st.EMAN + st.PEND + st.AGDE;
      const l = u.lento * 0.14;
      const fx = [0.5 - l / 2, 0.25 - l / 4, 0.12 - l / 6, 0.09 + l / 2, 0.03 + l / 4, 0.01 + l / 3].map((f) => Math.round(and * f));
      fx[0] += and - sum(fx);
      // fluxos do período
      const chave = ui + ':' + s;
      const estoque = and + st.DEVO;
      const ini = anterior.get(chave) ?? Math.round(estoque * 0.93);
      anterior.set(chave, estoque);
      const k = m == MES_ATUAL ? PARCIAL : 1;
      const ent = Math.round(estoque * ENT_POR_ESTOQUE * k * (0.97 + rnd() * 0.06));
      const canc = Math.round(ent * PCT_CANC * (0.85 + rnd() * 0.3));
      const dec = Math.max(0, ent - canc - (estoque - ini));
      const ind = Math.round(dec * PCT_IND * (0.85 + rnd() * 0.3));
      const irec = Math.round(ind * PCT_REC);
      LINHAS.push({ m, ui, s, st, fx, fl: { ent, def: dec - ind, ind, canc, irec, irecp: Math.round(irec * PCT_REC_PEND) } });
    }),
  ),
);

/** nº de solicitações da base com tempo acima de `media` dias (distribuição uniforme dentro da faixa) */
export function acimaDe(fx: number[], media: number) {
  return sum(fx.map((v, i) => v * Math.min(1, Math.max(0, (FAIXAS_FIM[i] - media) / (FAIXAS_FIM[i] - FAIXAS_INI[i])))));
}

/**
 * Estoque (status na data de referência) vem de `ls`; fluxo (entradas, decisões…) vem de `fluxo`, multiplicado por `k`.
 * Em andamento = Aguardando análise + Em análise + Devolvido (HU 203, CA 3.1).
 */
export function agg(ls: Linha[], fluxo: Linha[] = ls, k = 1) {
  const r = { novo: 0, anal: 0, devo: 0, rec: 0, def: 0, ind: 0, canc: 0, ent: 0, irec: 0, irecp: 0, rdec: 0, mant: 0, rev: 0, fx: [0, 0, 0, 0, 0, 0], ba: 0, and: 0, dec: 0, concl: 0, idade: 0 };
  for (const { st, fx } of ls) {
    r.novo += st.NOVO;
    r.anal += st.EMAN + st.PEND + st.AGDE;
    r.devo += st.DEVO;
    r.rec += st.REC1 + st.REC2 + st.REC3;
    fx.forEach((v, i) => (r.fx[i] += v));
  }
  for (const { fl } of fluxo) {
    r.def += fl.def * k;
    r.ind += fl.ind * k;
    r.canc += fl.canc * k;
    r.ent += fl.ent * k;
    r.irec += fl.irec * k;
    r.irecp += fl.irecp * k;
  }
  r.ba = r.novo + r.anal; // base do tempo médio: Aguardando análise + Em análise
  r.and = r.ba + r.devo;
  r.dec = r.def + r.ind;
  // Concluídas (proposta, HU CA 4.5): decididas, exceto indeferidas com recurso pendente
  r.concl = r.dec - r.irecp;
  // recursos já decididos (os demais seguem em tramitação): 75% mantêm o indeferimento, 25% revisam (dado simulado)
  r.rdec = r.irec - r.irecp;
  r.mant = r.rdec * 0.75;
  r.rev = r.rdec - r.mant;
  r.idade = r.ba ? sum(r.fx.map((v, i) => v * MID[i])) / r.ba : 0;
  return r;
}

export function grupo<K>(ls: Linha[], key: (l: Linha) => K, fluxo: Linha[] = ls, k = 1) {
  const est = new Map<K, Linha[]>(), flu = new Map<K, Linha[]>();
  const add = (m: Map<K, Linha[]>, l: Linha) => {
    const c = key(l);
    if (m.has(c)) m.get(c)!.push(l);
    else m.set(c, [l]);
  };
  ls.forEach((l) => add(est, l));
  fluxo.forEach((l) => add(flu, l));
  return [...new Set([...est.keys(), ...flu.keys()])].map((c) => ({ k: c, ...agg(est.get(c) ?? [], flu.get(c) ?? [], k) }));
}
