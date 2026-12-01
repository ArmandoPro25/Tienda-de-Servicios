import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NgTemplateOutlet } from '@angular/common';
import QRCode from 'qrcode';
import { Auth } from '../../servicios/auth';

type Paso = 'credenciales' | 'configurar' | 'codigo';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
    NgTemplateOutlet,
    RouterLink
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  paso = signal<Paso>('credenciales');
  cargando = signal(false);
  error = signal('');
  qr = signal('');
  secreto = signal('');
  conflicto = signal(false);

  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private router = inject(Router);

  formCredenciales = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  formCodigo = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  entrar() {
    if (this.formCredenciales.invalid) return;
    this.iniciarCarga();
    const { correo, password } = this.formCredenciales.getRawValue();

    this.auth.login(correo, password).subscribe({
      next: (r) => {
        if (r.estado === 'REQUIERE_CONFIGURACION_2FA') {
          this.prepararConfiguracion();
        } else {
          this.cargando.set(false);
          this.paso.set('codigo');
        }
      },
      error: (e) => this.mostrarError(e),
    });
  }

  private prepararConfiguracion() {
    this.auth.configurar2fa().subscribe({
      next: async (c) => {
        this.secreto.set(c.secreto);
        this.qr.set(await QRCode.toDataURL(c.uriOtpAuth, { width: 220, margin: 1 }));
        this.cargando.set(false);
        this.paso.set('configurar');
      },
      error: (e) => this.mostrarError(e),
    });
  }

  verificar(cerrarSesionAnterior = false) {
    if (this.formCodigo.invalid) return;
    this.iniciarCarga();
    const { codigo } = this.formCodigo.getRawValue();

    this.auth.verificar2fa(codigo, cerrarSesionAnterior).subscribe({
      next: () => this.router.navigate(['/catalogo']),
      error: (e) => {
        if (e.status === 409) {
          this.cargando.set(false);
          this.conflicto.set(true);
        } else {
          this.mostrarError(e);
        }
      },
    });
  }

  volver() {
    this.paso.set('credenciales');
    this.conflicto.set(false);
    this.error.set('');
    this.formCodigo.reset();
  }

  private iniciarCarga() {
    this.cargando.set(true);
    this.error.set('');
  }

  private mostrarError(e: any) {
    this.cargando.set(false);
    this.error.set(e?.error?.mensaje ?? 'No se pudo conectar con el servidor. Intenta de nuevo.');
  }
}