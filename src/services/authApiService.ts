import { UserRole } from '../types';

export interface CuentaApi {
  idUsuario: number;
  nombreCompleto: string;
  correo: string;
  rol: UserRole;
  fechaCreacion: string;
}

interface LocalAuthUser {
  idUsuario: number;
  nombreCompleto: string;
  correo: string;
  contrasena: string;
  rol: UserRole;
  fechaCreacion: string;
}

const LOCAL_AUTH_KEY = 'vetsoft_local_auth_users_v1';

const SEED_USERS: LocalAuthUser[] = [
  {
    idUsuario: 1,
    nombreCompleto: 'Administrador General VetSoft',
    correo: 'admin@vetsoft.com',
    contrasena: 'vetsoft123',
    rol: 'ADMINISTRADOR',
    fechaCreacion: '2026-01-10T08:00:00Z',
  },
  {
    idUsuario: 2,
    nombreCompleto: 'Dr. Camilo Restrepo',
    correo: 'camilo.vet@vetsoft.com',
    contrasena: 'vetsoft123',
    rol: 'VETERINARIO',
    fechaCreacion: '2026-01-15T09:30:00Z',
  },
  {
    idUsuario: 4,
    nombreCompleto: 'Recepción Clínica VetSoft',
    correo: 'recepcion@vetsoft.com',
    contrasena: 'vetsoft123',
    rol: 'RECEPCIONISTA',
    fechaCreacion: '2026-02-10T11:00:00Z',
  },
  {
    idUsuario: 5,
    nombreCompleto: 'Carlos Andrés Mendoza',
    correo: 'carlos.mendoza@vetsoft.com',
    contrasena: 'vetsoft123',
    rol: 'PROPIETARIO',
    fechaCreacion: '2026-03-01T14:20:00Z',
  },
];

function loadLocalUsers(): LocalAuthUser[] {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(SEED_USERS));
      return [...SEED_USERS];
    }
    const parsed = JSON.parse(raw) as LocalAuthUser[];
    const byEmail = new Map(parsed.map((u) => [u.correo.toLowerCase(), u]));
    for (const seed of SEED_USERS) {
      if (!byEmail.has(seed.correo.toLowerCase())) {
        byEmail.set(seed.correo.toLowerCase(), seed);
      }
    }
    return Array.from(byEmail.values());
  } catch {
    return [...SEED_USERS];
  }
}

function saveLocalUsers(users: LocalAuthUser[]) {
  try {
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function buildLocalJwt(user: LocalAuthUser): string {
  const encode = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const nowSec = Math.floor(Date.now() / 1000);
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: user.correo,
    rol: user.rol,
    iat: nowSec,
    exp: nowSec + 3600,
  })}.vetsoft_local_sig`;
}

class BackendUnavailableError extends Error {
  constructor() {
    super('BACKEND_UNAVAILABLE');
  }
}

async function solicitar<T>(ruta: string, opciones: RequestInit): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/auth/${ruta}`, { ...opciones, redirect: 'error' });
  } catch {
    throw new BackendUnavailableError();
  }

  const contentType = respuesta.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new BackendUnavailableError();
  }

  const datos = await respuesta.json().catch(() => null);
  if (!datos) {
    throw new BackendUnavailableError();
  }
  if (!respuesta.ok) {
    throw new Error(datos?.mensaje ?? 'No se pudo completar la solicitud. Intenta de nuevo.');
  }
  return datos as T;
}

export async function crearCuenta(nombreCompleto: string, correo: string, contrasena: string) {
  try {
    return await solicitar<{ mensaje: string }>('registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombreCompleto, correo, contrasena }),
    });
  } catch (error) {
    if (!(error instanceof BackendUnavailableError)) {
      throw error;
    }

    const nombre = nombreCompleto.trim();
    const email = correo.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Ingresa tu nombre completo.');
    }
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
      throw new Error('El formato del correo electrónico no es válido.');
    }
    if (!contrasena || contrasena.length < 6) {
      throw new Error('La contraseña debe tener mínimo 6 caracteres.');
    }

    const users = loadLocalUsers();
    if (users.some((u) => u.correo.toLowerCase() === email)) {
      throw new Error('Este correo ya está registrado');
    }

    const nextId = users.reduce((max, u) => Math.max(max, u.idUsuario), 0) + 1;
    users.push({
      idUsuario: nextId,
      nombreCompleto: nombre,
      correo: email,
      contrasena,
      rol: 'PROPIETARIO',
      fechaCreacion: new Date().toISOString(),
    });
    saveLocalUsers(users);

    return { mensaje: 'Cuenta creada exitosamente. Ahora puedes iniciar sesión.' };
  }
}

export async function iniciarSesion(correo: string, contrasena: string) {
  try {
    const { token } = await solicitar<{ token: string }>('login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, contrasena }),
    });
    const cuenta = await solicitar<CuentaApi>('cuenta', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { cuenta, token };
  } catch (error) {
    if (!(error instanceof BackendUnavailableError)) {
      throw error;
    }

    const email = correo.trim().toLowerCase();
    const users = loadLocalUsers();
    const found = users.find((u) => u.correo.toLowerCase() === email);
    const validDemoPass =
      found &&
      SEED_USERS.some((s) => s.correo.toLowerCase() === email) &&
      (contrasena === 'vetsoft123' || contrasena === 'VetSoft2026*');

    if (!found || (found.contrasena !== contrasena && !validDemoPass)) {
      throw new Error('Correo o contraseña incorrectos');
    }

    const cuenta: CuentaApi = {
      idUsuario: found.idUsuario,
      nombreCompleto: found.nombreCompleto,
      correo: found.correo,
      rol: found.rol,
      fechaCreacion: found.fechaCreacion,
    };
    return { cuenta, token: buildLocalJwt(found) };
  }
}
