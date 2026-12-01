import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

export interface Compra {
  transaccionId: number;
  fecha: string;
  numeroCuenta: string;
  idServicio: number;
  idProducto: number;
  servicio: string;
  producto: string;
  telefono: string | null;
  referencia: string | null;
  monto: number;
  numAutorizacion: string | null;
  idTransaccionProveedor: string | null;
}

export interface HistorialRespuesta {
  compras: Compra[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

@Injectable({ providedIn: 'root' })
export class HistorialApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/ventas/historial`;

  consultar(pagina: number, tamano: number): Observable<HistorialRespuesta> {
    return this.http
      .post<ApiResponse<HistorialRespuesta>>(this.base, { pagina, tamano })
      .pipe(map((r) => r.datos));
  }

  detalle(transaccionId: number): Observable<Compra> {
    return this.http
      .post<ApiResponse<Compra>>(`${this.base}/detalle`, { transaccionId })
      .pipe(map((r) => r.datos));
  }
}