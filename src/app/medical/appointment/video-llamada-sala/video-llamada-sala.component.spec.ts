import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VideoLlamadaSalaComponent } from './video-llamada-sala.component';

describe('VideoLlamadaSalaComponent', () => {
  let component: VideoLlamadaSalaComponent;
  let fixture: ComponentFixture<VideoLlamadaSalaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VideoLlamadaSalaComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VideoLlamadaSalaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
