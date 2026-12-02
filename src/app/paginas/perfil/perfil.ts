import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PerfilApi, PerfilCliente } from '../../servicios/perfil-api';

@Component({
  selector: 'app-perfil',
  imports: [CurrencyPipe, DatePipe, MatToolbarModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  private api = inject(PerfilApi);
  private router = inject(Router);

  perfil = signal<PerfilCliente | null>(null);
  cargando = signal(false);
  error = signal('');

  iniciales = computed(() => {
    const p = this.perfil();
    return p ? (p.nombre.charAt(0) + p.apellidoPaterno.charAt(0)).toUpperCase() : '';
  });

  nombreCompleto = computed(() => {
    const p = this.perfil();
    return p ? [p.nombre, p.segundoNombre, p.apellidoPaterno, p.apellidoMaterno].filter(Boolean).join(' ') : '';
  });

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.api.consultar().subscribe({
      next: (p) => {
        this.perfil.set(p);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        if (e.status !== 401) {
          this.error.set(e?.error?.mensaje ?? 'No se pudo cargar tu perfil. Intenta de nuevo.');
        }
      },
    });
  }

  sexo(valor: string | null): string {
    const v = (valor ?? '').trim().toUpperCase();
    if (v === 'M' || v === 'MASCULINO') return 'Masculino';
    if (v === 'F' || v === 'FEMENINO') return 'Femenino';
    return valor || '—';
  }

  numeroAgrupado(numero: string): string {
    return numero.replace(/(.{4})/g, '$1 ').trim();
  }

  rangoIngreso(monto: number): string {
    if (monto < 5000) return 'Menor a $5,000 MXN';
    if (monto < 10000) return 'De $5,000 a $10,000 MXN';
    if (monto < 15000) return 'De $10,000 a $15,000 MXN';
    if (monto < 20000) return 'De $15,000 a $20,000 MXN';
    if (monto < 25000) return 'De $20,000 a $25,000 MXN';
    if (monto <= 30000) return 'De $25,000 a $30,000 MXN';
    return 'Mayor a $30,000 MXN';
  }

  volver() {
    this.router.navigate(['/catalogo']);
  }

  historial() {
    this.router.navigate(['/historial']);
  }

  cambiarPassword() {
    this.router.navigate(['/password']);
  }
}