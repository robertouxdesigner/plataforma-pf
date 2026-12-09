import { Campo, ModeloData, TipoCampo } from './store';

export const PALETA: { tipo: TipoCampo; rotulo: string; titulo: string; icone: string }[] = [
  { tipo: 'multipla', rotulo: 'Múltipla Escolha', titulo: 'Múltipla escolha', icone: 'adm/pal-multipla.svg' },
  { tipo: 'unica', rotulo: 'Escolha Única', titulo: 'Escolha única', icone: 'adm/pal-unica.svg' },
  { tipo: 'select', rotulo: 'Select', titulo: 'Select', icone: 'adm/bib-seta.svg' },
  { tipo: 'toggle', rotulo: 'Switch', titulo: 'Toggle', icone: 'adm/pal-switch.svg' },
  { tipo: 'texto', rotulo: 'Texto', titulo: 'Texto', icone: 'adm/campo-texto.svg' },
  { tipo: 'data', rotulo: 'Data', titulo: 'Data', icone: 'adm/pal-data.svg' },
  { tipo: 'alfa', rotulo: 'Alfanumérico', titulo: 'Alfanumérico', icone: 'adm/pal-alfa.svg' },
];

export const MASCARAS: { id: string; rotulo: string; mascara: string }[] = [
  { id: 'custom', rotulo: 'Personalizada', mascara: '' },
  { id: 'icao', rotulo: 'Passaporte padrão ICAO - AA9999999', mascara: 'AA9999999' },
  { id: 'semicao', rotulo: 'Passaporte sem padrão ICAO - AAAAAAAAAA', mascara: 'AAAAAAAAAA' },
  { id: 'armas', rotulo: 'Armas - AAAA999999', mascara: 'AAAA999999' },
  { id: 'voos', rotulo: 'Voos - AA9999', mascara: 'AA9999' },
  { id: 'mercosul', rotulo: 'Placa de veículo - Mercosul - AAA9A99', mascara: 'AAA9A99' },
  { id: 'antiga', rotulo: 'Placa de veículo - Brasil antigo - AAA9999', mascara: 'AAA9999' },
  { id: 'cpf', rotulo: '999.999.999-99', mascara: '999.999.999-99' },
];

export const MODELOS_DATA: { id: ModeloData; rotulo: string; mascara: string }[] = [
  { id: 'dma', rotulo: 'Dia, mês e ano', mascara: '99/99/9999' },
  { id: 'ma', rotulo: 'Mês e ano', mascara: '99/9999' },
  { id: 'a', rotulo: 'Apenas ano', mascara: '9999' },
  { id: 'periodo', rotulo: 'Período de datas', mascara: '99/99/9999' },
];

export const MAX_OPCOES = 10;
let seq = 0;
export const novoId = () => `campo-${Date.now().toString(36)}-${++seq}`;

export function novoCampo(tipo: TipoCampo): Campo {
  return {
    id: novoId(),
    tipo,
    titulo: '',
    exemplo: '',
    obrigatorio: false,
    textoLongo: false,
    apenasNumeros: false,
    max: '',
    opcoes: tipo === 'multipla' || tipo === 'unica' || tipo === 'select' ? ['', ''] : [],
    modeloData: 'dma',
    mascara: '',
    mascaraCustom: '',
    limite: '',
    condicao: 'sempre',
    condCampo: '',
  };
}

/** A = letra, 9 = número; os demais caracteres da máscara são inseridos sozinhos. */
export function aplicarMascara(valor: string, mascara: string) {
  if (!mascara) return valor;
  const bruto = valor.replace(/[^A-Za-z0-9]/g, '');
  let saida = '';
  let i = 0;
  for (const m of mascara) {
    if (i >= bruto.length) break;
    if (m === 'A' || m === '9') {
      const c = bruto[i];
      const ok = m === 'A' ? /[A-Za-z]/.test(c) : /\d/.test(c);
      if (!ok) break;
      saida += m === 'A' ? c.toUpperCase() : c;
      i++;
    } else saida += m;
  }
  return saida;
}

export const mascaraDe = (c: Campo) => (c.mascara === 'custom' ? c.mascaraCustom : (MASCARAS.find((m) => m.id === c.mascara)?.mascara ?? ''));
export const nomeMascara = (c: Campo) => (c.mascara && c.mascara !== 'custom' ? MASCARAS.find((m) => m.id === c.mascara)!.rotulo.split(' - ').slice(0, -1).join(' - ') || '' : '');
