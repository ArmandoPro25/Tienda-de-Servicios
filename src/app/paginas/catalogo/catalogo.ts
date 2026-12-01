import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Auth } from '../../servicios/auth';
import { CatalogoApi, Categoria, ProductoCatalogo } from '../../servicios/catalogo-api';
import { Notificaciones } from '../../servicios/notificaciones';

@Component({
  selector: 'app-catalogo',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    MatToolbarModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
  ],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css',
  host: {
    '(document:keydown.escape)': 'cerrarImagen()',
  },
})
export class Catalogo implements OnInit {
  private api = inject(CatalogoApi);
  private auth = inject(Auth);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private notifs = inject(Notificaciones);
  noLeidas = this.notifs.noLeidas;

  productos = signal<ProductoCatalogo[]>([]);
  imagenes = signal<Record<number, string | null>>({});
  logos = signal<Record<number, string | null>>({});
  imagenAmpliada = signal<{ servicio: string; url: string } | null>(null);
  categorias = signal<Categoria[]>([]);
  total = signal(0);
  pagina = signal(0);
  tamano = signal(12);
  cargando = signal(false);
  error = signal('');

  busqueda = new FormControl('', { nonNullable: true });
  categoria = new FormControl(0, { nonNullable: true });

  ngOnInit() {
    this.api.categorias().subscribe({
      next: (c) => this.categorias.set(c),
      error: () => {},
    });

    this.busqueda.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reiniciar());
    this.categoria.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reiniciar());

    this.cargar();
  }

  cambiarPagina(e: PageEvent) {
    this.pagina.set(e.pageIndex);
    this.tamano.set(e.pageSize);
    this.cargar();
  }

  comprar(producto: ProductoCatalogo) {
    this.router.navigate(['/comprar'], { state: { producto } });
  }

  verImagen(producto: ProductoCatalogo) {
    const url = this.imagenes()[producto.idServicio];
    if (url) {
      this.imagenAmpliada.set({ servicio: producto.servicio, url });
    }
  }

  cerrarImagen() {
    this.imagenAmpliada.set(null);
  }

  historial() {
    this.router.navigate(['/historial']);
  }

  salir() {
    const terminar = () => {
      this.auth.limpiarSesion();
      this.router.navigate(['/login']);
    };
    this.auth.logout().subscribe({ next: terminar, error: terminar });
  }

  private reiniciar() {
    this.pagina.set(0);
    this.cargar();
  }

  private cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.api
      .consultar({
        pagina: this.pagina(),
        tamano: this.tamano(),
        busqueda: this.busqueda.value,
        idCategoria: this.categoria.value,
      })
      .subscribe({
        next: (r) => {
          this.productos.set(r.productos);
          this.total.set(r.totalElementos);
          this.cargando.set(false);
          this.cargarImagenes(r.productos);
        },
        error: (e) => {
          this.cargando.set(false);
          if (e.status !== 401) {
            this.error.set(e?.error?.mensaje ?? 'No se pudo cargar el catálogo. Intenta de nuevo.');
          }
        },
      });
  }

  password() {
    this.router.navigate(['/password']);
  }

  perfil() {
    this.router.navigate(['/perfil']);
  }

  notificaciones() {
    this.router.navigate(['/notificaciones']);
  }

  private cargarImagenes(productos: ProductoCatalogo[]) {
    const imagenesActuales = this.imagenes();
    const logosActuales = this.logos();
    const refsPendientes = new Map<number, string | null | undefined>();
    const logosPendientes = new Map<number, string | null | undefined>();

    for (const p of productos) {
      if (!p.idServicio) continue;
      if (!(p.idServicio in imagenesActuales) && !refsPendientes.has(p.idServicio)) {
        refsPendientes.set(p.idServicio, p.imagenReferenciaUrl);
      }
      if (!(p.idServicio in logosActuales) && !logosPendientes.has(p.idServicio)) {
        logosPendientes.set(p.idServicio, p.logoUrl);
      }
    }

    for (const [idServicio, ruta] of logosPendientes) {
      this.api
        .logoServicio(idServicio, ruta)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((url) => {
          this.logos.update((mapa) => ({ ...mapa, [idServicio]: url }));
        });
    }

    for (const [idServicio, ruta] of refsPendientes) {
      this.api
        .imagenReferencia(idServicio, ruta)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((url) => {
          this.imagenes.update((mapa) => ({ ...mapa, [idServicio]: url }));
        });
    }
  }
}