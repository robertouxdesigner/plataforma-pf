import { Component } from '@angular/core';
import { Card } from './card';

// [fase, analista, decisor, solicitante, coluna/código, confirmado]
const ST: [string, string, string, string, string, number][] = [
['Antes da fila','não exibe','não exibe','Rascunho','IC_STATUS_SOLICITACAO = RASCUNHO',1],
['Antes da fila','não exibe','não exibe','Aguardando pagamento GRU','IC_STATUS_SOLICITACAO = ?; IC_STATUS_GRU = PENDENTE',0],
['Análise','Novo','não exibe','Aguardando análise','IC_STATUS_SOLICITACAO = ?; IC_STATUS_GESTAO_SOLICITACAO = PENDENTE',0],
['Análise','Em análise','não exibe','Em análise','IC_STATUS_SOLICITACAO = EM_ANALISE',1],
['Análise','Com pendência','Com pendência','Em análise','IC_STATUS_GESTAO_SOLICITACAO = RETORNADA_ANALISTA',1],
['Com o solicitante','Devolução','não exibe','[A DEFINIR]','IC_STATUS_SOLICITACAO = ?',0],
['Decisão','Aguardando decisão','Novo','Pronto para decisão','IC_STATUS_SOLICITACAO = ?; IC_DECISAO_SUGERIDA preenchida',0],
['Recurso','Iniciar análise recurso','não exibe','Aguardando análise recurso','IC_STATUS_SOLICITACAO = ?',0],
['Recurso','Recurso em análise','não exibe','Recurso em análise','IC_STATUS_SOLICITACAO = ?',0],
['Recurso','Recurso em decisão','Decidir recurso','Em decisão de recurso','IC_STATUS_SOLICITACAO = ?',0],
['Encerrada','Deferido','Deferido','Deferido','APROVADA; etapa DEFERIDA; gestão DEFERIDA',1],
['Encerrada','Indeferido','Indeferido','Indeferido','REJEITADA; etapa INDEFERIDA; gestão INDEFERIDA',1],
['Encerrada','Cancelado','Cancelado','Cancelado','IC_STATUS_SOLICITACAO = CANCELADA',1],
['Encerrada','Arquivado','Arquivado','Arquivado','IC_STATUS_SOLICITACAO = ?',0]
];

const REGRAS: string[][] = [['Em tramitação','Soma de Novo, Em análise, Com pendência, Devolução, Aguardando decisão e os três estados de recurso'],['Novo (aguardando análise)','Solicitações com GRU compensada e análise ainda não iniciada'],['Em análise, não decididas','Em análise + Com pendência (PTFTB016.IC_STATUS_GESTAO_SOLICITACAO = RETORNADA_ANALISTA) + Aguardando decisão'],['Em andamento','Novo + Em análise, não decididas'],['Devolução ao solicitante','Estado Devolução; fica fora da contagem de prazo'],['Idade e faixas de dias','Dias entre a entrada na fila interna e a data de referência, para as solicitações em andamento'],['Acima da meta','Solicitações em andamento com mais de 21 dias'],['Entradas','Transições em PTFTB011 para o estado de entrada, após a compensação da GRU (PTFTB018_GRU), por TS_ALTERACAO no mês'],['Decididas','IC_STATUS_DESTINO = APROVADA ou REJEITADA no mês'],['Canceladas / arquivadas','IC_STATUS_DESTINO = CANCELADA no mês, mais as arquivadas'],['Unidade de distribuição','NR_UNIDADE_DISTRIBUICAO, com o filtro cdUnidades das filas; o Administrador Nacional vê todas'],['Responsável pelo processo','NR_CPF_ANALISTA / NR_MATRICULA_ANALISTA'],['Encaminhadas p/ decisão','PTFTB016 por NR_CPF_USUARIO_ACAO com IC_DECISAO_SUGERIDA preenchida'],['Ciclo médio','Média de dias entre o início da análise e o encaminhamento para decisão (PTFTB011)']];

@Component({
  selector: 'app-dictionary',
  imports: [Card],
  host: { class: 'dic' },
  template: `<section appCard cardId="d1" heading="Status × código" fonte="HU 96 / HU 97" sub="14 estados, com o título para cada perfil">
      <div class="texto">
        <table>
          <thead>
            <tr>@for (c of cabecalho; track c) {<th>{{ c }}</th>}</tr>
          </thead>
          <tbody>
            @for (s of estados; track $index) {
              <tr>
                @for (v of s.slice(0, 5); track $index) {<td>{{ v }}</td>}
                <td><span class="pill" [class]="s[5] ? 'ok' : 'warn'">{{ s[5] ? 'confirmado' : 'a confirmar' }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
    <section appCard cardId="d2" heading="Regras de cálculo dos indicadores" fonte="PTFTB009 · PTFTB011" sub="Sempre restrito às unidades do vínculo do usuário">
      <div class="texto">
        <table>
          <thead>
            <tr><th>Indicador</th><th>Regra</th></tr>
          </thead>
          <tbody>
            @for (r of regras; track r[0]) {<tr><td>{{ r[0] }}</td><td>{{ r[1] }}</td></tr>}
          </tbody>
        </table>
      </div>
    </section>`,
})
export class Dictionary {
  protected readonly cabecalho = ['Fase', 'Fila do Analista', 'Fila de Decisão', 'Solicitante', 'Coluna / código no banco', 'Código'];
  protected readonly estados = ST;
  protected readonly regras = REGRAS;
}
