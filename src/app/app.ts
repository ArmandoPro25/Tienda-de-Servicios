import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Auth } from './servicios/auth';
import { Notificaciones } from './servicios/notificaciones';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private auth = inject(Auth);
  private notificaciones = inject(Notificaciones);

  constructor() {
    effect(() => {
      if (this.auth.autenticado()) {
        this.notificaciones.iniciar();
      } else {
        this.notificaciones.detener();
      }
    });
  }
}