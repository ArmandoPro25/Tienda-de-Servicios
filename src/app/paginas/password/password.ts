import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { UsuarioApi } from '../../servicios/usuario-api';
import { ErrorStateMatcher } from '@angular/material/core';
import { MostrarError } from '../../compartido/mostrar-error';

const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!-/:-@\[-`{-~])[!-~]{8,72}$/;

@Component({
  selector: 'app-password',
  imports: [
    ReactiveFormsModule,
    MatToolbarModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  providers: [{ provide: ErrorStateMatcher, useClass: MostrarError }],
  templateUrl: './password.html',
  styleUrl: './password.css',
})
export class Password {
  private fb = inject(FormBuilder);
  private api = inject(UsuarioApi);
  private router = inject(Router);

  cargando = signal(false);
  exito = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    actual: ['', Validators.required],
    nueva: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(PASSWORD)]],
    confirmar: ['', [Validators.required, (c: AbstractControl) =>
      c.parent && c.value !== c.parent.get('nueva')?.value ? { coincide: true } : null]],
  });

  constructor() {
    this.form.controls.nueva.valueChanges.subscribe(() => this.form.controls.confirmar.updateValueAndValidity());
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { actual, nueva } = this.form.getRawValue();
    this.cargando.set(true);
    this.error.set('');
    this.api.cambiarPassword(actual, nueva).subscribe({
      next: () => {
        this.cargando.set(false);
        this.exito.set(true);
        this.form.reset();
      },
      error: (e) => {
        this.cargando.set(false);
        if (e.status !== 401) {
          this.error.set(e?.error?.mensaje ?? 'No se pudo cambiar la contraseña. Intenta de nuevo.');
        }
      },
    });
  }

  volver() {
    this.router.navigate(['/catalogo']);
  }
}