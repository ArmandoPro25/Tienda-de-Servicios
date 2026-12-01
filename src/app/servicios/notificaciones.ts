import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription, timer } from 'rxjs';
import { Notificacion, NotificacionApi } from './notificacion-api';

const CLAVE = 'tienda_notif_vistas';
const INTERVALO_MS = 30000;
const MAXIMO_GUARDADAS = 200;

@Injectable({ providedIn: 'root' })
export class Notificaciones {
  private api = inject(NotificacionApi);
  private avisos = inject(MatSnackBar);
  private router = inject(Router);

  private temporizador: Subscription | null = null;
  private conocidas = new Map<number, string>();
  private primeraCarga = true;

  readonly lista = signal<Notificacion[]>([]);
  readonly pendientes = signal(0);
  readonly vistas = signal<Record<number, string>>(this.leer());
  readonly noLeidas = computed(
    () => this.lista().filter((n) => this.vistas()[n.transaccionId] !== n.tipo).length
  );

  iniciar(): void {
    if (this.temporizador) return;
    this.temporizador = timer(0, INTERVALO_MS).subscribe(() => this.actualizar());
  }

  detener(): void {
    this.temporizador?.unsubscribe();
    this.temporizador = null;
    this.conocidas.clear();
    this.primeraCarga = true;
    this.lista.set([]);
    this.pendientes.set(0);
  }

  actualizar(): void {
    this.api.consultar(0, 20).subscribe({
      next: (r) => {
        this.avisarCambios(r.notificaciones);
        this.lista.set(r.notificaciones);
        this.pendientes.set(r.pendientes);
      },
      error: () => {},
    });
  }

  sinVer(): number[] {
    return this.lista()
      .filter((n) => this.vistas()[n.transaccionId] !== n.tipo)
      .map((n) => n.transaccionId);
  }

  marcarVistas(): void {
    const actuales = { ...this.vistas() };
    let cambio = false;
    for (const n of this.lista()) {
      if (actuales[n.transaccionId] !== n.tipo) {
        actuales[n.transaccionId] = n.tipo;
        cambio = true;
      }
    }
    if (!cambio) return;

    const ids = Object.keys(actuales).map(Number).sort((a, b) => b - a).slice(0, MAXIMO_GUARDADAS);
    const recortadas: Record<number, string> = {};
    ids.forEach((id) => (recortadas[id] = actuales[id]));
    this.vistas.set(recortadas);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(recortadas));
    } catch {}
  }

  private avisarCambios(nuevas: Notificacion[]): void {
    if (!this.primeraCarga) {
      for (const n of nuevas) {
        const antes = this.conocidas.get(n.transaccionId);
        if (antes === n.tipo) continue;
        // Una compra recién creada y pendiente ya se la mostró la pantalla de compra
        if (antes === undefined && n.tipo === 'PENDIENTE') continue;
        this.mostrarAviso(n);
      }
    }
    this.conocidas = new Map(nuevas.map((n) => [n.transaccionId, n.tipo]));
    this.primeraCarga = false;
  }

  private mostrarAviso(n: Notificacion): void {
    const producto = [n.servicio, n.producto].filter(Boolean).join(' ');
    const texto = producto ? `${n.titulo}: ${producto}` : n.titulo;
    this.avisos
      .open(texto, 'Ver', { duration: 9000, panelClass: 'aviso-tienda' })
      .onAction()
      .subscribe(() => this.router.navigate(['/notificaciones']));
  }

  private leer(): Record<number, string> {
    try {
      const crudo = localStorage.getItem(CLAVE);
      return crudo ? JSON.parse(crudo) : {};
    } catch {
      return {};
    }
  }
}