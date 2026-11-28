import { TestBed } from '@angular/core/testing';

import { TeleconsultaService } from './teleconsulta.service';

describe('TeleconsultaService', () => {
  let service: TeleconsultaService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TeleconsultaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
