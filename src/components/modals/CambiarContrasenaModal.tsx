import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { cambiarContrasena } from '../../services/authApiService';

interface Props {
  token: string;
  inicial: boolean;
  onClose: () => void;
}

const requisitos = 'Usa mínimo 12 caracteres, una mayúscula, una minúscula, un número y un signo.';
const estiloCampo = 'w-full rounded-lg border border-vet-border bg-vet-surface px-3 py-2 text-vet-navy';

export function CambiarContrasenaModal({ token, inicial, onClose }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardada, setGuardada] = useState(false);

  useEffect(() => {
    const dialog = dialogo.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (guardando) return;
    if (nueva !== confirmacion) {
      setError('La confirmación debe coincidir con la contraseña nueva.');
      return;
    }
    if ([...nueva].length < 12 || !/\p{Ll}/u.test(nueva) || !/\p{Lu}/u.test(nueva)
        || !/\p{Nd}/u.test(nueva) || !/[\p{P}\p{S}]/u.test(nueva)) {
      setError(requisitos);
      return;
    }
    if (new TextEncoder().encode(nueva).length > 72) {
      setError('La contraseña nueva es demasiado larga. Acórtala e intenta de nuevo.');
      return;
    }
    setError('');
    setGuardando(true);
    try {
      await cambiarContrasena(token, actual, nueva);
      setActual('');
      setNueva('');
      setConfirmacion('');
      setGuardada(true);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-cambio-contrasena"
      onCancel={(event) => { event.preventDefault(); if (!guardando) onClose(); }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-vet-border bg-vet-surface p-6 text-vet-navy shadow-lg backdrop:bg-slate-950/55"
    >
      <h2 id="titulo-cambio-contrasena" className="mb-3 text-xl font-bold">Cambiar contraseña</h2>
      {guardada ? (
        <>
          <p role="status" className="mb-4 text-sm">Contraseña actualizada. Úsala la próxima vez que inicies sesión.</p>
          <button type="button" onClick={onClose} className="rounded-lg bg-vet-emerald px-4 py-2 font-semibold text-white">Listo</button>
        </>
      ) : (
        <form onSubmit={guardar} className="space-y-4 text-sm">
          {inicial && <p>Entraste con tu número de cédula. Puedes cambiarlo por una contraseña nueva ahora o hacerlo más tarde desde el menú.</p>}
          <label className="block space-y-1">
            <span>Contraseña actual</span>
            <input className={estiloCampo} type="password" autoComplete="current-password" required value={actual} onChange={(event) => setActual(event.target.value)} />
          </label>
          <label className="block space-y-1">
            <span>Contraseña nueva</span>
            <input className={estiloCampo} type="password" autoComplete="new-password" aria-describedby="requisitos-contrasena" required value={nueva} onChange={(event) => setNueva(event.target.value)} />
          </label>
          <p id="requisitos-contrasena" className="text-vet-muted">{requisitos}</p>
          <label className="block space-y-1">
            <span>Confirma la contraseña nueva</span>
            <input className={estiloCampo} type="password" autoComplete="new-password" required value={confirmacion} onChange={(event) => setConfirmacion(event.target.value)} />
          </label>
          {error && <p role="alert" className="text-vet-danger-ink">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={guardando} onClick={onClose} className="rounded-lg border border-vet-border px-4 py-2">{inicial ? 'Más tarde' : 'Cancelar'}</button>
            <button type="submit" disabled={guardando} className="rounded-lg bg-vet-emerald px-4 py-2 font-semibold text-white disabled:opacity-60">{guardando ? 'Guardando…' : 'Guardar contraseña'}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
