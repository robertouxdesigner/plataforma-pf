import { Routes } from '@angular/router';
import { AdmHome } from './adm/home';
import { Temas } from './adm/temas';
import { TemaForm } from './adm/tema-form';
import { TemaDetalhe } from './adm/tema';
import { ServicoForm } from './adm/servico-form';
import { ServicoDetalhe } from './adm/servico';
import { ParametrizacaoRecurso } from './adm/recurso';
import { Documentos } from './adm/documentos';
import { Formulario } from './adm/formulario';
import { Solicitacoes } from './solicitacoes';

export const routes: Routes = [
  { path: 'relatorios', component: Solicitacoes },
  { path: 'administracao', component: AdmHome },
  { path: 'administracao/temas', component: Temas },
  { path: 'administracao/temas/novo', component: TemaForm },
  { path: 'administracao/temas/:temaId', component: TemaDetalhe },
  { path: 'administracao/temas/:temaId/editar', component: TemaForm },
  { path: 'administracao/temas/:temaId/servicos/novo', component: ServicoForm },
  { path: 'administracao/temas/:temaId/servicos/:servicoId', component: ServicoDetalhe },
  { path: 'administracao/temas/:temaId/servicos/:servicoId/formulario', component: Formulario },
  { path: 'administracao/temas/:temaId/servicos/:servicoId/parametrizacao', component: ParametrizacaoRecurso },
  { path: 'administracao/temas/:temaId/servicos/:servicoId/documentos', component: Documentos },
  { path: 'administracao/temas/:temaId/servicos/:servicoId/editar', component: ServicoForm },
  { path: '**', redirectTo: 'relatorios' },
];
