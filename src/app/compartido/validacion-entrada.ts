export type TipoFiltro =
  | 'soloLetrasPersona'
  | 'soloLetras'
  | 'textoDireccion'
  | 'numeroDomicilio'
  | 'curp'
  | 'rfc'
  | 'correo'
  | 'digitos'
  | 'dinero'
  | 'password';

const SOLO_LETRAS_PERMITIDAS = /[^A-Za-zÁÉÍÓÚáéíóúÜüÑñ ]/g;
const TEXTO_DIRECCION_PERMITIDO = /[^A-Za-zÁÉÍÓÚáéíóúÜüÑñ0-9.,#/&' -]/g;
const NUMERO_DOMICILIO_PERMITIDO = /[^A-Za-z0-9/-]/g;
const CURP_PERMITIDO = /[^A-ZÑ0-9]/g;
const RFC_PERMITIDO = /[^A-ZÑ&0-9]/g;
const CORREO_PERMITIDO = /[^A-Za-z0-9._%+-@]/g;
const SOLO_DIGITOS = /\D/g;
const SOLO_ASCII_SIN_ESPACIOS = /[^\x21-\x7E]/g;

/**
 * Sanitiza el valor de un campo según su tipo de filtro.
 * - Elimina caracteres no permitidos (números en nombres, símbolos, emojis, caracteres de control).
 * - Evita espacios al inicio y colapsa espacios múltiples a un solo espacio.
 * - Si `enBlur` es true, también elimina espacios/separadores sobrantes al final.
 */
export function sanitizarValor(
  valor: string,
  filtro: TipoFiltro,
  longMax?: number,
  enBlur = false
): string {
  let s = (valor ?? '').normalize('NFC');

  switch (filtro) {
    case 'soloLetrasPersona':
      s = limpiarEspacios(s.replace(/\s+/g, ' ').replace(SOLO_LETRAS_PERMITIDAS, ''), enBlur, 3);
      break;

    case 'soloLetras':
      s = limpiarEspacios(s.replace(/\s+/g, ' ').replace(SOLO_LETRAS_PERMITIDAS, ''), enBlur);
      break;

    case 'textoDireccion':
      s = limpiarEspacios(s.replace(/\s+/g, ' ').replace(TEXTO_DIRECCION_PERMITIDO, ''), enBlur);
      break;

    case 'numeroDomicilio':
      s = s
        .replace(NUMERO_DOMICILIO_PERMITIDO, '')
        .replace(/^[/-]+/, '')
        .replace(/([/-])[/-]+/g, '$1');
      if (enBlur) {
        s = s.replace(/[/-]+$/, '');
      }
      break;

    case 'curp':
      s = s.toUpperCase().replace(CURP_PERMITIDO, '');
      break;

    case 'rfc':
      s = s.toUpperCase().replace(RFC_PERMITIDO, '');
      break;

    case 'correo':
      s = sanitizarCorreo(s);
      break;

    case 'digitos':
      s = s.replace(SOLO_DIGITOS, '');
      break;

    case 'dinero':
      s = sanitizarDinero(s, enBlur);
      break;

    case 'password':
      s = s.replace(SOLO_ASCII_SIN_ESPACIOS, '');
      break;
  }

  if (longMax && s.length > longMax) {
    s = s.slice(0, longMax);
    if (enBlur && (filtro === 'soloLetrasPersona' || filtro === 'soloLetras' || filtro === 'textoDireccion')) {
      s = s.replace(/ +$/, '');
    }
  }

  return s;
}

/**
 * Determina si una inserción directa de texto (tecleo sin composición IME) debe bloquearse antes de entrar al input.
 */
export function debeBloquearInsercion(
  valorActual: string,
  inicioSeleccion: number,
  finSeleccion: number,
  textoInsertado: string,
  filtro: TipoFiltro,
  longMax?: number
): boolean {
  if (!textoInsertado) return false;

  const candidato =
    valorActual.slice(0, inicioSeleccion) + textoInsertado + valorActual.slice(finSeleccion);

  const sanitizado = sanitizarValor(candidato, filtro, longMax, false);

  // Para campos con conversión automática de caja (CURP, RFC, correo), comparamos sin sensibilidad a mayúsculas
  if (filtro === 'curp' || filtro === 'rfc' || filtro === 'correo') {
    const esperado = filtro === 'correo' ? candidato.toLowerCase() : candidato.toUpperCase();
    return sanitizado !== esperado;
  }

  return sanitizado !== candidato.normalize('NFC');
}

function limpiarEspacios(texto: string, enBlur: boolean, maxPalabras?: number): string {
  let s = texto.replace(/ {2,}/g, ' ').replace(/^ +/, '');
  if (maxPalabras) {
    const partes = s.split(' ');
    if (partes.length > maxPalabras) {
      s = partes.slice(0, maxPalabras).join(' ');
    }
  }
  if (enBlur) {
    s = s.replace(/ +$/, '');
  }
  return s;
}

function sanitizarCorreo(valor: string): string {
  let s = valor.toLowerCase().replace(CORREO_PERMITIDO, '');
  const primerArroba = s.indexOf('@');
  if (primerArroba !== -1) {
    const antes = s.slice(0, primerArroba);
    const despues = s.slice(primerArroba + 1).replace(/@/g, '');
    s = `${antes}@${despues}`;
  }
  return s.replace(/^[.@]+/, '').replace(/\.{2,}/g, '.');
}

function sanitizarDinero(valor: string, enBlur: boolean): string {
  let s = valor.replace(/[^0-9.]/g, '').replace(/^\.+/, '');
  const punto = s.indexOf('.');
  if (punto !== -1) {
    const enteros = s.slice(0, punto).slice(0, 10);
    const decimales = s.slice(punto + 1).replace(/\./g, '').slice(0, 2);
    s = `${enteros}.${decimales}`;
  } else {
    s = s.slice(0, 10);
  }
  // Evita ceros redundantes al inicio como "0005" (conserva "0" y "0.xx")
  s = s.replace(/^0+(?=\d)/, '');
  if (enBlur) {
    s = s.replace(/\.$/, '');
  }
  return s;
}
