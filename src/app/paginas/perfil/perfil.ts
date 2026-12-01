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