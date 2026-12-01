import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { RecuperarApi } from '../../servicios/recuperar-api';
import { MostrarError } from '../../compartido/mostrar-error';

const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[^\s\p{Extended_Pictographic}]{8,72}$/u;

function coinciden(c: AbstractControl): ValidationErrors | null {
  const a = c.get('passwordNueva')?.value;
  const b = c.get('confirmar')?.value;
  return a && b && a !== b ? { noCoinciden: true } : null;
}

@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressBarModule],
  templateUrl: './recuperar.html',
  styleUrl: './recuperar.css',
})
export class Recuperar {
  private fb = inject(FormBuilder);
  private api = inject(RecuperarApi);
  private router = inject(Router);
  private snack = inject(MatSnackBar);

  matcher = new MostrarError();
  cargando = signal(false);
  error = signal('');
  bloqueada = signal(false);
  verPassword = signal(false);

  form = this.fb.nonNullable.group(
    {
      correo: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
      passwordNueva: ['', [Validators.required, Validators.pattern(PASSWORD)]],
      confirmar: ['', [Validators.required]],
    },
    { validators: coinciden },
  );

  soloDigitos(): void {
    const c = this.form.controls.codigo;
    const limpio = c.value.replace(/\D/g, '').slice(0, 6);
    if (limpio !== c.value) c.setValue(limpio);
  }

  enviar(): void {
    this.error.set('');
    this.bloqueada.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { correo, codigo, passwordNueva } = this.form.getRawValue();
    this.cargando.set(true);
    this.api.recuperar({ correo: correo.trim().toLowerCase(), codigo, passwordNueva }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.snack.open('Contraseña restablecida. Ya puedes iniciar sesión.', 'OK', {
          duration: 5000,
          panelClass: 'aviso-tienda',
        });
        this.router.navigateByUrl('/login');
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.bloqueada.set(e.status === 423);
        this.form.controls.codigo.reset('');
        this.error.set(
          e.status === 0
            ? 'No se pudo conectar con el servidor. Intenta de nuevo.'
            : (e.error?.mensaje ?? 'No se pudo restablecer la contraseña.'),
        );
      },
    });
  }
}