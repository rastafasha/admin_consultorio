import { DoctorAddress } from "./DoctorAddress.model";
import { Role } from "./role.model";
import { Speciality } from "./speciality.model";

export class User {
    id: number;
    name: string;
    email: string;
    moneda: string;
    password: string;
    n_doc: string;
    surname: string;
    mobile: string;
    birth_date: Date;
    gender: number;
    designation: string;
    address: string;
    avatar: string;
    speciality_id: number;
    speciality: Speciality;
    pais_id: number;
    clinica_id: number;
    precio_cita: number;
    status: string;
    roles:Role;
    permissions:Permissions;
    acepta_teleconsulta:string;
    precio_teleconsulta:string;
    permite_grabar_teleconsulta:string;
    addresses!: DoctorAddress[]; 
}
export type Permissions = string[];
