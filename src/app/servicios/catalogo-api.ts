import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './auth';

export interface ProductoCatalogo {
  id: number;
  idServicio: number;
  idProducto: number;
  servicio: string;
  producto: string;
  descripcion: string | null;
  precio: number | null;
  idCategoria: number | null;
  categoria: string;
  tipoFront: number;
  requiereReferencia: boolean;
  disponible: boolean;
}

export interface CatalogoRespuesta {
  productos: ProductoCatalogo[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

export interface Categoria {
  idCategoria: number;
  nombre: string;
}

export interface FiltroCatalogo {
  pagina: number;
  tamano: number;
  busqueda: string;
  idCategoria: number;
}

@Injectable({ providedIn: 'root' })
export class CatalogoApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/catalogo`;

  consultar(filtro: FiltroCatalogo): Observable<CatalogoRespuesta> {
    return this.http.post<ApiResponse<CatalogoRespuesta>>(this.base, filtro).pipe(map((r) => r.datos));
  }

  categorias(): Observable<Categoria[]> {
    return this.http.post<ApiResponse<Categoria[]>>(`${this.base}/categorias`, {}).pipe(map((r) => r.datos));
  }
}