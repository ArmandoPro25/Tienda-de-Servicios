import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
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
  imagenReferenciaUrl?: string | null;
  logoUrl?: string | null;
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
  private cacheImagenes = new Map<number, Observable<string | null>>();
  private cacheLogos = new Map<number, Observable<string | null>>();

  consultar(filtro: FiltroCatalogo): Observable<CatalogoRespuesta> {
    return this.http.post<ApiResponse<CatalogoRespuesta>>(this.base, filtro).pipe(map((r) => r.datos));
  }

  categorias(): Observable<Categoria[]> {
    return this.http.post<ApiResponse<Categoria[]>>(`${this.base}/categorias`, {}).pipe(map((r) => r.datos));
  }

  imagenReferencia(idServicio: number, rutaRelativa?: string | null): Observable<string | null> {
    const url = rutaRelativa
      ? `${environment.apiUrl}${rutaRelativa}`
      : `${this.base}/servicios/${idServicio}/imagen-referencia`;
    return this.cargarBlob(this.cacheImagenes, idServicio, url);
  }

  logoServicio(idServicio: number, rutaRelativa?: string | null): Observable<string | null> {
    const url = rutaRelativa
      ? `${environment.apiUrl}${rutaRelativa}`
      : `${this.base}/servicios/${idServicio}/logo`;
    return this.cargarBlob(this.cacheLogos, idServicio, url);
  }

  private cargarBlob(
    cache: Map<number, Observable<string | null>>,
    idServicio: number,
    url: string
  ): Observable<string | null> {
    const existente = cache.get(idServicio);
    if (existente) return existente;

    const solicitud$ = this.http.get(url, { responseType: 'blob' }).pipe(
      map((blob) => (blob && blob.size > 0 ? URL.createObjectURL(blob) : null)),
      catchError((error) => {
        if (error?.status !== 404) {
          cache.delete(idServicio);
        }
        return of(null);
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    cache.set(idServicio, solicitud$);
    return solicitud$;
  }
}
