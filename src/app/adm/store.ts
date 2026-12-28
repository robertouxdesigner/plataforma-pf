import { Injectable, computed, signal } from '@angular/core';
import { BIBLIOTECA_INICIAL } from './biblioteca';

export type Status = 'Em construção' | 'Publicação agendada' | 'Erro de publicação' | 'Publicado';
export type Cobranca = 'gratuito' | 'unica' | 'item';

export type TipoCampo = 'multipla' | 'unica' | 'select' | 'toggle' | 'texto' | 'data' | 'alfa';
export type ModeloData = 'dma' | 'ma' | 'a' | 'periodo';

export interface Campo {
  /** Campo herdado do Gov.br: não pode ser editado no formulário. */
  govbr?: boolean;
  id: string;
  tipo: TipoCampo;
  titulo: string;
  exemplo: string;
  obrigatorio: boolean;
  textoLongo: boolean;
  apenasNumeros: boolean;
  max: string;
  opcoes: string[];
  modeloData: ModeloData;
  mascara: string;
  mascaraCustom: string;
  limite: string;
  condicao: 'sempre' | 'quando';
  condCampo: string;
}

export interface Secao {
  id: string;
  titulo: string;
  subtitulo: string;
  colunas: 1 | 2 | 3;
  obrigatoria: boolean;
  campos: Campo[];
}

/** Campo salvo na biblioteca; ao ser arrastado, entra no formulário. */
export interface ItemBiblioteca {
  campo: Campo;
  govbr: boolean;
  icone: string;
}

export interface RegraDoc {
  campo: string;
  condicoes: string[];
  opcoes: string[];
}

export interface Documento {
  id: string;
  titulo: string;
  obrigatorio: boolean | null;
  possuiTipos: boolean | null;
  tipos: string[];
  condicional: boolean | null;
  regras: RegraDoc[];
}

export interface DocVersao {
  versao: number;
  itens: Documento[];
  criacao: Date;
  atualizacao: Date;
  status: 'Rascunho' | 'Publicado';
}

export interface FormVersao {
  versao: number;
  secoes: Secao[];
  criacao: Date;
  atualizacao: Date;
  status: 'Rascunho' | 'Publicado';
}

export interface Tema {
  id: string;
  nome: string;
  descricao: string;
  icone: string;
  gestorTema: string;
  gestorServico: string;
  editor: string;
}

export interface Recurso {
  exigeDocumento: boolean;
  maxArquivos: string;
  tamanhoMb: string;
  formatos: string[];
  descricao: string;
}
export const FORMATOS_RECURSO = ['PDF', 'JPG', 'PNG', 'DOC', 'DOCX'];
export const RECURSO_PADRAO: Recurso = { exigeDocumento: true, maxArquivos: '5', tamanhoMb: '11', formatos: [], descricao: '' };

export interface NoticiaConteudo {
  tipo: 'normal' | 'alerta';
  titulo: string;
  link: string;
  descricao: string;
}
export interface NoticiaServico {
  inicio: string;
  fim: string;
  externo: NoticiaConteudo;
  /** null = mesma notícia do público externo. */
  interno: NoticiaConteudo | null;
}

export interface DocFinalCampo {
  id: string;
  rotulo: string;
  exemplo: string;
}
export interface DocFinal {
  template: string;
  /** Linhas de texto do cabeçalho (ex.: nome do ministério). */
  cabecalho: string[];
  titulo: string;
  campos: DocFinalCampo[];
  /** Imagem de fundo (data URL); vazio = sem imagem. */
  fundo: string;
}
export const TEMPLATES_DOC = ['CRAF', 'Passaporte', 'Carteira', 'Certificados'];
const CAMPOS_DOC: Record<string, [string, string][]> = {
  CRAF: [['Nome completo', 'João Marcos da Silva'], ['CPF', '123.456.789-00'], ['RG', '12.345.678-9'], ['Nº do CRAF', '2026.000123-4'], ['Espécie da arma', 'Pistola'], ['Marca / Modelo', 'Taurus PT 940'], ['Calibre', '.40 S&W'], ['Nº de série', 'SA123456'], ['Validade', '09/12/2031']],
  Passaporte: [['Nome completo', 'João Marcos da Silva'], ['Nacionalidade', 'Brasileira'], ['Data de nascimento', '01/03/1985'], ['CPF', '123.456.789-00'], ['Nº do passaporte', 'FA123456'], ['Validade', '09/12/2036']],
  Carteira: [['Nome completo', 'João Marcos da Silva'], ['RG', '12.345.678-9'], ['CPF', '123.456.789-00'], ['Filiação', 'Maria da Silva'], ['Validade', '09/12/2031']],
  Certificados: [['Nome completo', 'João Marcos da Silva'], ['CPF', '123.456.789-00'], ['Nº do certificado', '2026/004567'], ['Data de emissão', '09/12/2026']],
};
export function docFinalPadrao(template: string): DocFinal {
  return {
    template,
    cabecalho: ['República Federativa do Brasil', 'Ministério da Justiça e Segurança Pública', 'Polícia Federal'],
    titulo: template === 'CRAF' ? 'Certificado de Registro de Arma de Fogo' : template,
    campos: (CAMPOS_DOC[template] ?? []).map(([rotulo, exemplo], i) => ({ id: `c${i}`, rotulo, exemplo })),
    fundo: '',
  };
}

export interface Servico {
  id: string;
  temaId: string;
  nome: string;
  descricao: string;
  cobranca: Cobranca;
  valor: string;
  ativo: boolean;
  secaoAtiva: boolean;
  responsavel: string;
  substituto?: string;
  criacao: Date;
  atualizacao: Date;
  publicacao: Date | null;
  agendamento: Date | null;
  status: Status;
  versao: number;
  aprovado: boolean;
  rascunho: boolean;
  usado: boolean;
  formulario: { atual: FormVersao | null; rascunho: FormVersao | null };
  recurso: Recurso;
  documentos: { atual: DocVersao | null; rascunho: DocVersao | null };
  noticia?: NoticiaServico | null;
  docFinal?: DocFinal | null;
}

export const PESSOAS = ['Lúcio Santos', 'Fábio Augusto', 'Mauro Lima', 'João Marcos Silva', 'Roberto Lima Sales', 'Francisco Mederaldo Silva'];
export const BIBLIOTECA = ['anchor', 'lifebuoy', 'file', 'flask', 'folder', 'globe', 'graduation', 'badge', 'plane', 'shield', 'briefcase', 'alvo', 'digital', 'balanca', 'cadeado', 'microscopio', 'olho', 'notebook', 'documento-id', 'viatura', 'folha'];
export const NOMES_ICONE: Record<string, string> = {
  alvo: 'Armas e controle', digital: 'Identificação criminal', balanca: 'Justiça e polícia judiciária', cadeado: 'Custódia e segurança', microscopio: 'Perícia criminal',
  olho: 'Inteligência policial', notebook: 'Crimes cibernéticos', 'documento-id': 'Documentos e identificação', viatura: 'Policiamento e fronteiras', folha: 'Crimes ambientais',
  anchor: 'Portuário', lifebuoy: 'Apoio', file: 'Documentos', flask: 'Produtos químicos', folder: 'Arquivos', globe: 'Migração', graduation: 'Ensino', badge: 'Distintivo', plane: 'Aeroportuário', shield: 'Segurança', briefcase: 'Corporativo',
};

const tema = (id: string, nome: string, descricao = ''): Tema => ({
  id,
  nome,
  descricao: descricao || `Serviços relacionados a ${nome.toLowerCase()}.`,
  icone: `adm/tema-${id}.svg`,
  gestorTema: 'Lúcio Santos',
  gestorServico: 'Fábio Augusto',
  editor: 'Mauro Lima',
});

const servico = (id: string, nome: string, status: Status, versao: number, data: string): Servico => ({
  id,
  temaId: 'armas',
  nome,
  descricao: `Solicitação de ${nome.toLowerCase()}.`,
  cobranca: 'unica',
  valor: 'R$ 88,00',
  ativo: status === 'Publicado',
  secaoAtiva: true,
  responsavel: 'Roberto Carlos',
  substituto: 'Leandro Silva',
  criacao: new Date(data),
  atualizacao: new Date(data),
  publicacao: status === 'Publicado' ? new Date(data) : null,
  agendamento: null,
  status,
  versao,
  aprovado: status === 'Publicado',
  rascunho: status !== 'Publicado',
  usado: status === 'Publicado',
  formulario: { atual: null, rascunho: null },
  recurso: { ...RECURSO_PADRAO },
  documentos: { atual: null, rascunho: null },
});

/** Dados fictícios em memória: ao recarregar a página, voltam ao início. */
@Injectable({ providedIn: 'root' })
export class AdmStore {
  readonly biblioteca = signal<ItemBiblioteca[]>(BIBLIOTECA_INICIAL);
  readonly temas = signal<Tema[]>([
    tema('armas', 'Armas', 'Uma arma é qualquer artefato ou instrumento criado ou adaptado para dar vantagem no ataque ou na defesa, aumentando a capacidade de combate do ser humano.'),
    tema('adocao', 'Adoção Internacional'),
    tema('aeroporto', 'Segurança Aeroportuária'),
    tema('portuario', 'Segurança Portuária'),
    tema('antecedentes', 'Antecedentes Criminais'),
    tema('migracao', 'Migração'),
    tema('passaporte', 'Passaporte'),
    tema('quimicos', 'Produtos Químicos'),
    tema('privada', 'Segurança Privada'),
  ]);
  readonly servicos = signal<Servico[]>([
    servico('craf', 'Renovação de CRAF', 'Em construção', 3, '2026-11-06T10:00'),
    servico('registro', 'Registro de Arma de Fogo', 'Publicado', 4, '2026-08-02T10:00'),
    servico('guia', 'Guia de Tráfego', 'Publicado', 6, '2026-05-12T10:00'),
    servico('ocorrencia', 'Ocorrência em Arma de Fogo', 'Publicado', 1, '2026-09-14T10:00'),
  ]);
  readonly agora = signal(Date.now());
  readonly aviso = signal('');
  readonly proximo = computed(() =>
    this.servicos()
      .filter((s) => s.agendamento)
      .sort((a, b) => +a.agendamento! - +b.agendamento!)[0],
  );
  private timerAviso = 0;

  constructor() {
    setInterval(() => {
      this.agora.set(Date.now());
      for (const s of this.servicos()) if (s.agendamento && +s.agendamento <= Date.now()) this.publicar(s.id);
    }, 1000);
  }

  tema(id: string) {
    return this.temas().find((t) => t.id === id);
  }
  doTema(id: string) {
    return this.servicos().filter((s) => s.temaId === id);
  }
  salvarTema(t: Tema) {
    this.temas.update((l) => (l.some((x) => x.id === t.id) ? l.map((x) => (x.id === t.id ? t : x)) : [...l, t]));
  }
  excluirTema(id: string) {
    this.temas.update((l) => l.filter((t) => t.id !== id));
    this.servicos.update((l) => l.filter((s) => s.temaId !== id));
  }
  incluirServico(s: Servico) {
    this.servicos.update((l) => [...l, s]);
  }
  alterar(id: string, dados: Partial<Servico>) {
    this.servicos.update((l) => l.map((s) => (s.id === id ? { ...s, ...dados } : s)));
  }
  excluirServico(id: string) {
    this.servicos.update((l) => l.filter((s) => s.id !== id));
  }
  /** Cria o rascunho do formulário (copiando a versão atual, se houver) e o devolve. */
  iniciarFormulario(id: string) {
    const s = this.servicos().find((x) => x.id === id);
    if (!s) return;
    if (s.formulario.rascunho) return;
    const base = s.formulario.atual;
    const agora = new Date();
    this.alterar(id, {
      formulario: {
        ...s.formulario,
        rascunho: {
          versao: (base?.versao ?? 0) + 1,
          secoes: structuredClone(base?.secoes ?? [{ id: 'secao-1', titulo: '', subtitulo: '', colunas: 1, obrigatoria: false, campos: [] }]),
          criacao: agora,
          atualizacao: agora,
          status: 'Rascunho',
        },
      },
    });
  }
  salvarFormulario(id: string, v: FormVersao, publicar: boolean) {
    const s = this.servicos().find((x) => x.id === id);
    if (!s) return;
    const agora = new Date();
    this.alterar(id, {
      formulario: publicar
        ? { atual: { ...v, status: 'Publicado', atualizacao: agora }, rascunho: null }
        : { ...s.formulario, rascunho: { ...v, status: 'Rascunho', atualizacao: agora } },
    });
  }
  /** Cria o rascunho dos documentos (copiando a versão atual, se houver). */
  iniciarDocumentos(id: string) {
    const sv = this.servicos().find((x) => x.id === id);
    if (!sv || sv.documentos.rascunho) return;
    const base = sv.documentos.atual;
    const agora = new Date();
    this.alterar(id, {
      documentos: {
        ...sv.documentos,
        rascunho: {
          versao: (base?.versao ?? 0) + 1,
          itens: structuredClone(base?.itens ?? [{ id: 'doc-1', titulo: '', obrigatorio: null, possuiTipos: null, tipos: [], condicional: false, regras: [] }]),
          criacao: agora,
          atualizacao: agora,
          status: 'Rascunho',
        },
      },
    });
  }
  salvarDocumentos(id: string, v: DocVersao) {
    const sv = this.servicos().find((x) => x.id === id);
    if (!sv) return;
    this.alterar(id, { documentos: { ...sv.documentos, rascunho: { ...v, status: 'Rascunho', atualizacao: new Date() } } });
  }
  publicar(id: string) {
    const f = this.servicos().find((x) => x.id === id)?.formulario;
    // O rascunho do formulário (se tiver campos) é publicado junto com o serviço.
    const formulario = f?.rascunho?.secoes.some((x) => x.campos.length)
      ? { atual: { ...f.rascunho, status: 'Publicado' as const, atualizacao: new Date() }, rascunho: null }
      : f;
    const d = this.servicos().find((x) => x.id === id)?.documentos;
    const documentos = d?.rascunho?.itens.length ? { atual: { ...d.rascunho, status: 'Publicado' as const, atualizacao: new Date() }, rascunho: null } : d;
    this.alterar(id, { status: 'Publicado', publicacao: new Date(), agendamento: null, rascunho: false, ativo: true, ...(formulario ? { formulario } : {}), ...(documentos ? { documentos } : {}) });
  }
  avisar(texto: string) {
    this.aviso.set(texto);
    clearTimeout(this.timerAviso);
    this.timerAviso = window.setTimeout(() => this.aviso.set(''), 5000);
  }
}
