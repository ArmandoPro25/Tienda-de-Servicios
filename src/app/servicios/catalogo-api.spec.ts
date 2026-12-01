import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

import { CatalogoApi } from './catalogo-api';
import { environment } from '../../environments/environment';

describe('CatalogoApi', () => {
  let service: CatalogoApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogoApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('descarga y cachea la imagen de referencia por idServicio', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:ref-79');

    const primera = firstValueFrom(service.imagenReferencia(79));
    const segunda = firstValueFrom(service.imagenReferencia(79));

    const req = httpMock.expectOne(`${environment.apiUrl}/catalogo/servicios/79/imagen-referencia`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['png'], { type: 'image/png' }));

    expect(await primera).toBe('blob:ref-79');
    expect(await segunda).toBe('blob:ref-79');
  });

  it('devuelve null cuando el servicio no tiene imagen (404)', async () => {
    const resultado = firstValueFrom(service.imagenReferencia(999));

    const req = httpMock.expectOne(`${environment.apiUrl}/catalogo/servicios/999/imagen-referencia`);
    req.flush(new Blob(), { status: 404, statusText: 'Not Found' });

    expect(await resultado).toBeNull();
  });

  it('descarga y cachea el logo por idServicio sin colisionar con la referencia', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:logo-79');

    const primera = firstValueFrom(service.logoServicio(79));
    const segunda = firstValueFrom(service.logoServicio(79));

    const req = httpMock.expectOne(`${environment.apiUrl}/catalogo/servicios/79/logo`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['png'], { type: 'image/png' }));

    expect(await primera).toBe('blob:logo-79');
    expect(await segunda).toBe('blob:logo-79');
  });
});
