import { Routes } from '@angular/router';
import { Login } from './paginas/login/login';
import { Catalogo } from './paginas/catalogo/catalogo';
import { authGuard } from './servicios/auth-guard';
import { Comprar } from './paginas/comprar/comprar';
import { Historial } from './paginas/historial/historial';
import { Registro } from './paginas/registro/registro';
import { Password } from './paginas/password/password';
import { Perfil } from './paginas/perfil/perfil';
import { Bandeja } from './paginas/bandeja/bandeja';
import { Recuperar } from './paginas/recuperar/recuperar';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'comprar', component: Comprar, canActivate: [authGuard] },
  { path: 'catalogo', component: Catalogo, canActivate: [authGuard] },
  { path: 'historial', component: Historial, canActivate: [authGuard] },
  { path: 'registro', component: Registro },
  { path: 'password', component: Password, canActivate: [authGuard] },
  { path: 'perfil', component: Perfil, canActivate: [authGuard] },
  { path: 'notificaciones', component: Bandeja, canActivate: [authGuard] },
  { path: 'recuperar', component: Recuperar },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];