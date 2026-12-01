import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

@Injectable({ providedIn: 'root' })
export class RecuperarApi {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  recuperar(datos: { correo: string; codigo: string; passwordNueva: string }): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.url}/auth/recuperar`, datos);
  }
}