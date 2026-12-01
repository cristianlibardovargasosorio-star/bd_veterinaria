const mensajesError: Partial<Record<number, string>> = {
  401: 'Tu sesión ya no es válida. Vuelve a iniciar sesión e intenta de nuevo.',
  403: 'Tu cuenta no tiene permiso para realizar esta operación.',
  404: 'El servidor no encontró el recurso solicitado (HTTP 404).',
  405: 'La versión del servidor no admite esta operación (HTTP 405).',
};

export class ApiVetSoftError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function apiVetSoft<T>(ruta: string, token: string, metodo = 'GET', datos?: unknown): Promise<T> {
  const respuesta = await fetch(ruta, {
    method: metodo,
    redirect: 'manual',
    headers: { Authorization: `Bearer ${token}`, ...(datos ? { 'Content-Type': 'application/json' } : {}) },
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const resultado = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !resultado) {
    const mensaje = respuesta.type === 'opaqueredirect'
      ? 'El servidor redirigió la solicitud. Vuelve a iniciar sesión e intenta de nuevo.'
      : respuesta.ok
        ? 'El servidor devolvió una respuesta inesperada.'
        : mensajesError[respuesta.status] ?? `No se pudo completar la operación en VetSoft (HTTP ${respuesta.status}).`;
    throw new ApiVetSoftError(resultado?.mensaje ?? resultado?.detail ?? mensaje, respuesta.status);
  }
  return resultado as T;
}
