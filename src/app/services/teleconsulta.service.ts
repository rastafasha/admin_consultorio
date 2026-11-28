import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Room, RoomEvent, Track, RemoteTrack, LocalVideoTrack, createLocalTracks } from 'livekit-client';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TeleconsultaService {

  private http = inject(HttpClient);
  private room: Room | null = null;
  private nodeUrl = environment.backend_node;

  // Signals reactivos de Angular 19
  remoteVideoTrack = signal<RemoteTrack | null>(null);
  localVideoTrack = signal<LocalVideoTrack | null>(null);
  conectado = signal<boolean>(false);

  obtenerTokenSala(citaId: string, rol: 'DOCTOR' | 'GUEST', nombre: string, userId: string) {
    return this.http.post<any>(`${this.nodeUrl}/teleconsulta/acceso/${citaId}`, {
      rol,
      nombre,
      user_id: userId
    });
  }

    async conectarASala(livekitUrl: string, token: string) {
    this.room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });

    this.room.on(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind === Track.Kind.Video) {
        this.remoteVideoTrack.set(track);
      } else if (track.kind === Track.Kind.Audio) {
        const audioEl = track.attach();
        document.body.appendChild(audioEl);
      }
    });

    this.room.on(RoomEvent.TrackUnsubscribed, (track) => {
      if (track.kind === Track.Kind.Video) {
        this.remoteVideoTrack.set(null);
      }
      track.detach();
    });

    this.room.on(RoomEvent.Disconnected, () => {
      this.conectado.set(false);
      this.remoteVideoTrack.set(null);
    });

    await this.room.connect(livekitUrl, token);
    this.conectado.set(true);

    // 1. Revisar si el otro participante ya estaba conectado con video/audio activo
    this.room.remoteParticipants.forEach((participant) => {
      participant.trackPublications.forEach((pub) => {
        if (pub.isSubscribed && pub.videoTrack) {
          this.remoteVideoTrack.set(pub.videoTrack as RemoteTrack);
        }
        if (pub.isSubscribed && pub.audioTrack) {
          const audioEl = pub.audioTrack.attach();
          document.body.appendChild(audioEl);
        }
      });
    });

    // 2. Activar cámara y micrófono local dentro de try/catch (evita bloqueo si la webcam está ocupada en pruebas locales)
    try {
      const localTracks = await createLocalTracks({ audio: true, video: true });
      for (const track of localTracks) {
        await this.room.localParticipant.publishTrack(track);
        if (track.kind === Track.Kind.Video) {
          this.localVideoTrack.set(track as LocalVideoTrack);
        }
      }
    } catch (mediaError) {
      console.warn('⚠️ No se pudo iniciar cámara/micrófono local (posiblemente en uso por otra pestaña):', mediaError);
      // Intentar al menos publicar solo audio si la cámara está ocupada
      try {
        const audioTrack = await createLocalTracks({ audio: true, video: false });
        await this.room.localParticipant.publishTrack(audioTrack[0]);
      } catch {}
    }
  }


  async toggleMic(activar: boolean) {
    await this.room?.localParticipant.setMicrophoneEnabled(activar);
  }

  async toggleCam(activar: boolean) {
    await this.room?.localParticipant.setCameraEnabled(activar);
  }

  async desconectar() {
    if (this.room) {
      await this.room.disconnect();
      this.room = null;
    }
    this.localVideoTrack()?.stop();
    this.localVideoTrack.set(null);
    this.remoteVideoTrack.set(null);
    this.conectado.set(false);
  }
}
