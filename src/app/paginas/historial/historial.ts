import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Compra, HistorialApi } from '../../servicios/historial-api';

@Component({
  selector: 'app-historial',
  imports: [
    CurrencyPipe,
    DatePipe,
    MatToolbarModule,
    MatExpansionModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './historial.html',
  styleUrl: './historial.css',
})
export class Historial implements OnInit {
  private api = inject(HistorialApi);
  private router = inject(Router);

  compras = signal<Compra[]>([]);
  total = signal(0);
  pagina = signal(0);
  tamano = signal(10);
  cargando = signal(false);
  error = signal('');
  detalles = signal<Record<number, Compra>>({});
  errorDetalle = signal<Record<number, string>>({});

  ngOnInit() {
    this.cargar();
  }

  cambiarPagina(e: PageEvent) {
    this.pagina.set(e.pageIndex);
    this.tamano.set(e.pageSize);
    this.cargar();
  }

  abrir(compra: Compra) {
    const id = compra.transaccionId;
    if (this.detalles()[id]) return;
    this.api.detalle(id).subscribe({
      next: (d) => this.detalles.update((m) => ({ ...m, [id]: d })),
      error: (e) =>
        this.errorDetalle.update((m) => ({
          ...m,
          [id]: e?.error?.mensaje ?? 'No se pudo cargar el detalle.',
        })),
    });
  }

  volver() {
    this.router.navigate(['/catalogo']);
  }

  private cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.api.consultar(this.pagina(), this.tamano()).subscribe({
      next: (r) => {
        this.compras.set(r.compras);
        this.total.set(r.totalElementos);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        if (e.status !== 401) {
          this.error.set(e?.error?.mensaje ?? 'No se pudo cargar tu historial. Intenta de nuevo.');
        }
      },
    });
  }
}