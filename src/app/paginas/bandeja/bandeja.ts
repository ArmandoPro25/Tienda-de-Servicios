import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Notificacion } from '../../servicios/notificacion-api';
import { Notificaciones } from '../../servicios/notificaciones';

@Component({
  selector: 'app-bandeja',
  imports: [CurrencyPipe, DatePipe, MatToolbarModule, MatButtonModule, MatIconModule],
  templateUrl: './bandeja.html',
  styleUrl: './bandeja.css',
})
export class Bandeja implements OnInit {
  readonly servicio = inject(Notificaciones);
  private router = inject(Router);

  // Ids que eran nuevas al entrar (para resaltarlas aunque ya queden marcadas como vistas)
  readonly nuevas = signal<Set<number>>(new Set());

  constructor() {
    effect(() => {
      this.servicio.lista();
      untracked(() => {
        const sinVer = this.servicio.sinVer();
        if (sinVer.length) this.nuevas.update((s) => new Set([...s, ...sinVer]));
        this.servicio.marcarVistas();
      });
    });
  }

  ngOnInit() {
    this.servicio.actualizar();
  }

  esNueva(n: Notificacion): boolean {
    return this.nuevas().has(n.transaccionId);
  }

  actualizar() {
    this.servicio.actualizar();
  }

  volver() {
    this.router.navigate(['/catalogo']);
  }

  historial() {
    this.router.navigate(['/historial']);
  }
}