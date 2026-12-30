import { novoCampo } from './campos';
import { Campo, ItemBiblioteca, TipoCampo } from './store';

const item = (id: string, tipo: TipoCampo, titulo: string, icone: string, govbr: boolean, extra: Partial<Campo> = {}): ItemBiblioteca => ({
  campo: { ...novoCampo(tipo), id, titulo, ...extra },
  govbr,
  icone,
});

/** Campos salvos de exemplo (dados fictícios em memória). */
export const BIBLIOTECA_INICIAL: ItemBiblioteca[] = [
  item('gov-arma', 'texto', 'Seleção de Arma do Acervo', 'adm/bib-lista.svg', true),
  item('gov-calibre', 'texto', 'Atividade, Espécie e Calibre', 'adm/bib-ajustes.svg', true),
  item('gov-autorizacao', 'texto', 'Autorização de Aquisição', 'adm/bib-documento.svg', true),
  item('gov-transferencia', 'texto', 'Identificação de Arma para Transferência', 'adm/bib-troca.svg', true),
  item('gov-guarda', 'texto', 'Endereço de Guarda do Acervo', 'adm/bib-pino.svg', true),
  item('gov-guia', 'texto', 'Origem e Destino da Guia de Tráfego', 'adm/bib-rota.svg', true),
  item('bib-passaporte', 'texto', 'Nº Passaporte Anterior', 'adm/bib-documento.svg', false),
  item('bib-local', 'texto', 'Local de Nascimento', 'adm/bib-local.svg', false),
  item('bib-emissao', 'data', 'Data de Emissão do RG', 'adm/bib-calendario.svg', false),
  item('bib-orgao', 'texto', 'Órgão Emissor do RG', 'adm/bib-local.svg', false),
  item('bib-profissao', 'texto', 'Profissão', 'adm/bib-maleta.svg', false),
];
