import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReproductorConsultaComponent } from './reproductor-consulta.component';

describe('ReproductorConsultaComponent', () => {
  let component: ReproductorConsultaComponent;
  let fixture: ComponentFixture<ReproductorConsultaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReproductorConsultaComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReproductorConsultaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
