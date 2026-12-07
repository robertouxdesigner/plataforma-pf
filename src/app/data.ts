// Dados 100% fictícios (semente fixa) e agregações do painel.
export const nf = (n: number) => Math.round(n).toLocaleString('pt-BR');
export const pct = (a: number, b: number) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '0%');
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

let seed = 20261204;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export const MESES = ['jun/26', 'jul/26', 'ago/26', 'set/26', 'out/26', 'nov/26', 'dez/26'];
export const MES_ATUAL = MESES.length - 1; // dez/26, parcial até 02/12/2026
const CRESC = [0.62, 0.7, 0.78, 0.86, 0.94, 1, 1.01];
const PARCIAL = 2 / 22;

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

const UF_PESO: Record<string, number> = { SP: 14, MG: 10, RS: 10, RJ: 8, PR: 8, BA: 6, CE: 6, PE: 5, GO: 4, PA: 4, PB: 3, SC: 3, MA: 2.6, ES: 2.4, PI: 2, AL: 2, DF: 1.8, MT: 1.6, MS: 1.5, AM: 1.3, RN: 1.3, SE: 1, RO: 0.9, TO: 0.8, AC: 0.6, AP: 0.5, RR: 0.5 };
export const UFS = Object.keys(UF_PESO).sort();
const EXTRA: Record<string, string[]> = { SP: ['DPF/CAS/SP', 'DPF/SOD/SP'], MG: ['DPF/UDI/MG'], RS: ['DPF/CXS/RS'], PR: ['DPF/LDA/PR'], RJ: ['DPF/NIG/RJ'], PE: ['DPF/CRU/PE'], BA: ['DPF/VDC/BA'] };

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
const MID = [4, 15, 32, 51, 75]; // idade representativa de cada faixa

export interface Linha {
  m: number;
  ui: number;
  s: number;
  st: Record<'NOVO' | 'EMAN' | 'PEND' | 'AGDE' | 'DEVO' | 'REC1' | 'REC2' | 'REC3', number>;
  fx: number[];
  fl: Record<'ent' | 'def' | 'ind' | 'canc' | 'arq', number>;
}

export const LINHAS: Linha[] = [];
MESES.forEach((_, m) =>
  UNIDADES.forEach((u, ui) =>
    SERVICOS_PESO.forEach(([, ps], s) => {
      const base = 20000 * CRESC[m] * (u.p / TOT_P) * ps * (0.85 + rnd() * 0.3);
      const v = (f: number) => Math.round(base * f * (0.85 + rnd() * 0.3));
      const st = { NOVO: v(0.208), EMAN: v(0.33), PEND: v(0.05), AGDE: v(0.083), DEVO: v(0.314), REC1: v(0.005), REC2: v(0.006), REC3: v(0.004) };
      const and = st.NOVO + st.EMAN + st.PEND + st.AGDE;
      const l = u.lento * 0.14;
      const fx = [0.49 - l, 0.3 - l / 3, 0.13 + l / 2, 0.055 + l / 2, 0.025 + l / 3].map((f) => Math.round(and * f));
      fx[0] += and - sum(fx);
      const k = m == MES_ATUAL ? PARCIAL : 1;
      const fl = (f: number) => Math.round(base * f * k * (0.85 + rnd() * 0.3));
      LINHAS.push({ m, ui, s, st, fx, fl: { ent: fl(0.9), def: fl(0.52), ind: fl(0.13), canc: fl(0.17), arq: fl(0.07) } });
    }),
  ),
);

const NOMES = ['Carla', 'Leandro', 'Tânia', 'Olga', 'Natália', 'Waldemir', 'Renato', 'Bianca', 'Cícero', 'Débora', 'Elias', 'Fabiana', 'Gilberto', 'Heloísa', 'Ivan', 'Jussara'];
const SOBRE = ['Holanda', 'Nogueira', 'Viana', 'Uchoa', 'Ibiapina', 'Brandão', 'Xavier', 'Zanetti', 'Queiroz', 'Sousa', 'Peixoto', 'Amaral'];
const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];

export const ANALISTAS = UNIDADES.flatMap((u, ui) => {
  const n = Math.max(2, Math.round(u.p * 1.4));
  const w = [...Array(n)].map(() => 0.6 + rnd());
  const t = sum(w);
  return w.map((x) => ({ n: `${pick(NOMES)} ${pick(SOBRE)} ${pick(SOBRE)}`, ui, w: x / t, age: 0.85 + rnd() * 0.3, ciclo: 4 + Math.round(rnd() * 12) }));
});

export function agg(ls: Linha[]) {
  const r = { novo: 0, anal: 0, devo: 0, rec: 0, def: 0, ind: 0, canc: 0, arq: 0, ent: 0, fx: [0, 0, 0, 0, 0], and: 0, tram: 0, dec: 0, enc: 0, idade: 0, acima: 0 };
  for (const { st, fl, fx } of ls) {
    r.novo += st.NOVO;
    r.anal += st.EMAN + st.PEND + st.AGDE;
    r.devo += st.DEVO;
    r.rec += st.REC1 + st.REC2 + st.REC3;
    r.def += fl.def;
    r.ind += fl.ind;
    r.canc += fl.canc;
    r.arq += fl.arq;
    r.ent += fl.ent;
    fx.forEach((v, i) => (r.fx[i] += v));
  }
  r.and = r.novo + r.anal;
  r.tram = r.and + r.devo + r.rec;
  r.dec = r.def + r.ind;
  r.enc = r.canc + r.arq;
  r.idade = r.and ? sum(r.fx.map((v, i) => v * MID[i])) / r.and : 0;
  r.acima = r.fx[2] + r.fx[3] + r.fx[4];
  return r;
}

export function grupo<K>(ls: Linha[], key: (l: Linha) => K) {
  const m = new Map<K, Linha[]>();
  for (const l of ls) {
    const k = key(l);
    if (m.has(k)) m.get(k)!.push(l);
    else m.set(k, [l]);
  }
  return [...m].map(([k, v]) => ({ k, ...agg(v) }));
}
