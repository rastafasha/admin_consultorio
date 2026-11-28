import { HttpClient } from '@angular/common/http';
import { Component, inject, Input, signal } from '@angular/core';
import { TeleconsultaService } from '../../../services/teleconsulta.service';

@Component({
  selector: 'app-reproductor-consulta',
  standalone:false,
  templateUrl: './reproductor-consulta.component.html',
  styleUrl: './reproductor-consulta.component.css'
})
export class ReproductorConsultaComponent {

 @Input({ required: true }) appointmentId!: number | string;

  private teleconsultaService = inject(TeleconsultaService);

  videoUrl = signal<string | null>(null);
  fechaGrabacion = signal<string | null>(null);
  cargando = signal<boolean>(false);
  errorMsg = signal<string | null>(null);

  cargarVideo(): void {
    this.cargando.set(true);
    this.errorMsg.set(null);

    this.teleconsultaService.obtenerGrabacion(this.appointmentId).subscribe({
      next: (resp) => {
        this.cargando.set(false);
        if (resp.ok && resp.video_url) {
          this.videoUrl.set(resp.video_url);
          this.fechaGrabacion.set(resp.fecha);
        } else {
          this.errorMsg.set(resp.msg || 'No hay grabación disponible.');
        }
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err.error?.msg || 'Esta consulta no cuenta con grabación disponible.');
      }
    });
  }

}
