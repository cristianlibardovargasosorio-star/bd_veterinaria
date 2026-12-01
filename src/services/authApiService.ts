import { UserRole } from '../types';

export interface CuentaApi {
  idUsuario: number;
  nombreCompleto: string;
  correo: string;
  rol: UserRole;
  fechaCreacion: string;
}

async function solicitar<T>(ruta: string, opciones: RequestInit): Promise<T> {
  const respuesta = await fetch(`/api/auth/${ruta}`, { ...opciones, redirect: 'error' });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos) {
    throw new Error(datos?.mensaje ?? 'No se pudo completar la solicitud. Intenta de nuevo.');
  }
  return datos as T;
}

export async function iniciarSesion(correo: string, contrasena: string) {
  const { token, usaDocumentoInicial } = await solicitar<{ token: string; usaDocumentoInicial?: boolean }>('login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena }),
  });
  const cuenta = await solicitar<CuentaApi>('cuenta', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return { cuenta, token, usaDocumentoInicial };
}

export function cambiarContrasena(token: string, actual: string, nueva: string) {
  return solicitar<{ mensaje: string }>('contrasena', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ actual, nueva }),
  });
}
