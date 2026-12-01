import { Component, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { UsuarioApi } from '../../servicios/usuario-api';
import { MostrarError } from '../../compartido/mostrar-error';

const NOMBRE = /^\p{L}+( \p{L}+)*$/u;
const NOMBRE_PERSONA = /^\p{L}+( \p{L}+){0,2}$/u; // máximo 3 palabras
const TEXTO = /^[\p{L}\d.,#/&'-]+( [\p{L}\d.,#/&'-]+)*$/u;
const NUMERO = /^[A-Za-z0-9]+([/-][A-Za-z0-9]+)*$/;
const CURP = /^[A-Z][AEIOU][A-Z]{2}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM][A-Z]{2}[BCDFGHJKLMNÑPQRSTVWXYZ]{3}[A-Z\d][0-9]$/i;
const RFC = /^[A-ZÑ&]{3,4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[A-Z0-9]{3}$/i;
const CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const TELEFONO = /^\d{10}$/;
const CP = /^\d{5}$/;
const DINERO = /^\d{1,10}(\.\d{1,2})?$/; // máximo 10 enteros y 2 decimales
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!-/:-@\[-`{-~])[!-~]{8,72}$/;

const MSG_NOMBRE = 'Solo letras, máximo 3 palabras y 30 caracteres';
const MSG_TEXTO = 'Contiene caracteres no permitidos (sin espacios al inicio, al final ni dobles)';

const EDAD_MINIMA = 18;

function hoyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const fechaNacimientoValida: ValidatorFn = (c: AbstractControl) => {
  const v = c.value as string;
  if (!v) return null;
  const [a, m, d] = v.split('-').map(Number);
  if (!a || !m || !d) return { fecha: true };
  if (a < 1900) return { fecha1900: true };
  const hoy = new Date();
  const nacimiento = new Date(a, m - 1, d);
  if (nacimiento > hoy) return { futura: true };
  let edad = hoy.getFullYear() - a;
  const yaCumplio = hoy.getMonth() > m - 1 || (hoy.getMonth() === m - 1 && hoy.getDate() >= d);
  if (!yaCumplio) edad--;
  return edad >= EDAD_MINIMA ? null : { menor: true };
};

const coincide: ValidatorFn = (c: AbstractControl) =>
  c.parent && c.value !== c.parent.get('password')?.value ? { coincide: true } : null;

export interface Campo {
  nombre: string;
  etiqueta: string;
  tipo?: 'text' | 'date' | 'password';
  opciones?: string[];
  opcional?: boolean;
  longMin?: number;
  longMax?: number;
  valorMin?: number;
  patron?: RegExp;
  msg?: string;
  mensajes?: Record<string, string>;
  extra?: ValidatorFn[];
  mayusculas?: boolean;
  ayuda?: string;
  autocomplete?: string;
  inputmode?: string;
  contador?: boolean;
  atributoMin?: string;
  atributoMax?: string;
  valor?: string;
}

type Grupo = FormGroup<Record<string, FormControl<any>>>;

const PERSONAL: Campo[] = [
  { nombre: 'nombre', etiqueta: 'Nombre', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30, autocomplete: 'given-name' },
  { nombre: 'segundoNombre', etiqueta: 'Segundo nombre (opcional)', opcional: true, patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30 },
  { nombre: 'apellidoPaterno', etiqueta: 'Apellido paterno', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30, autocomplete: 'family-name' },
  { nombre: 'apellidoMaterno', etiqueta: 'Apellido materno', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30 },
  {
    nombre: 'fechaNacimiento',
    etiqueta: 'Fecha de nacimiento',
    tipo: 'date',
    ayuda: 'Debes ser mayor de edad',
    autocomplete: 'bday',
    extra: [fechaNacimientoValida],
    mensajes: {
      menor: `Debes tener al menos ${EDAD_MINIMA} años cumplidos`,
      futura: 'La fecha no puede ser futura',
      fecha1900: 'El año mínimo es 1900',
      fecha: 'Fecha no válida',
    },
    atributoMin: '1900-01-01',
    atributoMax: hoyLocal(),
  },
  { nombre: 'sexo', etiqueta: 'Sexo', opciones: ['Masculino', 'Femenino', 'Otro'] },
  { nombre: 'nacionalidad', etiqueta: 'Nacionalidad', patron: NOMBRE, msg: 'Solo letras', longMin: 2, longMax: 50, valor: 'Mexicana' },
  { nombre: 'estadoCivil', etiqueta: 'Estado civil', opciones: ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Unión libre'] },
  { nombre: 'curp', etiqueta: 'CURP', patron: CURP, msg: 'Formato de CURP no válido (18 caracteres)', longMin: 18, longMax: 18, mayusculas: true, contador: false },
  { nombre: 'rfc', etiqueta: 'RFC', patron: RFC, msg: 'Formato de RFC no válido (12 o 13 caracteres)', longMin: 12, longMax: 13, mayusculas: true, contador: false },
];

const CONTACTO: Campo[] = [
  { nombre: 'correo', etiqueta: 'Correo electrónico', patron: CORREO, msg: 'Correo no válido (sin espacios)', longMax: 100, autocomplete: 'email', inputmode: 'email', ayuda: 'Será tu usuario para iniciar sesión' },
  { nombre: 'telefonoMovil', etiqueta: 'Teléfono móvil', patron: TELEFONO, msg: 'Debe tener exactamente 10 dígitos', longMax: 10, autocomplete: 'tel', inputmode: 'numeric', contador: false },
  { nombre: 'telefonoAlternativo', etiqueta: 'Teléfono alternativo (opcional)', opcional: true, patron: TELEFONO, msg: 'Debe tener exactamente 10 dígitos', longMax: 10, inputmode: 'numeric', contador: false },
];

const DOMICILIO: Campo[] = [
  { nombre: 'calle', etiqueta: 'Calle', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  { nombre: 'numeroExterior', etiqueta: 'Número exterior', patron: NUMERO, msg: 'Ej. 10, 10-A, S/N', longMax: 10 },
  { nombre: 'numeroInterior', etiqueta: 'Número interior (opcional)', opcional: true, patron: NUMERO, msg: 'Ej. 4, 4-B', longMax: 10 },
  { nombre: 'colonia', etiqueta: 'Colonia', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  { nombre: 'municipio', etiqueta: 'Municipio', patron: NOMBRE, msg: 'Solo letras', longMin: 2, longMax: 100 },
  { nombre: 'estado', etiqueta: 'Estado', patron: NOMBRE, msg: 'Solo letras', longMin: 2, longMax: 50 },
  { nombre: 'pais', etiqueta: 'País', patron: NOMBRE, msg: 'Solo letras', longMin: 2, longMax: 50, valor: 'México' },
  { nombre: 'codigoPostal', etiqueta: 'Código postal', patron: CP, msg: 'Debe tener exactamente 5 dígitos', longMax: 5, inputmode: 'numeric', contador: false },
];

const LABORAL: Campo[] = [
  { nombre: 'ocupacion', etiqueta: 'Ocupación', patron: NOMBRE, msg: 'Solo letras', longMin: 2, longMax: 80 },
  { nombre: 'empresa', etiqueta: 'Empresa', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  {
    nombre: 'ingresoMensual',
    etiqueta: 'Ingreso mensual (MXN)',
    patron: DINERO,
    msg: 'Máximo 10 enteros y 2 decimales (ej. 15000.50)',
    longMax: 13,
    valorMin: 0.01,
    inputmode: 'decimal',
    contador: false,
  },
];

const ACCESO: Campo[] = [
  {
    nombre: 'password',
    etiqueta: 'Contraseña',
    tipo: 'password',
    patron: PASSWORD,
    msg: 'Mínimo 8 caracteres con mayúscula, minúscula, número y carácter especial, sin espacios',
    longMin: 8,
    longMax: 72,
    autocomplete: 'new-password',
    contador: false,
  },
  { nombre: 'confirmar', etiqueta: 'Confirmar contraseña', tipo: 'password', longMax: 72, autocomplete: 'new-password', contador: false },
];

function crearGrupo(campos: Campo[]): Grupo {
  const grupo: Grupo = new FormGroup<Record<string, FormControl<any>>>({});
  for (const c of campos) {
    const v: ValidatorFn[] = [];
    if (!c.opcional) v.push(Validators.required);
    if (c.longMin) v.push(Validators.minLength(c.longMin));
    if (c.longMax) v.push(Validators.maxLength(c.longMax));
    if (c.valorMin !== undefined) v.push(Validators.min(c.valorMin));
    if (c.patron) v.push(Validators.pattern(c.patron));
    if (c.extra) v.push(...c.extra);
    if (c.nombre === 'confirmar') v.push(coincide);
    grupo.addControl(c.nombre, new FormControl<any>(c.valor ?? '', { nonNullable: true, validators: v }));
  }
  return grupo;
}

@Component({
  selector: 'app-registro',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatStepperModule,
    MatProgressBarModule,
  ],
  providers: [{ provide: ErrorStateMatcher, useClass: MostrarError }],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {
  private api = inject(UsuarioApi);
  private router = inject(Router);

  readonly personal = PERSONAL;
  readonly contacto = CONTACTO;
  readonly domicilio = DOMICILIO;
  readonly laboral = LABORAL;
  readonly acceso = ACCESO;

  form = new FormGroup({
    personal: crearGrupo(PERSONAL),
    paso2: new FormGroup({
      contacto: crearGrupo(CONTACTO),
      domicilio: crearGrupo(DOMICILIO),
    }),
    laboral: crearGrupo(LABORAL),
    acceso: crearGrupo(ACCESO),
  });

  cargando = signal(false);
  creado = signal(false);
  error = signal('');
  detalles = signal<string[]>([]);

  constructor() {
    const pass = this.form.controls.acceso.controls['password'];
    const conf = this.form.controls.acceso.controls['confirmar'];
    pass.valueChanges.subscribe(() => conf.updateValueAndValidity());
  }

  ctl(grupo: Grupo, c: Campo): FormControl<any> {
    return grupo.controls[c.nombre];
  }

  mensajeError(control: AbstractControl, c: Campo): string {
    for (const [clave, texto] of Object.entries(c.mensajes ?? {})) {
      if (control.hasError(clave)) return texto;
    }
    if (control.hasError('required')) return 'Este campo es obligatorio';
    if (control.hasError('coincide')) return 'Las contraseñas no coinciden';
    if (control.hasError('pattern')) return c.msg ?? 'Formato no válido';
    if (control.hasError('minlength')) return `Mínimo ${c.longMin} caracteres`;
    if (control.hasError('maxlength')) return `Máximo ${c.longMax} caracteres`;
    if (control.hasError('min')) return 'Debe ser mayor a cero';
    return 'Valor no válido';
  }

  siguiente(paso: AbstractControl, stepper: MatStepper) {
    if (paso.invalid) {
      paso.markAllAsTouched();
      return;
    }
    stepper.next();
  }

  enviar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const cuerpo: Record<string, any> = {
      ...this.limpiar({ ...v.personal, ...v.paso2.contacto, ...v.laboral }),
      password: v.acceso['password'],
      domicilio: this.limpiar(v.paso2.domicilio),
    };
    cuerpo['curp'] = String(cuerpo['curp']).toUpperCase();
    cuerpo['rfc'] = String(cuerpo['rfc']).toUpperCase();
    cuerpo['correo'] = String(cuerpo['correo']).toLowerCase();
    cuerpo['ingresoMensual'] = Number(cuerpo['ingresoMensual']);

    this.cargando.set(true);
    this.error.set('');
    this.detalles.set([]);

    this.api.registrar(cuerpo).subscribe({
      next: () => {
        this.cargando.set(false);
        this.creado.set(true);
      },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(e?.error?.mensaje ?? 'No se pudo crear la cuenta. Intenta de nuevo.');
        const errores = e?.error?.errores;
        if (errores && typeof errores === 'object') {
          this.detalles.set(Object.values(errores).map((x) => String(x)));
        }
      },
    });
  }

  irLogin() {
    this.router.navigate(['/login']);
  }

  private limpiar(obj: Record<string, any>): Record<string, any> {
    const r: Record<string, any> = {};
    for (const [k, valor] of Object.entries(obj)) {
      const v = typeof valor === 'string' ? valor.trim() : valor;
      if (v !== '' && v !== null && v !== undefined) r[k] = v;
    }
    return r;
  }
}