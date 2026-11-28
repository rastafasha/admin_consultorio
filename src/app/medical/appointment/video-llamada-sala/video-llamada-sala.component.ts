import { Component, effect, ElementRef, inject, input, Input, signal, viewChild, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { TeleconsultaService } from '../../../services/teleconsulta.service';

@Component({
  selector: 'app-video-llamada-sala',
  standalone:false,
  templateUrl: './video-llamada-sala.component.html',
  styleUrl: './video-llamada-sala.component.scss'
})
export class VideoLlamadaSalaComponent {
public teleconsultaService = inject(TeleconsultaService);

  // Inputs como Signals (Angular 19)
  @Input() citaId!: string;
  @Input() rol: 'DOCTOR' | 'GUEST' = 'DOCTOR';
  @Input() nombreUsuario!: string;
  @Input() userId!: string;
  @Input() permiteGrabar: boolean = false; // True solo si rol === 'HOST' y el médico tiene el plan activo
  @Input() clinicaId: string | number = 1;


  // ViewChild como Signals
  remoteVideoRef = viewChild<ElementRef<HTMLVideoElement>>('remoteVideo');
  localVideoRef = viewChild<ElementRef<HTMLVideoElement>>('localVideo');

  micActivo = signal(true);
  camActiva = signal(true);
  cargando = signal(true);

  constructor() {
    // Reacciona automáticamente cuando cambia el track de video remoto
    effect(() => {
      const track = this.teleconsultaService.remoteVideoTrack();
      const videoEl = this.remoteVideoRef()?.nativeElement;
      if (track && videoEl) {
        track.attach(videoEl);
      }
    });

    // Reacciona automáticamente cuando se activa la cámara local
    effect(() => {
      const track = this.teleconsultaService.localVideoTrack();
      const videoEl = this.localVideoRef()?.nativeElement;
      if (track && videoEl) {
        track.attach(videoEl);
      }
    });
  }

  ngOnInit(): void {

    console.log('Datos recibidos en sala:', {
      citaId: this.citaId,
      rol: this.rol,
      nombreUsuario: this.nombreUsuario,
      userId: this.userId
    });

    if (!this.citaId) return;

    this.teleconsultaService
      .obtenerTokenSala(this.citaId, this.rol, this.nombreUsuario, this.userId)
      .subscribe({
        next: async (res) => {
          if (res.ok) {
            await this.teleconsultaService.conectarASala(res.livekit_url, res.token);
          }
          this.cargando.set(false);
        },
        error: (err) => {
          console.error('Error conectando a teleconsulta:', err);
          this.cargando.set(false);
        }
      });
  }

  alternarMic() {
    const nuevoEstado = !this.micActivo();
    this.micActivo.set(nuevoEstado);
    this.teleconsultaService.toggleMic(nuevoEstado);
  }

  alternarCam() {
    const nuevoEstado = !this.camActiva();
    this.camActiva.set(nuevoEstado);
    this.teleconsultaService.toggleCam(nuevoEstado);
  }

  toggleGrabacion(): void {
    if (this.teleconsultaService.procesandoGrabacion()) return;

    if (!this.teleconsultaService.grabando()) {
      this.teleconsultaService.iniciarGrabacion(this.citaId, this.clinicaId).subscribe();
    } else {
      this.teleconsultaService.detenerGrabacion(this.citaId).subscribe();
    }
  }

  

  ngOnDestroy(): void {
    this.teleconsultaService.desconectar();
  }

}
