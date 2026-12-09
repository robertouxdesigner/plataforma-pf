import { novoCampo } from './campos';
import { Campo, ItemBiblioteca, TipoCampo } from './store';

const item = (id: string, tipo: TipoCampo, titulo: string, icone: string, govbr: boolean, extra: Partial<Campo> = {}): ItemBiblioteca => ({
  campo: { ...novoCampo(tipo), id, titulo, ...extra },
  govbr,
  icone,
});

/** Campos salvos de exemplo (dados fictícios em memória). */
export const BIBLIOTECA_INICIAL: ItemBiblioteca[] = [
  item('gov-nome', 'texto', 'Nome Completo', 'adm/bib-usuario.svg', true, { obrigatorio: true }),
  item('gov-cpf', 'alfa', 'CPF', 'adm/bib-cartao.svg', true, { mascara: 'cpf', obrigatorio: true }),
  item('gov-nascimento', 'data', 'Data de Nascimento', 'adm/bib-calendario.svg', true, { obrigatorio: true }),
  item('bib-passaporte', 'texto', 'Nº Passaporte Anterior', 'adm/bib-documento.svg', false),
  item('bib-local', 'texto', 'Local de Nascimento', 'adm/bib-local.svg', false),
  item('bib-emissao', 'data', 'Data de Emissão do RG', 'adm/bib-calendario.svg', false),
  item('bib-orgao', 'texto', 'Órgão Emissor do RG', 'adm/bib-local.svg', false),
  item('bib-profissao', 'texto', 'Profissão', 'adm/bib-maleta.svg', false),
];
