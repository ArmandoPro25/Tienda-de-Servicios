import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiResponse<T> {
  timestamp: string;
  status: number;
  mensaje: string;
  datos: T;
  errores?: Record<string, unknown>;
}

export type EstadoLogin = 'REQUIERE_2FA' | 'REQUIERE_CONFIGURACION_2FA';

export interface LoginResponse {
  estado: EstadoLogin;
  tokenTemporal: string;
}

export interface Configuracion2fa {
  secreto: string;
  uriOtpAuth: string;
}

export interface AccesoResponse {
  token: string;
  expiraEn: number;
  plataforma: string;
}

const CLAVE_TOKEN = 'tienda_token';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly base = `${environment.apiUrl}/auth`;

  // Token temporal del paso 1 (solo vive en memoria)
  private tokenTemporal = '';

  readonly autenticado = signal<boolean>(!!this.token());

  constructor(private http: HttpClient) {}

  token(): string | null {
    try {
      return sessionStorage.getItem(CLAVE_TOKEN);
    } catch {
      return null;
    }
  }

  login(correo: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${this.base}/login`, { correo, password })
      .pipe(
        map((r) => r.datos),
        tap((d) => (this.tokenTemporal = d.tokenTemporal))
      );
  }

  configurar2fa(): Observable<Configuracion2fa> {
    return this.http
      .post<ApiResponse<Configuracion2fa>>(`${this.base}/2fa/configurar`, {}, { headers: this.cabeceraTemporal() })
      .pipe(map((r) => r.datos));
  }

  verificar2fa(codigo: string, cerrarSesionAnterior = false): Observable<AccesoResponse> {
    return this.http
      .post<ApiResponse<AccesoResponse>>(
        `${this.base}/2fa/verificar`,
        { codigo, plataforma: 'WEB', cerrarSesionAnterior },
        { headers: this.cabeceraTemporal() }
      )
      .pipe(
        map((r) => r.datos),
        tap((acceso) => {
          try {
            sessionStorage.setItem(CLAVE_TOKEN, acceso.token);
          } catch {}
          this.tokenTemporal = '';
          this.autenticado.set(true);
        })
      );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.base}/logout`, {}).pipe(tap(() => this.limpiarSesion()));
  }

  limpiarSesion(): void {
    try {
      sessionStorage.removeItem(CLAVE_TOKEN);
    } catch {}
    this.tokenTemporal = '';
    this.autenticado.set(false);
  }

  private cabeceraTemporal(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.tokenTemporal}` });
  }
}