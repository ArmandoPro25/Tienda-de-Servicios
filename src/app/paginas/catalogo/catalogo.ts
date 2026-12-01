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
})
export class Catalogo implements OnInit {
  private api = inject(CatalogoApi);
  private auth = inject(Auth);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private notifs = inject(Notificaciones);
  noLeidas = this.notifs.noLeidas;

  productos = signal<ProductoCatalogo[]>([]);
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
}