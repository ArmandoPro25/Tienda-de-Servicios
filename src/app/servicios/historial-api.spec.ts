import { TestBed } from '@angular/core/testing';

import { HistorialApi } from './historial-api';

describe('HistorialApi', () => {
  let service: HistorialApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HistorialApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
