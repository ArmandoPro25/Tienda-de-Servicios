import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CatalogoApi, ProductoCatalogo } from '../../servicios/catalogo-api';
import { CuentaResumen, VentaApi, VentaRespuesta } from '../../servicios/venta-api';

type Fase = 'formulario' | 'confirmar' | 'resultado';
type TipoResultado = 'exito' | 'rechazada' | 'pendiente' | 'error';

interface Resultado {
  tipo: TipoResultado;
  titulo: string;
  detalle: string;
  venta?: VentaRespuesta;
}

@Component({
  selector: 'app-comprar',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    MatToolbarModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: './comprar.html',
  styleUrl: './comprar.css',
  host: {
    '(document:keydown.escape)': 'cerrarModales()',
  },
})
export class Comprar implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(VentaApi);
  private catalogoApi = inject(CatalogoApi);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);

  producto: ProductoCatalogo | undefined = history.state?.producto;

  fase = signal<Fase>('formulario');
  cargando = signal(false);
  cuentas = signal<CuentaResumen[]>([]);
  resultado = signal<Resultado | null>(null);
  errorCuentas = signal('');
  imagenReferencia = signal<string | null>(null);
  logoServicio = signal<string | null>(null);
  imagenAmpliada = signal(false);
  mostrarModal2fa = signal(false);
  error2fa = signal('');

  // Se reutiliza ante errores de comunicación para que el backend no cobre dos veces
  private clave = this.nuevaClave();

  form = this.fb.nonNullable.group({
    numeroCuenta: ['', Validators.required],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    referencia: ['', [Validators.required, Validators.maxLength(40)]],
    monto: [0, [Validators.required, Validators.min(0.01)]],
  });

  formCodigo = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  cuentaElegida = computed(() => this.cuentas().find((c) => c.numeroCuenta === this.form.controls.numeroCuenta.value));

  ngOnInit() {
    if (!this.producto) {
      this.router.navigate(['/catalogo']);
      return;
    }
    if (this.producto.requiereReferencia) {
      this.form.controls.telefono.disable();
    } else {
      this.form.controls.referencia.disable();
      this.form.controls.monto.disable();
    }

    this.api.cuentas().subscribe({
      next: (c) => {
        const activas = c.filter((x) => x.estatus === 'ACTIVA');
        this.cuentas.set(activas);
        if (activas.length > 0) this.form.controls.numeroCuenta.setValue(activas[0].numeroCuenta);
      },
      error: () => this.errorCuentas.set('No se pudieron cargar tus cuentas.'),
    });

    this.catalogoApi
      .imagenReferencia(this.producto.idServicio, this.producto.imagenReferenciaUrl)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((url) => this.imagenReferencia.set(url));

    this.catalogoApi
      .logoServicio(this.producto.idServicio, this.producto.logoUrl)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((url) => this.logoServicio.set(url));
  }

  abrirImagen() {
    if (this.imagenReferencia()) {
      this.imagenAmpliada.set(true);
    }
  }

  cerrarImagen() {
    this.imagenAmpliada.set(false);
  }

  abrirModal2fa() {
    this.error2fa.set('');
    this.formCodigo.reset();
    this.mostrarModal2fa.set(true);
  }

  cerrarModal2fa() {
    if (this.cargando()) return;
    this.mostrarModal2fa.set(false);
    this.error2fa.set('');
    this.formCodigo.reset();
  }

  cerrarModales() {
    this.cerrarImagen();
    this.cerrarModal2fa();
  }

  monto(): number {
    if (!this.producto) return 0;
    return this.producto.requiereReferencia ? Number(this.form.controls.monto.value) : (this.producto.precio ?? 0);
  }

  saldoInsuficiente(): boolean {
    const cuenta = this.cuentaElegida();
    return !!cuenta && cuenta.saldo < this.monto();
  }

  revisar() {
    if (this.form.invalid || this.saldoInsuficiente()) {
      this.form.markAllAsTouched();
      return;
    }
    this.fase.set('confirmar');
  }

  editar() {
    this.fase.set('formulario');
  }

  pagar() {
    if (!this.producto || this.formCodigo.invalid || this.cargando()) {
      this.formCodigo.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const codigo2fa = this.formCodigo.controls.codigo.value.trim();
    this.cargando.set(true);
    this.error2fa.set('');

    this.api
      .comprar({
        numeroCuenta: v.numeroCuenta,
        claveIdempotencia: this.clave,
        idServicio: this.producto.idServicio,
        idProducto: this.producto.idProducto,
        codigo2fa,
        ...(this.producto.requiereReferencia
          ? { referencia: v.referencia, montoPago: Number(v.monto) }
          : { telefono: v.telefono }),
      })
      .subscribe({
        next: (venta) => {
          this.cargando.set(false);
          this.mostrarModal2fa.set(false);
          this.formCodigo.reset();
          this.resultado.set(this.interpretar(venta));
          this.fase.set('resultado');
        },
        error: (e) => {
          this.cargando.set(false);
          if (this.esErrorDeCodigo2fa(e)) {
            this.error2fa.set(e?.error?.mensaje ?? 'El código de verificación es incorrecto.');
            this.formCodigo.reset();
            return;
          }
          this.mostrarModal2fa.set(false);
          this.formCodigo.reset();
          this.resultado.set(this.interpretarError(e));
          this.fase.set('resultado');
        },
      });
  }

  /** Reintento tras error de comunicación: misma clave de idempotencia. */
  reintentar() {
    this.fase.set('confirmar');
    this.abrirModal2fa();
  }

  private esErrorDeCodigo2fa(e: any): boolean {
    const status: number = e?.status ?? 0;
    if (status === 403 || status === 423) return true;
    return status === 400 && !!e?.error?.errores?.codigo2fa;
  }

  /** Tras un rechazo definitivo se permite un nuevo intento con otra clave. */
  intentarDeNuevo() {
    this.clave = this.nuevaClave();
    this.fase.set('formulario');
  }

  irCatalogo() {
    this.router.navigate(['/catalogo']);
  }

  irHistorial() {
    this.router.navigate(['/historial']);
  }

  private interpretar(venta: VentaRespuesta): Resultado {
    if (venta.estado === 'PROCESADA') {
      return {
        tipo: 'exito',
        titulo: 'Compra exitosa',
        detalle: 'El proveedor confirmó tu pago.',
        venta,
      };
    }
    if (venta.estado === 'INCIERTA' || venta.estado === 'PENDIENTE') {
      return {
        tipo: 'pendiente',
        titulo: 'Compra pendiente de confirmación',
        detalle:
          'El proveedor aún no confirma el resultado. Estamos verificándolo; si no se aplica, tu saldo se reembolsa automáticamente. Revisa "Mis compras" más tarde.',
        venta,
      };
    }
    return {
      tipo: 'rechazada',
      titulo: 'Compra rechazada',
      detalle: 'El proveedor no aceptó la operación. No se realizó ningún cargo.',
      venta,
    };
  }

  private interpretarError(e: any): Resultado {
    const mensaje: string | undefined = e?.error?.mensaje;
    const status: number = e?.status ?? 0;

    if (status === 502) {
      return {
        tipo: 'rechazada',
        titulo: 'Compra rechazada',
        detalle: (mensaje ?? 'El proveedor rechazó la operación.') + ' No se realizó ningún cargo.',
      };
    }
    if (status >= 400 && status < 500) {
      return {
        tipo: 'rechazada',
        titulo: 'No se pudo realizar la compra',
        detalle: (mensaje ?? 'La operación no es válida.') + ' No se realizó ningún cargo.',
      };
    }
    return {
      tipo: 'error',
      titulo: 'Error de comunicación',
      detalle:
        'No pudimos confirmar el resultado por un problema de comunicación. Puedes reintentar: no se cobrará dos veces. También puedes revisar "Mis compras" más tarde.',
    };
  }

  private nuevaClave(): string {
    return crypto.randomUUID();
  }
}