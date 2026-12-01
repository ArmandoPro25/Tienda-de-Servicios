import { describe, expect, it } from 'vitest';
import { debeBloquearInsercion, sanitizarValor } from './validacion-entrada';

describe('validacion-entrada', () => {
  it('bloquea números, emojis, símbolos y espacios inválidos en nombres', () => {
    expect(debeBloquearInsercion('Juan', 4, 4, '5', 'soloLetrasPersona', 30)).toBe(true);
    expect(debeBloquearInsercion('Juan', 4, 4, '@', 'soloLetrasPersona', 30)).toBe(true);
    expect(debeBloquearInsercion('Juan', 4, 4, '😀', 'soloLetrasPersona', 30)).toBe(true);
    expect(debeBloquearInsercion('', 0, 0, ' ', 'soloLetrasPersona', 30)).toBe(true);
    expect(debeBloquearInsercion('Juan ', 5, 5, ' ', 'soloLetrasPersona', 30)).toBe(true);
    expect(debeBloquearInsercion('Juan Carlos Pérez', 17, 17, ' ', 'soloLetrasPersona', 30)).toBe(true);

    // Letras con acento y un solo espacio entre palabras sí están permitidos
    expect(debeBloquearInsercion('Juan', 4, 4, ' ', 'soloLetrasPersona', 30)).toBe(false);
    expect(debeBloquearInsercion('Jos', 3, 3, 'é', 'soloLetrasPersona', 30)).toBe(false);
    expect(debeBloquearInsercion('Pe', 2, 2, 'ñ', 'soloLetrasPersona', 30)).toBe(false);
  });

  it('sanitiza pegados sucios en nombres y elimina espacios al inicio, dobles y al final', () => {
    expect(sanitizarValor('  Juan123   Pérez😀!!  ', 'soloLetrasPersona', 30, true)).toBe('Juan Pérez');
    expect(sanitizarValor('  Ana   María   José   Extra ', 'soloLetrasPersona', 30, true)).toBe('Ana María José');
    expect(sanitizarValor('San   Luis   Potosí123!!', 'soloLetras', 50, true)).toBe('San Luis Potosí');
  });

  it('sanitiza dígitos, dinero, CURP, RFC, correo y contraseña correctamente', () => {
    expect(sanitizarValor('55-1234 5678abc😀', 'digitos', 10, true)).toBe('5512345678');
    expect(sanitizarValor('$15,000.567abc', 'dinero', 13, true)).toBe('15000.56');
    expect(sanitizarValor('1500.', 'dinero', 13, true)).toBe('1500');
    expect(sanitizarValor('gode561231gr8!@# ', 'curp', 18, true)).toBe('GODE561231GR8');
    expect(sanitizarValor('xa&x010101000! ', 'rfc', 13, true)).toBe('XA&X010101000');
    expect(sanitizarValor(' Usuario..Prueba@Correo.COM 😀 ', 'correo', 100, true)).toBe('usuario.prueba@correo.com');
    expect(sanitizarValor('Clave 123!😀á', 'password', 72, true)).toBe('Clave123!');
  });

  it('sanitiza direcciones y números de domicilio', () => {
    expect(sanitizarValor('  Av.   Reforma #123😀!!  ', 'textoDireccion', 100, true)).toBe('Av. Reforma #123');
    expect(sanitizarValor('--10--A/ ', 'numeroDomicilio', 10, true)).toBe('10-A');
  });
});
