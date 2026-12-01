import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

@Injectable({ providedIn: 'root' })
export class UsuarioApi {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  registrar(datos: object): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.base}/clientes`, datos);
  }

  cambiarPassword(passwordActual: string, passwordNueva: string): Observable<ApiResponse<null>> {
    return this.http.put<ApiResponse<null>>(`${this.base}/usuarios/password`, { passwordActual, passwordNueva });
  }
}