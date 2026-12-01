import { TestBed } from '@angular/core/testing';

import { RecuperarApiTs } from './recuperar-api.js';

describe('RecuperarApiTs', () => {
  let service: RecuperarApiTs;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RecuperarApiTs);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
