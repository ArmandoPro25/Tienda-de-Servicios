import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

export type TipoNotificacion = 'EXITOSA' | 'RECHAZADA' | 'PENDIENTE';

export interface Notificacion {
  transaccionId: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  servicio: string | null;
  producto: string | null;
  monto: number;
  fecha: string;
}

export interface NotificacionesRespuesta {
  notificaciones: Notificacion[];
  pendientes: number;
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

@Injectable({ providedIn: 'root' })
export class NotificacionApi {
  private http = inject(HttpClient);

  consultar(pagina: number, tamano: number): Observable<NotificacionesRespuesta> {
    return this.http
      .post<ApiResponse<NotificacionesRespuesta>>(`${environment.apiUrl}/notificaciones`, { pagina, tamano })
      .pipe(map((r) => r.datos));
  }
}