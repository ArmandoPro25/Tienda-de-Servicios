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
import { TipoFiltro, debeBloquearInsercion, sanitizarValor } from '../../compartido/validacion-entrada';

const LETRA = '[A-Za-zÁÉÍÓÚáéíóúÜüÑñ]';
const NOMBRE = new RegExp(`^${LETRA}+( ${LETRA}+)*$`);
const NOMBRE_PERSONA = new RegExp(`^${LETRA}+( ${LETRA}+){0,2}$`); // máximo 3 palabras, 1 espacio entre palabras
const TEXTO = new RegExp(`^[A-Za-zÁÉÍÓÚáéíóúÜüÑñ0-9.,#/&'-]+( [A-Za-zÁÉÍÓÚáéíóúÜüÑñ0-9.,#/&'-]+)*$`);
const NUMERO = /^[A-Za-z0-9]+([/-][A-Za-z0-9]+)*$/;
const CURP = /^[A-Z][AEIOU][A-Z]{2}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM][A-Z]{2}[BCDFGHJKLMNÑPQRSTVWXYZ]{3}[A-Z\d][0-9]$/;
const RFC = /^[A-ZÑ&]{3,4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[A-Z0-9]{3}$/;
const CORREO = /^(?!.*\.\.)[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const TELEFONO = /^\d{10}$/;
const CP = /^\d{5}$/;
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!-/:-@\[-`{-~])[!-~]{8,72}$/;

const MSG_NOMBRE = 'Solo letras, un espacio entre palabras (máx. 3 palabras)';
const MSG_SOLO_LETRAS = 'Solo letras y un espacio entre palabras';
const MSG_TEXTO = 'Caracteres no permitidos o espacios inválidos';

const EDAD_MINIMA = 18;

function hoyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const fechaNacimientoValida: ValidatorFn = (c: AbstractControl) => {
  const v = c.value as string;
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { fecha: true };
  const [a, m, d] = v.split('-').map(Number);
  if (!a || !m || !d) return { fecha: true };
  if (a < 1900) return { fecha1900: true };
  const nacimiento = new Date(a, m - 1, d);
  if (nacimiento.getFullYear() !== a || nacimiento.getMonth() !== m - 1 || nacimiento.getDate() !== d) {
    return { fecha: true };
  }
  const hoy = new Date();
  if (nacimiento > hoy) return { futura: true };
  let edad = hoy.getFullYear() - a;
  const yaCumplio = hoy.getMonth() > m - 1 || (hoy.getMonth() === m - 1 && hoy.getDate() >= d);
  if (!yaCumplio) edad--;
  return edad >= EDAD_MINIMA ? null : { menor: true };
};

const coincide: ValidatorFn = (c: AbstractControl) =>
  c.parent && c.value !== c.parent.get('password')?.value ? { coincide: true } : null;

export interface OpcionCampo {
  etiqueta: string;
  valor: string;
}

export interface Campo {
  nombre: string;
  etiqueta: string;
  tipo?: 'text' | 'date' | 'password';
  filtro?: TipoFiltro;
  opciones?: (string | OpcionCampo)[];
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
  { nombre: 'nombre', etiqueta: 'Nombre', filtro: 'soloLetrasPersona', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30, autocomplete: 'given-name' },
  { nombre: 'segundoNombre', etiqueta: 'Segundo nombre (opcional)', opcional: true, filtro: 'soloLetrasPersona', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30 },
  { nombre: 'apellidoPaterno', etiqueta: 'Apellido paterno', filtro: 'soloLetrasPersona', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30, autocomplete: 'family-name' },
  { nombre: 'apellidoMaterno', etiqueta: 'Apellido materno', filtro: 'soloLetrasPersona', patron: NOMBRE_PERSONA, msg: MSG_NOMBRE, longMin: 2, longMax: 30 },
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
  { nombre: 'nacionalidad', etiqueta: 'Nacionalidad', filtro: 'soloLetras', patron: NOMBRE, msg: MSG_SOLO_LETRAS, longMin: 2, longMax: 50, valor: 'Mexicana' },
  { nombre: 'estadoCivil', etiqueta: 'Estado civil', opciones: ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Unión libre'] },
  { nombre: 'curp', etiqueta: 'CURP', filtro: 'curp', patron: CURP, msg: 'Formato de CURP no válido (18 caracteres)', longMin: 18, longMax: 18, mayusculas: true, contador: false },
  { nombre: 'rfc', etiqueta: 'RFC', filtro: 'rfc', patron: RFC, msg: 'Formato de RFC no válido (12 o 13 caracteres)', longMin: 12, longMax: 13, mayusculas: true, contador: false },
];

const CONTACTO: Campo[] = [
  { nombre: 'correo', etiqueta: 'Correo electrónico', filtro: 'correo', patron: CORREO, msg: 'Correo no válido (sin espacios ni caracteres especiales)', longMax: 100, autocomplete: 'email', inputmode: 'email', ayuda: 'Será tu usuario para iniciar sesión' },
  { nombre: 'telefonoMovil', etiqueta: 'Teléfono móvil', filtro: 'digitos', patron: TELEFONO, msg: 'Debe tener exactamente 10 dígitos', longMin: 10, longMax: 10, autocomplete: 'tel', inputmode: 'numeric', contador: false },
  { nombre: 'telefonoAlternativo', etiqueta: 'Teléfono alternativo (opcional)', opcional: true, filtro: 'digitos', patron: TELEFONO, msg: 'Debe tener exactamente 10 dígitos', longMin: 10, longMax: 10, inputmode: 'numeric', contador: false },
];

const DOMICILIO: Campo[] = [
  { nombre: 'calle', etiqueta: 'Calle', filtro: 'textoDireccion', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  { nombre: 'numeroExterior', etiqueta: 'Número exterior', filtro: 'numeroDomicilio', patron: NUMERO, msg: 'Ej. 10, 10-A, S/N', longMax: 10 },
  { nombre: 'numeroInterior', etiqueta: 'Número interior (opcional)', opcional: true, filtro: 'numeroDomicilio', patron: NUMERO, msg: 'Ej. 4, 4-B', longMax: 10 },
  { nombre: 'colonia', etiqueta: 'Colonia', filtro: 'textoDireccion', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  { nombre: 'municipio', etiqueta: 'Municipio', filtro: 'soloLetras', patron: NOMBRE, msg: MSG_SOLO_LETRAS, longMin: 2, longMax: 100 },
  { nombre: 'estado', etiqueta: 'Estado', filtro: 'soloLetras', patron: NOMBRE, msg: MSG_SOLO_LETRAS, longMin: 2, longMax: 50 },
  { nombre: 'pais', etiqueta: 'País', filtro: 'soloLetras', patron: NOMBRE, msg: MSG_SOLO_LETRAS, longMin: 2, longMax: 50, valor: 'México' },
  { nombre: 'codigoPostal', etiqueta: 'Código postal', filtro: 'digitos', patron: CP, msg: 'Debe tener exactamente 5 dígitos', longMin: 5, longMax: 5, inputmode: 'numeric', contador: false },
];

const OCUPACIONES: string[] = [
  'Empleado del sector privado',
  'Servidor público',
  'Profesionista independiente',
  'Comerciante o empresario',
  'Ingeniero en sistemas y TI',
  'Médico y profesional de la salud',
  'Docente y académico',
  'Contador y finanzas',
  'Abogado y servicios jurídicos',
  'Arquitecto y constructor',
  'Técnico especializado',
  'Estudiante universitario',
  'Jubilado o pensionado',
  'Administrador de empresas',
  'Consultor de negocios',
  'Diseñador y comunicólogo',
  'Otra profesión',
];

const RANGOS_INGRESO: OpcionCampo[] = [
  { etiqueta: 'Menor a $5,000 MXN', valor: '2500' },
  { etiqueta: 'De $5,000 a $10,000 MXN', valor: '7500' },
  { etiqueta: 'De $10,000 a $15,000 MXN', valor: '12500' },
  { etiqueta: 'De $15,000 a $20,000 MXN', valor: '17500' },
  { etiqueta: 'De $20,000 a $25,000 MXN', valor: '22500' },
  { etiqueta: 'De $25,000 a $30,000 MXN', valor: '27500' },
  { etiqueta: 'Mayor a $30,000 MXN', valor: '35000' },
];

const LABORAL: Campo[] = [
  { nombre: 'ocupacion', etiqueta: 'Ocupación', opciones: OCUPACIONES },
  { nombre: 'empresa', etiqueta: 'Empresa', filtro: 'textoDireccion', patron: TEXTO, msg: MSG_TEXTO, longMin: 2, longMax: 100 },
  {
    nombre: 'ingresoMensual',
    etiqueta: 'Ingreso mensual (MXN)',
    opciones: RANGOS_INGRESO,
  },
];

const ACCESO: Campo[] = [
  {
    nombre: 'password',
    etiqueta: 'Contraseña',
    tipo: 'password',
    filtro: 'password',
    patron: PASSWORD,
    msg: 'Mínimo 8 caracteres con mayúscula, minúscula, número y carácter especial, sin espacios ni emojis',
    longMin: 8,
    longMax: 72,
    autocomplete: 'new-password',
    contador: false,
  },
  {
    nombre: 'confirmar',
    etiqueta: 'Confirmar contraseña',
    tipo: 'password',
    filtro: 'password',
    longMax: 72,
    autocomplete: 'new-password',
    contador: false,
  },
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
  verPassword = signal<Record<string, boolean>>({});

  constructor() {
    const pass = this.form.controls.acceso.controls['password'];
    const conf = this.form.controls.acceso.controls['confirmar'];
    pass.valueChanges.subscribe(() => conf.updateValueAndValidity());
  }

  ctl(grupo: Grupo, c: Campo): FormControl<any> {
    return grupo.controls[c.nombre];
  }

  valorOpcion(opcion: string | OpcionCampo): string {
    return typeof opcion === 'string' ? opcion : opcion.valor;
  }

  etiquetaOpcion(opcion: string | OpcionCampo): string {
    return typeof opcion === 'string' ? opcion : opcion.etiqueta;
  }

  tipoInput(c: Campo): string {
    if (c.tipo === 'password') {
      return this.verPassword()[c.nombre] ? 'text' : 'password';
    }
    return c.tipo ?? 'text';
  }

  alternarPassword(nombre: string) {
    this.verPassword.update((m) => ({ ...m, [nombre]: !m[nombre] }));
  }

  enBeforeInput(evento: InputEvent, c: Campo) {
    if (!c.filtro || evento.isComposing || evento.inputType !== 'insertText' || !evento.data) {
      return;
    }
    const input = evento.target as HTMLInputElement;
    const inicio = input.selectionStart ?? input.value.length;
    const fin = input.selectionEnd ?? input.value.length;

    if (debeBloquearInsercion(input.value, inicio, fin, evento.data, c.filtro, c.longMax)) {
      evento.preventDefault();
    }
  }

  enInput(evento: Event, grupo: Grupo, c: Campo) {
    if (!c.filtro) return;
    const inputEvent = evento as InputEvent;
    if (inputEvent.isComposing) return;

    const input = evento.target as HTMLInputElement;
    const esPegado = inputEvent.inputType === 'insertFromPaste' || inputEvent.inputType === 'insertFromDrop';
    this.aplicarSanitizacion(input, this.ctl(grupo, c), c, esPegado);
  }

  enCompositionEnd(evento: CompositionEvent, grupo: Grupo, c: Campo) {
    if (!c.filtro) return;
    const input = evento.target as HTMLInputElement;
    this.aplicarSanitizacion(input, this.ctl(grupo, c), c, false);
  }

  enBlur(evento: FocusEvent, grupo: Grupo, c: Campo) {
    if (!c.filtro) return;
    const input = evento.target as HTMLInputElement;
    this.aplicarSanitizacion(input, this.ctl(grupo, c), c, true);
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
    this.sanitizarTodo();
    if (paso.invalid) {
      paso.markAllAsTouched();
      return;
    }
    stepper.next();
  }

  enviar() {
    this.sanitizarTodo();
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

  private aplicarSanitizacion(
    input: HTMLInputElement,
    control: FormControl<any>,
    c: Campo,
    enBlur: boolean
  ) {
    if (!c.filtro) return;
    const valorOriginal = input.value;
    const pos = input.selectionStart ?? valorOriginal.length;
    const limpio = sanitizarValor(valorOriginal, c.filtro, c.longMax, enBlur);

    if (limpio !== valorOriginal) {
      const prefijoLimpio = sanitizarValor(valorOriginal.slice(0, pos), c.filtro, c.longMax, false);
      const nuevaPos = Math.min(prefijoLimpio.length, limpio.length);
      input.value = limpio;
      control.setValue(limpio);
      if (!enBlur && document.activeElement === input) {
        try {
          input.setSelectionRange(nuevaPos, nuevaPos);
        } catch {
          // Algunos tipos de input no admiten setSelectionRange
        }
      }
    } else if (control.value !== limpio) {
      control.setValue(limpio);
    }
  }

  private sanitizarTodo() {
    this.sanitizarGrupo(this.form.controls.personal, PERSONAL);
    this.sanitizarGrupo(this.form.controls.paso2.controls.contacto, CONTACTO);
    this.sanitizarGrupo(this.form.controls.paso2.controls.domicilio, DOMICILIO);
    this.sanitizarGrupo(this.form.controls.laboral, LABORAL);
    this.sanitizarGrupo(this.form.controls.acceso, ACCESO);
  }

  private sanitizarGrupo(grupo: Grupo, campos: Campo[]) {
    for (const c of campos) {
      if (!c.filtro) continue;
      const control = grupo.controls[c.nombre];
      if (typeof control.value === 'string') {
        const limpio = sanitizarValor(control.value, c.filtro, c.longMax, true);
        if (limpio !== control.value) {
          control.setValue(limpio);
        }
      }
    }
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
