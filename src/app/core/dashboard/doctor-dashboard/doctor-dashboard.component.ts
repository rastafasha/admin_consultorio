import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import {
  ChartComponent,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexDataLabels,
  ApexTitleSubtitle,
  ApexStroke,
  ApexGrid,
  ApexFill,
  ApexMarkers,
  ApexYAxis,
  ApexResponsive,
  ApexPlotOptions,
  ApexLegend,
  ApexTooltip,
} from 'ng-apexcharts';
import { DashboardService } from '../../../services/dashboard.service';
import { ActivatedRoute } from '@angular/router';
import { ModalInstruccionesComponent } from '../../../modales/modal-instrucciones/modal-instrucciones.component';
import { DoctorService } from '../../../services/doctor.service';
import { PatientMService } from '../../../services/patient-m.service';
import { routes } from '../../../shared/routes/routes';
import { Subscription } from 'rxjs';
import { ConsultorioCRM, ClinicaService } from '../../../services/clinica.service';

interface data {
  value: string;
}
export type ChartOptions = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  series: ApexAxisChartSeries | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  chart: ApexChart | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  xaxis: ApexXAxis | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dataLabels: ApexDataLabels | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  grid: ApexGrid | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fill: ApexFill | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  markers: ApexMarkers | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  yaxis: ApexYAxis | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  stroke: ApexStroke | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  title: ApexTitleSubtitle | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  labels: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  responsive: ApexResponsive[] | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  plotOptions: ApexPlotOptions | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tooltip: ApexTooltip | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  legend: ApexLegend | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
};

@Component({
  selector: 'app-doctor-dashboard',
  templateUrl: './doctor-dashboard.component.html',
  styleUrls: ['./doctor-dashboard.component.scss'],
  standalone: false
})
export class DoctorDashboardComponent {
  public routes = routes;
  @ViewChild('chart') chart!: ChartComponent;
  public chartOptionsOne: Partial<ChartOptions>;
  public chartOptionsTwo: Partial<ChartOptions>;
  public chartOptionsThree: Partial<ChartOptions>;
  public selectedValue = "2026";

  public doctors: any = [];
  public doctor_id: any;

  isLoading = false;
  isLoadingDataInicial = false;


  public appointments: any = []
  public num_appointments_current = 0;
  public num_appointments_before = 0;
  public porcentaje_d = 0;
  public num_appointments_attention_current = 0;
  public num_appointments_attention_before = 0;
  public porcentaje_da = 0;
  public num_appointments_total_pay_current = 0;
  public num_appointments_total_pay_before = 0;
  public porcentaje_dtp = 0;
  public num_appointments_total_pending_current = 0;
  public num_appointments_total_pending_before = 0;
  public porcentaje_dtpn = 0;

  public query_income_year: any = [];
  public query_patient_by_genders: any = [];
  public query_n_appointment_year: any = [];
  public query_n_appointment_year_before: any = [];

  public user: any;
  public speciality: any;
  public moneda: string = '';

  public appointment_pendings: any = [];
  public doctorPatientList: any = [];
  public paymentsbydoc: any = [];
  public appointmentpaysbydoc: any = [];
  public doctor: any = [];
  public schedule_selecteds: any = [];
  // 🏢 VARIABLES ENTERPRISE: Almacena los datos del CRM de Node.js [5]
  public clinicaSelected: ConsultorioCRM | null = null;
  private clinicaSubscription!: Subscription;
  isLoadingData = false;



  @ViewChild('modalInstrucciones') modal!: ModalInstruccionesComponent;

  // infomodales
  info_pacientes_recientes = `
  <p>En esta sección :</p>
          <ul>
            <li>Podrás ver una lista resumida de tus Pacientes</li>
            <li>En el boton ver Mis Pacientes verás todos tus pacientes</li>
          </ul>`;

  info_citas = `
  <p>En esta sección :</p>
          <ul>
            <li>Podrás ver una tus Citas  pendientes</li>
            <li>El estado de pago de la cita, el monto abonado o pagado </li>
            <li>En el boton ver Todos verás todos tus citas</li>
          </ul>`;

  info_transferencias_recientes = `
  <p>En esta sección :</p>
          <ul>
            <li>Podrás ver tus trasnferecias</li>
            <li>Gestionar tus Metodos de pago</li>
            <li>En el boton ver Todos verás Todo, podras Gestionar tus Metodos de pago </li>
          </ul>`;

  info_pagos_recientes = `
  <p>En esta sección :</p>
          <ul>
            <li>Podrás los pagos confirmados</li>
            <li>El estado de pago de la cita, el monto abonado o pagado </li>
            <li>En el boton ver Todos verás Todo, podras Gestionar tus Metodos de pago </li>
          </ul>`;
  info_entradas = `
  <p>En esta sección :</p>
          <ul>
            <li>Podrás ver un gráfico económico por año</li>
            <li>Estar al tanto del movimiento de tu consultorio mensualmente</li>
          </ul>`;
  info_mis_citas = `
  <p>En esta sección :</p>
          <ul>
             <li>Podrás ver un gráfico de comportamiento por mes</li>
            <li>Este gráfico indica el movimiento por cantidad de citas mensuales</li>
          </ul>`;
  info_generos = `
  <p>En esta sección :</p>
          <ul>
             <li>Podrás ver un gráfico referente a géneros</li>
            <li>Cantidad de hombres y mujeres atendidas</li>
          </ul>`;
  // infomodales



  constructor(
    public dashboardService: DashboardService,
    public doctorService: DoctorService,
    public patientService: PatientMService,
    public activatedRoute: ActivatedRoute,
    private clinicaService: ClinicaService,
  ) {
    this.chartOptionsOne = {
      chart: {
        height: 200,
        type: 'line',
        toolbar: {
          show: false,
        },
      },
      grid: {
        show: true,
        xaxis: {
          lines: {
            show: false
          }
        },
        yaxis: {
          lines: {
            show: true
          }
        },
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: 'smooth',
      },
      series: [],
      xaxis: {
        categories: []//['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
      },
    };
    this.chartOptionsTwo = {
      chart: {
        height: 250,
        width: 330,
        type: 'donut',
        toolbar: {
          show: false,
        },
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '50%',
        },
      },
      dataLabels: {
        enabled: false,
      },

      series: [44, 55],
      labels: ['Male', 'Female'],
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 200,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ],
      legend: {
        position: 'bottom',
      },
    };
    this.chartOptionsThree = {
      chart: {
        height: 230,
        type: 'bar',
        stacked: false,
        toolbar: {
          show: false,
        },
      },
      grid: {
        show: true,
        xaxis: {
          lines: {
            show: false
          }
        },
        yaxis: {
          lines: {
            show: true
          }
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            legend: {
              position: 'bottom',
              offsetX: -10,
              offsetY: 0,
            },
          },
        },
      ],
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '55%',
        },
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        show: true,
        width: 6,
        colors: ['transparent'],
      },
      series: [
        {
          name: 'Low',
          color: '#D5D7ED',
          data: [20, 30, 41, 67, 22, 43, 40, 10, 30, 20, 40],
        },
        {
          name: 'High',
          color: '#513081',
          data: [13, 23, 20, 8, 13, 27, 30, 25, 10, 15, 20],
        },
      ],
      xaxis: {
        categories: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ],
      },
    };
  }

  ngOnInit(): void {
    this.doctorService.closeMenuSidebar();
    window.scrollTo(0, 0);

    const USER = localStorage.getItem("user");
    const token = localStorage.getItem('token');
    this.user = USER ? JSON.parse(USER) : null;

    if (!this.user) return;

    this.doctor_id = this.user.id;
    this.sincronizarContextoClinica();

    if (this.user.roles[0] === 'DOCTOR') {
      this.getDoctor();
    } else {
      this.getDoctors();
    }

  }



  /**
   * 🏛️ Consume la API de Node.js a través de la caché reactiva de ClinicaService [5]
   */
  sincronizarContextoClinica(): void {
    this.isLoadingData = true;

    // 1. Extraemos el subdominio/slug (ej: 'clinica-prueba') [5]
    const slug = this.clinicaService.obtenerSlugDeUrl();

    // 2. Le pegamos a la caché reactiva conectada a Node.js [5]
    this.clinicaSubscription = this.clinicaService.getClinicaBySlugCached(slug)
      .subscribe({
        next: (clinica: ConsultorioCRM | null) => {
          if (clinica) {
            this.clinicaSelected = clinica;
            // console.log(`🏢 [Dashboard CRM] Conectado al entorno corporativo: ${clinica.name}`);

            // 🎨 Inyectamos los colores de la clínica en la cabecera del DOM en caliente [5]
            this.clinicaService.aplicarEstilosDinamicos(clinica.css_personalizado);
          }
          this.isLoadingData = false;
        },
        error: (err) => {
          console.error('❌ Error sincronizando el dashboard con MongoDB Atlas:', err);
          this.isLoadingData = false;
        }
      });
  }

  ngOnDestroy(): void {
    // 🧹 Apagamos la suscripción para evitar fugas de memoria en MAMP
    if (this.clinicaSubscription) {
      this.clinicaSubscription.unsubscribe();
    }
  }


  getDoctor() {
    // 🚀 Activamos de forma única y centralizada las pantallas de carga
    this.isLoading = true;
    this.isLoadingDataInicial = true;
    this.doctor_id = this.user.id;

    this.doctorService.showDoctorProfile(this.doctor_id).subscribe((resp: any) => {
      this.doctor = resp.doctor;
      this.speciality = resp.doctor.speciality;

      // Manejo seguro del listado paginado
      this.appointment_pendings = resp.appointment_pendings?.data ?? resp.appointment_pendings ?? [];
      this.appointments = resp.appointments ?? [];
      this.schedule_selecteds = resp.schedule_selecteds ?? [];

      // 🚀 Encadenamos las llamadas del Dashboard y la moneda de forma limpia
      this.getDoctorMoneda();
      this.dashboardDoctorProfileYear();

      // Llamamos a las estadísticas y ella misma se encargará de apagar el Loading general
      this.dashboardDoctorProfile();
    });
  }
  getDoctorMoneda() {
    this.doctorService.showDoctorMoneda(this.doctor.id).subscribe((resp: any) => {
      // Esto es correcto ya que tu backend devuelve { moneda: 'PERSONALIZADA' }
      this.moneda = resp.moneda;
      // console.log("Moneda asignada:", this.moneda);
    });
  }

  // Cambia de función a un "getter"
  get opcionesMoneda() {
    const esPersonalizada = this.moneda === 'PERSONALIZADA';
    const simbolosMoneda: { [key: string]: string } = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'ARS': '$', 'MXN': '$', 'COP': '$'
    };

    const simboloFinal = simbolosMoneda[this.moneda] || (this.moneda ? `${this.moneda} ` : '$');

    return {
      duration: 2,
      decimalPlaces: 2,
      prefix: esPersonalizada ? '$p' : simboloFinal,
      separator: ',',
      decimal: '.'
    };
  }





  isPermission(permission: string) {
    if (this.user.roles.includes('SUPERADMIN')) {
      return true;
    }
    if (this.user.permissions.includes(permission)) {
      return true;
    }
    return false;
  }



  getDoctors() {
    this.dashboardService.getConfigDashboard().subscribe((resp: any) => {
      // console.log(resp);
      this.doctors = resp.doctors;
    })
  }
  dashboardDoctorProfile() {
    this.doctor_id = this.doctor.id;
    const data = {
      doctor_id: this.doctor_id
    };

    this.dashboardService.dashboardDoctor(data).subscribe((resp: any) => {
      // 🚀 CORREGIDO: Mapeo exacto basado en las llaves que te devuelve el JSON de tu servidor
      this.num_appointments_current = resp.num_appointments_current ?? 0;
      this.num_appointments_before = resp.num_appointments_before ?? 0;
      this.porcentaje_d = resp.porcentaje_d ?? 0;

      this.num_appointments_attention_current = resp.num_appointments_attention_current ?? 0;
      this.num_appointments_attention_before = resp.num_appointments_attention_before ?? 0;
      this.porcentaje_da = resp.porcentaje_da ?? 0;

      this.num_appointments_total_pay_current = resp.num_appointments_total_pay_current ?? 0;
      this.num_appointments_total_pay_before = resp.num_appointments_total_pay_before ?? 0;
      this.porcentaje_dtp = resp.porcentaje_dtp ?? 0;

      this.num_appointments_total_pending_current = resp.num_appointments_total_pending_current ?? 0;
      this.num_appointments_total_pending_before = resp.num_appointments_total_pending_before ?? 0;
      this.porcentaje_dtpn = resp.porcentaje_dtpn ?? 0;

      // 🚀 ALERTA DE SEGURIDAD MÁXIMA: 
      // El JSON del servidor no trae la propiedad 'doctor' ni 'schedule_selecteds'. 
      // Si hacemos "resp.doctor ?? this.doctor" y resp.doctor es undefined (pero la propiedad no existe), 
      // en algunos entornos limpia la variable. Lo blindamos validando explícitamente si existen en el JSON:
      if (resp.doctor) {
        this.doctor = resp.doctor;
      }
      if (resp.schedule_selecteds) {
        this.schedule_selecteds = resp.schedule_selecteds;
      }

      if (resp.appointment_pendings) {
        this.appointment_pendings = resp.appointment_pendings?.data ?? resp.appointment_pendings ?? [];
      }

      this.doctorPatientList = Array.isArray(resp.patientsbydoc) ? resp.patientsbydoc : (resp.patientsbydoc?.data || []);
      this.paymentsbydoc = Array.isArray(resp.paymentsbydoc) ? resp.paymentsbydoc : (resp.paymentsbydoc?.data || []);
      this.appointmentpaysbydoc = Array.isArray(resp.appointmentpaysbydoc) ? resp.appointmentpaysbydoc : (resp.appointmentpaysbydoc?.data || []);

      // 🚀 APAGADO DE PANTALLAS DE CARGA
      this.isLoading = false;
      this.isLoadingDataInicial = false;
    });
  }



  dashboardDoctorProfileYear() {
    this.isLoading = true;
    this.doctor_id = this.user.id;

    const data = {
      year: this.selectedValue,
      doctor_id: this.doctor_id
    };

    this.query_income_year = null;
    this.query_n_appointment_year = null;
    this.query_n_appointment_year_before = null;

    this.dashboardService.dashboardDoctorYear(data).subscribe((resp: any) => {

      // =========================================================================
      // 📈 1. GRÁFICA DE INGRESOS (LINE CHART)
      // =========================================================================
      this.query_income_year = resp.query_income_year;
      const data_income = this.query_income_year.map((element: any) => element.income);

      this.chartOptionsOne = {
        chart: { height: 200, type: 'line', toolbar: { show: false } },
        grid: { show: true, xaxis: { lines: { show: false } }, yaxis: { lines: { show: true } } },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth' },
        series: [
          {
            name: 'Income',
            color: '#513081',
            data: data_income,
          },
        ],
        xaxis: { categories: resp.months_name },
      };

      // console.log("DATOS REALES DEL SERVIDOR:", resp.query_patients_by_gender);


      // =========================================================================
      // 🍕 2. GRÁFICA DE GÉNEROS (DONUT CHART) - ¡EXTRACCIÓN SEGURA SOLUCIONADA!
      // =========================================================================
      this.query_patient_by_genders = resp.query_patients_by_gender;
      const data_by_gender: number[] = [];

      // Validamos si viene como Array o como Objeto directo del servidor
      let report: any = null;
      if (Array.isArray(this.query_patient_by_genders) && this.query_patient_by_genders.length > 0) {
        report = this.query_patient_by_genders[0];
      } else {
        report = this.query_patient_by_genders; // Si viene como objeto directo
      }

      // Extraemos los valores garantizando que si no existen use 0
      const hombres = report ? (parseInt(report.hombre) || 0) : 0;
      const mujeres = report ? (parseInt(report.mujer) || 0) : 0;

      data_by_gender.push(hombres);
      data_by_gender.push(mujeres);

      // console.log("Valores procesados para la Dona (Hombres, Mujeres):", data_by_gender);

      // Reconfiguración limpia y asignación directa obligatoria
      this.chartOptionsTwo = {
        chart: {
          height: 200,
          type: 'donut',
        },
        series: data_by_gender,
        labels: ['Hombres', 'Mujeres'],
        fill: {
          colors: ['#D5D7ED', '#513081']
        },
        responsive: [{
          breakpoint: 480,
          options: {
            chart: { width: 200 },
            legend: { position: 'bottom' }
          }
        }]
      };


      // =========================================================================
      // 📊 3. GRÁFICA DE CITAS (BAR CHART)
      // =========================================================================
      this.query_n_appointment_year = resp.query_n_appointment_year;
      this.query_n_appointment_year_before = resp.query_n_appointment_year_before;

      const n_appointment_year = this.query_n_appointment_year.map((item: any) => item.count_appointments);
      const n_appointment_year_before = this.query_n_appointment_year_before.map((item: any) => item.count_appointments);

      this.chartOptionsThree = {
        chart: { height: 230, type: 'bar', stacked: false, toolbar: { show: false } },
        grid: { show: true, xaxis: { lines: { show: false } }, yaxis: { lines: { show: true } } },
        responsive: [
          {
            breakpoint: 480,
            options: { legend: { position: 'bottom', offsetX: -10, offsetY: 0 } },
          },
        ],
        plotOptions: { bar: { horizontal: false, columnWidth: '55%' } },
        dataLabels: { enabled: false },
        stroke: { show: true, width: 6, colors: ['transparent'] },
        series: [
          {
            name: String(parseInt(this.selectedValue)),
            color: '#513081',
            data: n_appointment_year,
          },
          {
            name: String(parseInt(this.selectedValue) - 1),
            color: '#D5D7ED',
            data: n_appointment_year_before,
          },
        ],
        xaxis: { categories: resp.months_name },
      };

      this.isLoading = false;
    });
  }


  // dashboardDoctor(){
  //   this.isLoading=true;
  //   const data ={
  //     doctor_id:this.doctor_id
  //   }
  //   this.dashboardService.dashboardDoctor(data).subscribe((resp:any)=>{
  //     // console.log(resp);

  //     this.appointments= resp.appointments.data;

  //     this.num_appointments_current= resp.num_appointments_current;
  //     this.num_appointments_before= resp.num_appointments_before;
  //     this.porcentaje_d= resp.porcentaje_d;

  //     this.num_appointments_attention_current= resp.num_appointments_attention_current;
  //     this.num_appointments_attention_before= resp.num_appointments_attention_before;
  //     this.porcentaje_da= resp.porcentaje_da;

  //     this.num_appointments_total_pay_current= resp.num_appointments_total_pay_current;
  //     this.num_appointments_total_pay_before= resp.num_appointments_total_pay_before;
  //     this.porcentaje_dtp= resp.porcentaje_dtp;

  //     this.num_appointments_total_pending_current= resp.num_appointments_total_pending_current;
  //     this.num_appointments_total_pending_before= resp.num_appointments_total_pending_before;
  //     this.porcentaje_dtpn= resp.porcentaje_dtpn;
  //     this.isLoading=false;
  //   })
  // }
  // dashboardDoctorYear(){
  //   this.isLoading=true;
  //   const data ={
  //     year: this.selectedValue,
  //     doctor_id:this.doctor_id
  //   }
  //   this.query_income_year = null;
  //   this.query_n_appointment_year= null;
  //   this.query_n_appointment_year_before= null;
  //   this.dashboardService.dashboardDoctorYear(data).subscribe((resp:any)=>{
  //     // console.log(resp);

  //     //start
  //     this.query_income_year = resp.query_income_year;
  //     const data_income:any = [];
  //     this.query_income_year.forEach((element:any) => {
  //       data_income.push(element.income);
  //     });

  //     this.chartOptionsOne = {
  //       chart: {
  //         height: 200,
  //         type: 'line',
  //         toolbar: {
  //           show: false,
  //         },
  //       },
  //       grid: {
  //         show: true, 
  //         xaxis: {
  //           lines: {
  //             show: false
  //            }
  //          },  
  //         yaxis: {
  //           lines: { 
  //             show: true 
  //            }
  //          },   
  //         },
  //       dataLabels: {
  //         enabled: false,
  //       },
  //       stroke: {
  //         curve: 'smooth',
  //       },
  //       series: [
  //           {
  //             name: 'Income',
  //             color: '#513081',
  //             data: data_income,
  //           },
  //         ],
  //       xaxis: {
  //         categories: resp.months_name,
  //       },
  //     };

  //     // this.chartOptionsOne.xaxis.categories = resp.months_name
  //     // this.chartOptionsOne.series = [
  //     //   {
  //     //     name: 'Income',
  //     //     color: '#513081',
  //     //     data: data_income,
  //     //   },
  //     // ]
  //     //end

  //     //start
  //     this.query_patient_by_genders = resp.query_patients_by_gender;
  //     const data_by_gender:any = [];

  //     this.query_patient_by_genders.forEach((item:any) => {
  //       data_by_gender.push(parseInt(item.hombre));
  //       data_by_gender.push(parseInt(item.mujer));
  //     });

  //     this.chartOptionsTwo.series = data_by_gender;
  //     //end
  //     //start
  //     this.query_n_appointment_year= resp.query_n_appointment_year;
  //     this.query_n_appointment_year_before= resp.query_n_appointment_year_before;

  //     const n_appointment_year:any =[]
  //     this.query_n_appointment_year.forEach((item:any)=>{
  //       n_appointment_year.push(item.count_appointments);
  //     })
  //     const n_appointment_year_before:any =[];
  //     this.query_n_appointment_year_before.forEach((item:any)=>{
  //       n_appointment_year_before.push(item.count_appointments);
  //     })

  //     this.chartOptionsThree = {
  //       chart: {
  //         height: 230,
  //         type: 'bar',
  //         stacked: false,
  //         toolbar: {
  //           show: false,
  //         },
  //       },
  //       grid: {
  //         show: true, 
  //         xaxis: {
  //           lines: {
  //             show: false
  //            }
  //          },  
  //         yaxis: {
  //           lines: { 
  //             show: true 
  //            }
  //          },   
  //         },
  //       responsive: [
  //         {
  //           breakpoint: 480,
  //           options: {
  //             legend: {
  //               position: 'bottom',
  //               offsetX: -10,
  //               offsetY: 0,
  //             },
  //           },
  //         },
  //       ],
  //       plotOptions: {
  //         bar: {
  //           horizontal: false,
  //           columnWidth: '55%',
  //         },
  //       },
  //       dataLabels: {
  //         enabled: false,
  //       },
  //       stroke: {
  //         show: true,
  //         width: 6,
  //         colors: ['transparent'],
  //       },
  //       series: [
  //         {
  //           name: (parseInt(this.selectedValue))+"",
  //           color: '#513081',
  //           data: n_appointment_year,
  //         },
  //         {
  //           name: (parseInt(this.selectedValue) - 1)+"",

  //           color: '#D5D7ED',
  //           data: n_appointment_year_before,
  //         },
  //       ],
  //       xaxis: {
  //         categories: resp.months_name,
  //       },
  //     };
  //     //end
  //     this.isLoading=false;
  //   })
  // }

  selectDoctor() {
    // this.dashboardDoctor();
    // this.getDoctor();
    this.dashboardDoctorProfile();
  }

  selectedYear() {
    // this.dashboardDoctorYear();
    this.dashboardDoctorProfileYear();

  }

  selecedList: data[] = [
    { value: '2022' },
    { value: '2023' },
    { value: '2024' },
    { value: '2025' },
    { value: '2026' },
    { value: '2027' },
    { value: '2028' },
    { value: '2029' },
    { value: '2030' },

  ];
  selecedLists: data[] = [
    { value: 'This Week' },
    { value: 'Last Week' },
    { value: 'This Month' },
    { value: 'Last Month' },
  ];
}
