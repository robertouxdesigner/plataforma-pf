import { Routes } from '@angular/router';
import { AdmHome } from './adm/home';
import { Temas } from './adm/temas';
import { TemaForm } from './adm/tema-form';
import { TemaDetalhe } from './adm/tema';
import { ServicoForm } from './adm/servico-form';
import { ServicoDetalhe } from './adm/servico';
import { Solicitacoes } from './solicitacoes';

export const routes: Routes = [
  { path: 'solicitacoes', component: Solicitacoes },
  { path: 'administracao', component: AdmHome },
  { path: 'administracao/temas', component: Temas },
  { path: 'administracao/temas/novo', component: TemaForm },
  { path: 'administracao/temas/:temaId', component: TemaDetalhe },
  { path: 'administracao/temas/:temaId/editar', component: TemaForm },
  { path: 'administracao/temas/:temaId/servicos/novo', component: ServicoForm },
  { path: 'administracao/temas/:temaId/servicos/:servicoId', component: ServicoDetalhe },
  { path: '**', redirectTo: 'solicitacoes' },
];
