import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

export interface CuentaResumen {
  numeroCuenta: string;
  saldo: number;
  estatus: string;
}

export interface VentaPeticion {
  numeroCuenta: string;
  claveIdempotencia: string;
  idServicio: number;
  idProducto: number;
  codigo2fa: string;
  telefono?: string;
  referencia?: string;
  montoPago?: number;
}

export interface VentaRespuesta {
  transaccionId: number;
  claveIdempotencia: string;
  estado: 'PENDIENTE' | 'PROCESADA' | 'FALLIDA' | 'INCIERTA';
  numeroCuenta: string;
  idServicio: number;
  idProducto: number;
  monto: number;
  numAutorizacion: string | null;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class VentaApi {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  cuentas(): Observable<CuentaResumen[]> {
    return this.http
      .post<ApiResponse<CuentaResumen[]>>(`${this.base}/cuentas/mis-cuentas`, {})
      .pipe(map((r) => r.datos));
  }

  comprar(peticion: VentaPeticion): Observable<VentaRespuesta> {
    return this.http.post<ApiResponse<VentaRespuesta>>(`${this.base}/ventas`, peticion).pipe(map((r) => r.datos));
  }
}