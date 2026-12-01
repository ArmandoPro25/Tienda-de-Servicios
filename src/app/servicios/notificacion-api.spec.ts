import { TestBed } from '@angular/core/testing';

import { NotificacionApi } from './notificacion-api';

describe('NotificacionApi', () => {
  let service: NotificacionApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificacionApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
