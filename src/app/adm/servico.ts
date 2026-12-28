import { Component, computed, inject, input, signal } from '@angular/core';
import { Location, NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Aviso, Modal, Trilha, data, dataHora, restante } from './shared';
import { PublicarNoticia } from './publicar-noticia';
import { AdmStore, NoticiaServico, Servico } from './store';

type Janela = '' | 'noticia' | 'agendar' | 'cancelar' | 'excluir' | 'rascunho' | 'editar' | 'ver';

@Component({
  selector: 'app-servico',
  imports: [NgTemplateOutlet, RouterLink, Trilha, Modal, Aviso, PublicarNoticia],
  templateUrl: './servico.html',
  host: { '(document:click)': 'menu.set(false)', '(document:keydown.escape)': 'menu.set(false)' },
})
export class ServicoDetalhe {
  readonly temaId = input.required<string>();
  readonly servicoId = input.required<string>();
  protected readonly store = inject(AdmStore);
  private readonly router = inject(Router);
  private readonly local = inject(Location);
  protected readonly menu = signal(false);
  protected readonly janela = signal<Janela>('');
  protected readonly quandoNovo = signal('');
  protected readonly erroData = signal(false);
  protected readonly fechados = signal<string[]>([]);
  protected readonly inativas = signal<string[]>([]);
  protected readonly tema = computed(() => this.store.tema(this.temaId()));
  protected readonly s = computed(() => this.store.servicos().find((x) => x.id === this.servicoId()));
  protected readonly tempo = computed(() => restante(this.s()!.agendamento!, this.store.agora()));
  protected readonly quando = computed(() => dataHora(this.s()!.agendamento!));

  protected campos(s: Servico, rascunho: boolean) {
    const versaoAtual = rascunho ? s.versao : s.versao - (s.rascunho ? 1 : 0);
    return [
      ['Nome do Serviço', s.nome],
      ['Gestor titular do serviço', s.responsavel || '—'],
      ['Gestor substituto do serviço', s.substituto || '—'],
      ['Data da Criação', data(s.criacao)],
      ['Atualizador', 'Francisco Mederaldo Silva'],
      ['Data da Última Atualização', data(s.atualizacao)],
      ['Aprovador', rascunho && !s.aprovado ? '—' : 'Roberto Lima Sales'],
      ['Data da Publicação', rascunho ? '—' : data(s.publicacao)],
      ['Status', rascunho ? (s.aprovado ? 'Aprovado' : 'Rascunho') : 'Publicado'],
      ['Versão', String(versaoAtual).padStart(2, '0')],
    ];
  }
  /** Há versão publicada quando o serviço já foi publicado alguma vez. */
  protected publicado(s: Servico) {
    return s.status === 'Publicado' || (s.rascunho && s.versao > 1);
  }
  protected alternar(lista: typeof this.fechados, nome: string) {
    lista.update((l) => (l.includes(nome) ? l.filter((x) => x !== nome) : [...l, nome]));
  }
  protected readonly data = data;
  protected qtdItens(nome: string, v: unknown) {
    if (nome === 'Documentos') return (v as { itens: unknown[] }).itens.length;
    return (v as { secoes: { campos: unknown[] }[] }).secoes.reduce((n, s) => n + s.campos.length, 0);
  }
  protected readonly String = String;
  protected editarTema() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'editar']);
  }
  protected salvar() {
    this.store.alterar(this.servicoId(), { atualizacao: new Date() });
    this.store.avisar('Serviço salvo.');
  }
  protected abrirParametrizacao() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId(), 'parametrizacao']);
  }
  protected abrirConstrutor(nome: string) {
    const rota = nome === 'Formulário' ? 'formulario' : 'documentos';
    if (nome === 'Formulário') this.store.iniciarFormulario(this.servicoId());
    else this.store.iniciarDocumentos(this.servicoId());
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId(), rota]);
  }
  protected editarServico() {
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId(), 'editar']);
  }
  protected aprovar() {
    this.store.alterar(this.servicoId(), { aprovado: true, atualizacao: new Date() });
    this.store.avisar('Serviço aprovado.');
  }
  protected emBreve(oQue: string) {
    this.store.avisar(`${oQue} ainda não foi implementado neste protótipo.`);
  }
  protected voltar() {
    if (history.length > 1) this.local.back();
    else this.irParaTema();
  }
  protected irParaTema() {
    this.router.navigate(['/administracao/temas', this.temaId()]);
  }
  protected abrirPublicar() {
    this.quandoNovo.set(this.agora());
    this.erroData.set(false);
    this.janela.set('agendar');
  }
  private agora() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  /** Data futura agenda a publicação; data atual ou passada publica na hora. */
  private publicarEm(quando: string) {
    const d = new Date(quando);
    if (+d > Date.now() + 60000) {
      this.store.alterar(this.servicoId(), { agendamento: d, status: 'Publicação agendada', atualizacao: new Date() });
      return 'agendado';
    }
    this.store.publicar(this.servicoId());
    return 'publicado';
  }
  protected publicarComNoticia(e: { inicioServico: string; noticia: NoticiaServico }) {
    // salva o serviço (e o tema, que já fica em memória) junto com a notícia
    this.store.alterar(this.servicoId(), { noticia: e.noticia, atualizacao: new Date() });
    const r = this.publicarEm(e.inicioServico);
    this.store.avisar(r === 'agendado' ? 'Publicação agendada com notícia. Serviço e tema salvos.' : 'Serviço publicado com notícia. Serviço e tema salvos.');
    this.janela.set('');
  }
  protected previsualizar(publicar = false) {
    this.menu.set(false);
    this.router.navigate(['/administracao/temas', this.temaId(), 'servicos', this.servicoId(), 'preview'], { queryParams: publicar ? { publicar: 1 } : {} });
  }
  protected publicar() {
    this.store.publicar(this.servicoId());
    this.store.avisar('Serviço publicado.');
  }
  protected abrirAgenda() {
    this.quandoNovo.set('');
    this.erroData.set(false);
    this.janela.set('agendar');
  }
  protected agendar() {
    if (!this.quandoNovo()) {
      this.erroData.set(true);
      return;
    }
    const r = this.publicarEm(this.quandoNovo());
    if (r === 'publicado') this.store.avisar('Serviço publicado.');
    this.janela.set('');
  }
  protected cancelarAgenda() {
    this.store.alterar(this.servicoId(), { agendamento: null, status: 'Em construção' });
    this.janela.set('');
  }
  protected excluir() {
    this.store.excluirServico(this.servicoId());
    this.router.navigate(['/administracao/temas', this.temaId()]);
  }
  protected excluirRascunho() {
    this.store.alterar(this.servicoId(), { rascunho: false, agendamento: null, status: 'Publicado', versao: this.s()!.versao - 1 });
    this.janela.set('');
  }
  protected editar(nome: string, descricao: string) {
    const s = this.s()!;
    if (!nome.trim()) return;
    // editar um serviço publicado abre uma nova versão em rascunho
    const novaVersao = s.rascunho ? {} : { rascunho: true, versao: s.versao + 1, status: 'Em construção' as const };
    this.store.alterar(s.id, { ...novaVersao, nome: nome.trim(), descricao, atualizacao: new Date(), aprovado: false });
    this.janela.set('');
  }
  protected baixar(s: Servico) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }));
    a.download = `servico-${s.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
}
