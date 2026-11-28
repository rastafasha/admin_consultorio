import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { io, Socket } from 'socket.io-client';

const BackendApi = environment.backend_node;
const SocketUrl = environment.socket_url; 

export interface Notificacion {
  _id: string;
  usuario: string;
  rolDestinatario: 'DOCTOR' ;
  titulo: string;
  mensaje: string;
  leido: boolean;
  tipo: string;
  referenciaId?: string;
  fecha: Date;
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionService {
  private http = inject(HttpClient);
  private toastr = inject(ToastrService);
  public router = inject(Router);

  // ESTADOS REACTIVOS NUEVOS: Controlan la UI del switch de forma segura
  public isSubscribed$ = new BehaviorSubject<boolean>(false);
  public isProcessing$ = new BehaviorSubject<boolean>(false);

  private unreadCountSub = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSub.asObservable();

  public pacienteEnEspera$ = new BehaviorSubject<any>(null);

  public listaNotificaciones: Notificacion[] = [];
  private socket!: Socket;

  constructor() {
    this.inicializarEcosistemaAlertas();
  }

 get currentRole(): 'DOCTOR' | 'RECEPCIN' {
    const userString = localStorage.getItem('user');
    const userObj = userString ? JSON.parse(userString) : null;
    if (!userObj) return 'RECEPCIN';
    
    // Evaluamos si es un ID de médico directo o si el array de roles contiene la palabra clave
    const tieneRolDoctor = userObj.roles && (
      Array.isArray(userObj.roles) 
        ? userObj.roles.some((r: any) => (r.name || r) === 'DOCTOR' || (r.name || r) === 'MEDICO')
        : (userObj.roles.name || userObj.roles) === 'DOCTOR'
    );
    
    return (userObj.doctor_id || tieneRolDoctor || userObj.role === 'MEDICO') ? 'DOCTOR' : 'RECEPCIN';
  }

  private getOptions() {
    return { headers: { 'x-token': localStorage.getItem('token') || '' } };
  }

  // NUEVO: Consulta las preferencias reales guardadas en la BD (Evita que el switch mienta)
  verificarPreferenciaServidor(usuarioId: string): void {
    this.isProcessing$.next(true);
    this.http.get<{ ok: boolean, activo: boolean }>(
      `${BackendApi}/klyntic/notificaciones/preferencia/${usuarioId}`,
      this.getOptions()
    ).subscribe({
      next: (res) => {
        if (res.ok) {
          this.isSubscribed$.next(res.activo);
        }
        this.isProcessing$.next(false);
      },
      error: () => {
        // Si da error o "no tiene registro", el switch se queda apagado de forma segura
        this.isSubscribed$.next(false);
        this.isProcessing$.next(false);
      }
    });
  }

  // NUEVO: Actualiza el switch en Node.js y maneja el estado de carga
  actualizarPreferencia(usuarioId: string, activado: boolean): Observable<{ ok: boolean }> {
    this.isProcessing$.next(true);
    return this.http.put<{ ok: boolean }>(
      `${BackendApi}/klyntic/notificaciones/configurar`,
      { usuarioId, activado },
      this.getOptions()
    ).pipe(
      tap({
        next: () => {
          this.isSubscribed$.next(activado);
          this.isProcessing$.next(false);
        },
        error: () => {
          this.isProcessing$.next(false);
        }
      })
    );
  }

  /**
    * 1. Carga el número de pendientes y actualiza el stream reactivo
    */
  cargarContador(): void {
    this.http.get<{ ok: boolean; count: number }>(
      `${BackendApi}/klyntic/notificaciones/unread-count`,
      this.getOptions()
    ).subscribe({
      next: (res) => this.unreadCountSub.next(res.count),
      error: () => this.unreadCountSub.next(0)
    });
  }

  inicializarEcosistemaAlertas() {
    const token = localStorage.getItem('token') || '';
    if (!token) return; 

    if (this.socket) {
      this.socket.disconnect();
    }

    this.socket = io(SocketUrl, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      extraHeaders: { 'x-token': token }
    });

    this.socket.on('connect', () => {
      console.log(`⚡ Sockets centralizados de Klyntic listos para el rol: ${this.currentRole}`);
      const userString = localStorage.getItem('user');
      const userObj = userString ? JSON.parse(userString) : null;
      if (userObj && userObj.id) {
        this.socket.emit('join-room', userObj.id.toString());
        
        // 🩺 UNIRSE A SALA DE TELECONSULTA DEL MÉDICO
        this.socket.emit('join-clinica', {
          clinica_id: userObj.clinica_id,
          medico_id: userObj.id
        });
      }
    });
    // 🏥 ESCUCHAR PACIENTE EN SALA DE ESPERA
    this.socket.on('alerta-paciente-esperando', (data: any) => {
      console.log('🔔 PACIENTE EN ESPERA RECIBIDO:', data);
      this.pacienteEnEspera$.next(data);

      // También mostramos un Toastr persistente para que el doctor lo vea al instante
      const toast = this.toastr.warning(
        `${data.mensaje} Haz clic aquí para admitirlo.`,
        '📹 Teleconsulta en Espera',
        { timeOut: 0, extendedTimeOut: 0, closeButton: true, tapToDismiss: true }
      );

      toast.onTap.subscribe(() => {
        this.admitirPacienteTeleconsulta(data.cita_id);
      });
    });

        // 🚀 EVENTO CORREGIDO: Intercepta la estructura híbrida de Node.js { notificacion, unreadCount }
    this.socket.on('recibir-alerta', (data: any) => {
      console.log('🔔 Capturada por WebSocket estructurado Klyntic:', data);
      
      if (data && data.notificacion) {
        const nuevaNotif: Notificacion = data.notificacion;
        
        // Insertamos la notificación al inicio del buzón
        this.listaNotificaciones.unshift(nuevaNotif);
        
        // ⚡ SINCRONIZACIÓN AUTOMÁTICA DEL GLOBO:
        // En lugar de adivinar y sumar +1, tomamos el conteo real exacto de la Base de Datos
        if (data.unreadCount !== undefined) {
          this.unreadCountSub.next(data.unreadCount);
        } else {
          const actual = this.unreadCountSub.value;
          this.unreadCountSub.next(actual + 1);
        }
        
        // Disparamos el Toastr de alerta en pantalla
        this.lanzarToastrEnPantalla(nuevaNotif);
      }
    });

  }

  admitirPacienteTeleconsulta(citaId: string | number) {
    if (this.socket) {
      this.socket.emit('medico-admite-paciente', { cita_id: citaId });
    }
    this.pacienteEnEspera$.next(null);
    // Ajusta esta ruta a la vista de atención médica donde tienes <app-videollamada-sala>
    this.router.navigate(['/appointments/cita-medica/', citaId]); 
  }

  cargarContadorInicial(usuarioId: string): void {
    this.http.get<{ ok: boolean, notificaciones: Notificacion[] }>(
      `${BackendApi}/klyntic/notificaciones/usuario/${usuarioId}?page=1`,
      this.getOptions()
    ).subscribe({
      next: (res) => {
        if (res.ok && res.notificaciones) {
          this.listaNotificaciones = res.notificaciones;
          const sinLeer = this.listaNotificaciones.filter(n => !n.leido).length;
          this.unreadCountSub.next(sinLeer);
        }
      },
      error: (err) => {
        console.error("❌ Error de sincronización de alertas médicas:", err);
        this.unreadCountSub.next(0);
      }
    });
  }

    private lanzarToastrEnPantalla(notif: Notificacion) {
    let toast;
    const config = { timeOut: 10000, closeButton: true, tapToDismiss: true };
    const esMedico = this.currentRole === 'DOCTOR';

    console.log("🎨 Mapeando Toastr para el tipo de alerta:", notif.tipo);

    switch (notif.tipo) {
      // 🟢 CASOS ADICIONADOS: Soporte nativo para la aprobación de presupuestos
      case 'PRESUPUESTO_APROBADO':
      case 'PRESUPUESTO_APROBADO_CLINICA':
        toast = this.toastr.success(notif.mensaje, '🎉 Presupuesto Aprobado', config);
        break;

      case 'PRESUPUESTO_RECHAZADO':
      case 'PRESUPUESTO_RECHAZADO_CLINICA':
        toast = this.toastr.error(notif.mensaje, '❌ Presupuesto Rechazado', config);
        break;

      case 'PAGO_RECIBIDO':
      case 'PAGO_RECIBIDO_CLINICA':
        toast = this.toastr.success(notif.mensaje, esMedico ? '💰 Pago Reportado por Paciente' : '✅ Tu Pago ha sido Recibido', config);
        break;
        
      case 'CITA_AGENDADA':
      case 'CONSULTA_NUEVA':
      case 'CONSULTA_NUEVA_CLINICA':
        toast = this.toastr.info(notif.mensaje, '📅 Nueva Cita en Agenda', config);
        break;

      case 'LLAMADO_MEDICO':
        toast = this.toastr.warning(notif.mensaje, '🚨 Llamado Urgente', config);
        break;

      case 'RECORDATORIO':
        toast = this.toastr.info(notif.mensaje, '⏰ Recordatorio Próxima Cita', config);
        break;

      default:
        // Caso de respaldo por si el enum varía
        toast = this.toastr.info(notif.mensaje, notif.titulo || '🔔 Alerta de Sistema', config);
    }

    if (toast) {
      toast.onTap.subscribe(() => {
        this.marcarUnaComoLeida(notif._id).subscribe(() => {
          const ruta = esMedico 
            ? this.determinarRutaMedico(notif.tipo, notif.referenciaId) 
            : this.determinarRutaAdmin(notif.tipo, notif.referenciaId);
          this.router.navigate([ruta]);
        });
      });
    }
  }


  marcarComoLeidas(): Observable<any> {
    return this.http.put(`${BackendApi}/klyntic/notificaciones/marcar-leidas`, {}, this.getOptions()).pipe(
      tap(() => this.unreadCountSub.next(0))
    );
  }

  marcarUnaComoLeida(id: string): Observable<any> {
    return this.http.put(`${BackendApi}/klyntic/notificaciones/${id}`, {}, this.getOptions()).pipe(
      tap(() => {
        const actual = this.unreadCountSub.value;
        if (actual > 0) this.unreadCountSub.next(actual - 1);
      })
    );
  }

 obtenerHistorialCompleto(page: number = 1): Observable<any> {
    const userString = localStorage.getItem('user');
    const userObj = userString ? JSON.parse(userString) : null;
    
    // 🟢 UNIFICACIÓN: Forzamos la obtención del ID exacto y su conversión a String
    const usuarioId = userObj && userObj.id ? userObj.id.toString() : '';
    
    console.log('📡 Consumiendo historial de alertas para el ID:', usuarioId); // Console de control
    
    return this.http.get(`${BackendApi}/klyntic/notificaciones/usuario/${usuarioId}?page=${page}`, this.getOptions());
  }

  
    /**
   * 🩺 RUTAS PARA EL ROL DE DOCTOR
   * Estructura: modulo/accion/doctor/ID_DOCTOR
   */
  private determinarRutaMedico(tipo: string, refId?: string): string {
    const userString = localStorage.getItem('user');
    const userObj = userString ? JSON.parse(userString) : null;
    // Extraemos el ID del doctor asociado al usuario actual (por defecto 3 si no se encuentra)
    const doctorId = userObj?.doctor_id || userObj?.id || '3';

    if (tipo.startsWith('PAGO_')) {
      return `/appointment-pay/list-pagos/doctor/${doctorId}`;
    }
    if (tipo.startsWith('PRESUPUESTO_')) {
      return `/presupuesto/edit/${refId}`;
    }
    if (tipo === 'CITA_AGENDADA' || tipo === 'CONSULTA_NUEVA' || tipo === 'CONSULTA_') {
      return `/appointments/list/doctor/${doctorId}`;
    }
    return '/dashboard';
  }

  /**
   * 💼 RUTAS PARA ADMINISTRADOR, RECEPCIÓN Y DEMÁS PERSONAL
   * Estructura general sin segmentación de ID
   */
  public determinarRutaAdmin(tipo: string, refId?: string): string {
    if (tipo.startsWith('PAGO_')) {
      return `/appointment-pay/list`;
    }
    if (tipo.startsWith('PRESUPUESTO_')) {
      return `/presupuesto/edit/${refId}`;
    }
    if (tipo === 'CITA_AGENDADA' || tipo === 'CONSULTA_NUEVA' || tipo === 'CONSULTA_') {
      return `/appointments/list`;
    }
    return '/dashboard';
  }


  limpiarBuzonCompleto(): Observable<any> {
    return this.http.delete(`${BackendApi}/klyntic/notificaciones/limpiar/todas`, this.getOptions()).pipe(
      tap(() => this.unreadCountSub.next(0))
    );
  }

   borrarNotificacion(id: string): Observable<any> {
    return this.http.delete(`${BackendApi}/klyntic/notificaciones/por_id/${id}`, this.getOptions()).pipe(
      tap(() => this.cargarContador()) // Recarga el número actual tras la eliminación
    );
  }
}
