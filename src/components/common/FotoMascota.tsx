import { useEffect, useId, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import canino from '../../assets/images/prototipo-canino.webp';
import canino1 from '../../assets/images/prototipo-canino-1.webp';
import canino2 from '../../assets/images/prototipo-canino-2.webp';
import canino3 from '../../assets/images/prototipo-canino-3.webp';
import felino from '../../assets/images/prototipo-felino.webp';
import felino1 from '../../assets/images/prototipo-felino-1.webp';
import felino2 from '../../assets/images/prototipo-felino-2.webp';
import felino3 from '../../assets/images/prototipo-felino-3.webp';
import ave1 from '../../assets/images/prototipo-ave-1.webp';
import ave2 from '../../assets/images/prototipo-ave-2.webp';
import ave3 from '../../assets/images/prototipo-ave-3.webp';

const retratosPorEspecie: ReadonlyMap<string, readonly string[]> = new Map([
  ['canino', [canino, canino1, canino2, canino3]],
  ['felino', [felino, felino1, felino2, felino3]],
  ['ave', [ave1, ave2, ave3]],
]);

interface FotoMascotaProps {
  id: number;
  nombre: string;
  especie: string;
  tieneFoto?: boolean;
  token: string | null;
  onGuardada: () => void;
}

async function prepararFoto(archivo: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 12_000_000) {
    throw new Error('Elige una imagen JPG, PNG o WebP de hasta 12 MB.');
  }
  const imagen = await createImageBitmap(archivo).catch(() => {
    throw new Error('No se pudo abrir la imagen seleccionada.');
  });
  try {
    const escala = Math.min(1, 1200 / Math.max(imagen.width, imagen.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));
    const contexto = canvas.getContext('2d', { alpha: false });
    if (!contexto) throw new Error('El navegador no pudo preparar la imagen.');
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    const foto = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!foto || foto.size > 750_000) throw new Error('La foto es demasiado grande. Elige una imagen más pequeña.');
    return foto;
  } finally {
    imagen.close();
  }
}

export function FotoMascota({ id, nombre, especie, tieneFoto, token, onGuardada }: FotoMascotaProps) {
  const titulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [guardada, setGuardada] = useState(false);
  const [error, setError] = useState('');
  const ruta = `/api/pacientes/${id}/foto`;
  const disponible = tieneFoto || guardada;

  useEffect(() => {
    if (!token || !disponible) return;
    const solicitud = new AbortController();
    let objeto: string | undefined;
    fetch(ruta, { headers: { Authorization: `Bearer ${token}` }, signal: solicitud.signal })
      .then((respuesta) => {
        if (!respuesta.ok || !respuesta.headers.get('Content-Type')?.startsWith('image/jpeg')) {
          throw new Error('No se pudo cargar la foto de la mascota.');
        }
        return respuesta.blob();
      })
      .then((foto) => {
        if (solicitud.signal.aborted) return;
        objeto = URL.createObjectURL(foto);
        setUrl(objeto);
      })
      .catch((error: Error) => {
        if (!solicitud.signal.aborted) setError(error.message);
      });
    return () => {
      solicitud.abort();
      if (objeto) URL.revokeObjectURL(objeto);
    };
  }, [disponible, ruta, token]);

  async function cargar(fichero: File) {
    if (!token || guardando) return;
    setGuardando(true);
    setError('');
    try {
      const foto = await prepararFoto(fichero);
      const respuesta = await fetch(ruta, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg' },
        body: foto,
      });
      if (!respuesta.ok || respuesta.redirected) throw new Error('No se pudo guardar la foto. Intenta nuevamente.');
      setGuardada(true);
      onGuardada();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo guardar la foto.');
    } finally {
      setGuardando(false);
    }
  }

  const retratos = retratosPorEspecie.get(especie.trim().toLowerCase());
  const imagenEjemplo = retratos?.[Math.abs(id) % retratos.length];
  const miniatura = url ?? (!disponible ? imagenEjemplo : null);
  const accion = disponible ? 'Ampliar foto' : imagenEjemplo ? 'Ver imagen de ejemplo o cargar foto' : 'Cargar foto';
  return (
    <div className="shrink-0" onClick={(evento) => evento.stopPropagation()}>
      <button
        type="button"
        aria-label={`${accion} de ${nombre}`}
        title={accion}
        onClick={() => dialogo.current?.showModal()}
        className="flex size-[56px] items-center justify-center overflow-hidden rounded-lg border border-vet-border bg-vet-ice text-vet-emerald-hover hover:border-vet-emerald focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {miniatura ? <img src={miniatura} alt="" className="size-full object-cover" loading="lazy" /> : <Camera size={22} aria-hidden="true" />}
      </button>
      <dialog ref={dialogo} aria-labelledby={titulo} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-vet-border bg-vet-surface text-vet-navy backdrop:bg-vet-navy/50">
        <header className="flex items-center justify-between gap-3 border-b border-vet-border p-[16px]">
          <h2 id={titulo} className="text-base font-semibold">Foto de {nombre}</h2>
          <form method="dialog"><button type="submit" aria-label="Cerrar foto" className="p-2"><X size={20} /></button></form>
        </header>
        <div className="space-y-3 p-[16px]">
          {url ? (
            <img src={url} alt={`Foto de ${nombre}`} className="mx-auto max-h-[65dvh] w-full object-contain" />
          ) : disponible ? (
            !error && <p role="status">Cargando foto…</p>
          ) : (
            <>
              {imagenEjemplo && <img src={imagenEjemplo} alt={`Ejemplo de ${especie.toLowerCase()}`} className="mx-auto max-h-[55dvh] max-w-full rounded-lg object-contain" />}
              <p className="text-sm text-vet-muted">
                {imagenEjemplo ? 'Imagen de ejemplo. Puedes cargar una foto de esta mascota.' : 'Esta mascota aún no tiene foto. Puedes elegir un archivo JPG, PNG o WebP.'}
              </p>
              <input ref={archivo} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(evento) => {
                const fichero = evento.currentTarget.files?.[0];
                evento.currentTarget.value = '';
                if (fichero) void cargar(fichero);
              }} />
              {token ? (
                <button type="button" disabled={guardando} onClick={() => archivo.current?.click()} className="rounded-lg bg-vet-emerald px-3 py-2 text-sm font-semibold text-white hover:bg-vet-emerald-hover disabled:opacity-60">
                  {guardando ? 'Guardando foto…' : 'Elegir foto'}
                </button>
              ) : <p className="text-sm text-vet-muted">Inicia sesión para guardar una foto en el expediente.</p>}
            </>
          )}
          {error && <p role="alert" className="text-sm text-vet-danger-ink">{error}</p>}
        </div>
      </dialog>
    </div>
  );
}
