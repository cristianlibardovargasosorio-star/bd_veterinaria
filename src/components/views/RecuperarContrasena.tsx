import React, { useEffect, useRef, useState } from 'react';

export function RecuperarContrasena({ correoInicial }: { correoInicial: string }) {
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('recuperar'));
  const [correo, setCorreo] = useState('');
  const [nueva, setNueva] = useState('');
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (token && dialog.current && !dialog.current.open) {
      window.history.replaceState(window.history.state, '', '/login#login');
      dialog.current.showModal();
    }
  }, [token]);

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    setError('');
    try {
      const ruta = token ? '/api/auth/recuperacion/confirmar' : '/api/auth/recuperacion';
      const respuesta = await fetch(ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(token ? { token, nueva } : { correo: correo.trim() }),
        signal: AbortSignal.timeout(12000),
      });
      const datos = await respuesta.json().catch(() => null);
      if ([401, 403, 404, 405].includes(respuesta.status) || !datos) {
        throw new Error('La recuperación por correo aún no está habilitada.');
      }
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo completar la solicitud.');
      setNueva('');
      setAviso(datos.mensaje);
    } catch (causa) {
      setError(causa instanceof DOMException || causa instanceof TypeError
        ? 'No pudimos conectar con VetSoft. Intenta de nuevo.'
        : causa instanceof Error ? causa.message : 'No se pudo completar la solicitud.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <button type="button" className="text-sm font-semibold text-vet-navy underline underline-offset-4"
        onClick={() => {
          setCorreo(correoInicial);
          setAviso('');
          setError('');
          dialog.current?.showModal();
        }}>
        ¿Olvidaste tu contraseña?
      </button>
      <dialog ref={dialog} aria-labelledby="titulo-recuperacion" onClose={() => {
        setNueva('');
        setToken(null);
      }}
        className="m-auto w-[min(90%,28rem)] rounded-xl border border-vet-border bg-vet-surface p-6 text-vet-navy backdrop:bg-black/40">
        <div className="space-y-4">
          <h2 id="titulo-recuperacion" className="text-lg font-semibold">
            {token ? 'Elige una contraseña nueva' : 'Recupera tu contraseña por correo'}
          </h2>
          {aviso ? (
            <p role="status" className="text-sm">{aviso}</p>
          ) : (
            <form className="space-y-4" onSubmit={enviar}>
              <label className="block space-y-1 text-sm">
                <span>{token ? 'Contraseña nueva' : 'Correo de la cuenta'}</span>
                {token ? (
                  <input type="password" required minLength={12} maxLength={72} autoComplete="new-password"
                    value={nueva} onChange={(evento) => setNueva(evento.target.value)}
                    className="w-full rounded-md border border-vet-border px-3 py-2" />
                ) : (
                  <input type="email" required maxLength={254} autoComplete="email"
                    value={correo} onChange={(evento) => setCorreo(evento.target.value)}
                    className="w-full rounded-md border border-vet-border px-3 py-2" />
                )}
              </label>
              {error && <p role="alert" className="text-sm text-vet-danger-ink">{error}</p>}
              <button type="submit" disabled={enviando}
                className="rounded-md bg-vet-emerald px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {enviando ? 'Enviando…' : token ? 'Guardar contraseña' : 'Enviar enlace'}
              </button>
            </form>
          )}
          <button type="button" className="text-sm underline" disabled={enviando}
            onClick={() => dialog.current?.close()}>
            Volver al inicio de sesión
          </button>
        </div>
      </dialog>
    </>
  );
}
