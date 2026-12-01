import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

export interface DomicilioPerfil {
  calle: string;
  numeroExterior: string;
  numeroInterior: string | null;
  colonia: string;
  municipio: string;
  estado: string;
  codigoPostal: string;
  pais: string;
}

export interface CuentaPerfil {
  numeroCuenta: string;
  saldo: number;
  estatus: string;
}

export interface PerfilCliente {
  id: number;
  nombre: string;
  segundoNombre: string | null;
  apellidoPaterno: string;
  apellidoMaterno: string;
  fechaNacimiento: string;
  curp: string;
  rfc: string;
  sexo: string;
  nacionalidad: string;
  estadoCivil: string;
  correo: string;
  telefonoMovil: string;
  telefonoAlternativo: string | null;
  ocupacion: string;
  empresa: string;
  ingresoMensual: number;
  domicilio: DomicilioPerfil;
  activo: boolean;
  fechaCreacion: string;
  cuentas: CuentaPerfil[];
}

@Injectable({ providedIn: 'root' })
export class PerfilApi {
  private http = inject(HttpClient);

  consultar(): Observable<PerfilCliente> {
    return this.http
      .post<ApiResponse<PerfilCliente>>(`${environment.apiUrl}/perfil`, {})
      .pipe(map((r) => r.datos));
  }
}