import React, { useState } from 'react';
import { useStore } from '../../db/store';
import { registrarVacunaApi } from '../../services/pacientesApiService';
import { ActiveTab } from '../Sidebar';
import { buscarMascota } from '../../utils/busquedaMascota';
import {
  Syringe,
  Plus,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  QrCode,
  Printer,
  ShieldCheck,
  Clock,
  Search,
} from 'lucide-react';

interface VacunacionViewProps {
  initialPetId?: number | null;
}

export const VacunacionView: React.FC<VacunacionViewProps> = ({ initialPetId }) => {
  const {
    mascotas,
    propietarios,
    veterinarios,
    vacunas,
    productos,
    lotes,
    historiaVacunas,
    aplicarVacuna,
    currentRole,
    currentUser,
    sesionReal,
    jwtToken,
    recargarPacientes,
  } = useStore();
  const owner = propietarios.find((p) => p.id_usuario === currentUser.id_usuario);
  const visiblePets = currentRole === 'PROPIETARIO'
    ? mascotas.filter((pet) => pet.id_propietario === owner?.id_propietario)
    : mascotas;

  const [selectedPetId, setSelectedPetId] = useState<number>(() => {
    if (visiblePets.some((pet) => pet.id_mascota === initialPetId)) return initialPetId!;
    return visiblePets[0]?.id_mascota ?? 0;
  });
  const [busquedaMascota, setBusquedaMascota] = useState('');
  const hayBusqueda = Boolean(busquedaMascota.trim());
  const mascotasFiltradas = hayBusqueda ? visiblePets.filter(buscarMascota(busquedaMascota)) : visiblePets;

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [productoVacuna, setProductoVacuna] = useState(0);
  const [loteVacuna, setLoteVacuna] = useState(0);
  const [guardandoDosis, setGuardandoDosis] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  // Form
  const todayStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date());
  const [vacForm, setVacForm] = useState({
    id_mascota: selectedPetId,
    id_vacuna: vacunas[0]?.id_vacuna || 1,
    id_veterinario: veterinarios[0]?.id_veterinario || 1,
    lote: 'BIO-2026-09X',
    fecha_aplicacion: todayStr,
    fecha_refuerzo: '',
    observaciones: 'Buena tolerancia al biológico.',
  });
  const lotesVigentes = lotes.filter((lote) => lote.stock_actual > 0 &&
    Boolean(lote.fecha_vencimiento && vacForm.fecha_aplicacion && lote.fecha_vencimiento >= vacForm.fecha_aplicacion));
  const idsDisponibles = new Set(lotesVigentes.map((lote) => lote.id_producto));
  const vacunasDisponibles = productos.filter((producto) => producto.activo && producto.es_vacuna && idsDisponibles.has(producto.id_producto));
  const lotesDeVacuna = lotesVigentes.filter((lote) => lote.id_producto === productoVacuna);
  const loteSeleccionado = lotesDeVacuna.find((lote) => lote.id_lote === loteVacuna);

  // Calculate booster date helper
  const calculateBooster = (idVacuna: number, appDate: string) => {
    const vac = vacunas.find((v) => v.id_vacuna === idVacuna);
    if (!vac || !appDate) return '';
    const d = new Date(appDate);
    d.setDate(d.getDate() + (vac.dias_refuerzo_sugeridos || 365));
    return d.toISOString().split('T')[0];
  };

  const handleVacunaSelect = (idVacuna: number) => {
    const booster = calculateBooster(idVacuna, vacForm.fecha_aplicacion);
    setVacForm((prev) => ({
      ...prev,
      id_vacuna: idVacuna,
      fecha_refuerzo: booster,
    }));
  };

  const handleAppDateChange = (dateStr: string) => {
    const booster = sesionReal ? '' : calculateBooster(vacForm.id_vacuna, dateStr);
    setLoteVacuna(0);
    setVacForm((prev) => ({
      ...prev,
      fecha_aplicacion: dateStr,
      fecha_refuerzo: booster,
    }));
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (sesionReal ? !loteSeleccionado : !vacForm.lote.trim()) {
      setFeedback({ text: 'Selecciona una vacuna y su lote para registrar la aplicación.', isError: true });
      return;
    }

    const boosterDate = vacForm.fecha_refuerzo || (!sesionReal ? calculateBooster(vacForm.id_vacuna, vacForm.fecha_aplicacion) : '');

    const dosis = {
      id_mascota: activePet?.id_mascota ?? 0,
      id_vacuna: vacForm.id_vacuna,
      id_veterinario: vacForm.id_veterinario,
      lote: vacForm.lote,
      fecha_aplicacion: vacForm.fecha_aplicacion,
      fecha_refuerzo: boosterDate,
      observaciones: vacForm.observaciones,
    };
    let res: { success: boolean; message: string };
    if (sesionReal) {
      if (!jwtToken) return;
      setGuardandoDosis(true);
      try {
        await registrarVacunaApi(jwtToken, dosis, loteVacuna);
        recargarPacientes();
        res = { success: true, message: 'Vacuna registrada en el carné.' };
      } catch (error) {
        res = { success: false, message: (error as Error).message };
      } finally {
        setGuardandoDosis(false);
      }
    } else {
      res = aplicarVacuna(dosis);
    }

    if (res.success) {
      setFeedback({ text: res.message, isError: false });
      setTimeout(() => {
        setShowApplyModal(false);
        setFeedback(null);
      }, 1000);
    } else {
      setFeedback({ text: res.message, isError: true });
    }
  };

  const activePet = visiblePets.find((m) => m.id_mascota === selectedPetId) || visiblePets[0];
  const opcionActiva = mascotasFiltradas.some((m) => m.id_mascota === activePet?.id_mascota) ? activePet?.id_mascota : '';
  const activeOwner = activePet ? propietarios.find((p) => p.id_propietario === activePet.id_propietario) : null;
  const petDoses = historiaVacunas.filter((h) => h.id_mascota === activePet?.id_mascota);

  const today = new Date();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-vet-navy tracking-tight flex items-center gap-2">
            <Syringe className="w-6 h-6 text-vet-navy" />
            <span>Control de Vacunas y Carné Digital</span>
          </h2>
          <p className="text-xs text-vet-muted mt-0.5">
            Registro de biológicos con trazabilidad por lote, cálculo automático de refuerzo y carné exportable.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl border border-vet-border bg-vet-surface hover:bg-vet-surface text-vet-muted text-xs font-bold flex items-center gap-1.5 shadow-none"
          >
            <Printer className="w-4 h-4 text-vet-muted" />
            <span>Imprimir Carné</span>
          </button>

          {currentRole !== 'PROPIETARIO' && (!sesionReal || currentRole !== 'RECEPCIONISTA') && (
            <button
              onClick={() => {
                setProductoVacuna(0);
                setLoteVacuna(0);
                setFeedback(null);
                setVacForm({
                  id_mascota: activePet?.id_mascota ?? 0,
                  id_vacuna: vacunas[0]?.id_vacuna || 1,
                  id_veterinario: veterinarios.find((vet) => vet.id_usuario === currentUser.id_usuario)?.id_veterinario
                    ?? veterinarios[0]?.id_veterinario ?? 0,
                  lote: sesionReal ? '' : `BIO-2026-${Math.floor(100 + Math.random() * 900)}`,
                  fecha_aplicacion: todayStr,
                  fecha_refuerzo: sesionReal ? '' : calculateBooster(vacunas[0]?.id_vacuna || 1, todayStr),
                  observaciones: sesionReal ? '' : 'Buena tolerancia al biológico.',
                });
                setShowApplyModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-none "
            >
              <Plus className="w-4 h-4" />
              <span>Aplicar Vacuna</span>
            </button>
          )}
        </div>
      </div>

      {/* Pet Selector */}
      <section aria-label="Búsqueda de carné de vacunación" className="grid gap-3 rounded-lg border border-vet-border bg-vet-surface p-[16px] md:grid-cols-2 print:hidden">
        <div className="min-w-0 space-y-2">
          <label htmlFor="buscar-mascota-vacunacion" className="block text-sm font-semibold text-vet-navy">Buscar mascota</label>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-vet-muted" />
              <input id="buscar-mascota-vacunacion" type="search" value={busquedaMascota}
                onChange={(e) => setBusquedaMascota(e.target.value)} placeholder="Nombre, expediente o microchip"
                className="w-full rounded-lg border border-vet-border bg-vet-ice py-2 pr-3 pl-9 text-sm text-vet-navy focus-visible:outline-2 focus-visible:outline-vet-emerald" />
            </div>
            {busquedaMascota && (
              <button type="button" onClick={() => setBusquedaMascota('')} className="vetsoft-row-control rounded-lg border border-vet-border px-3 text-sm text-vet-navy hover:bg-vet-ice">
                Limpiar
              </button>
            )}
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <label htmlFor="mascota-carne" className="block text-sm font-semibold text-vet-navy">Mascota para el carné</label>
          <select id="mascota-carne" value={opcionActiva} disabled={mascotasFiltradas.length === 0}
            onChange={(e) => setSelectedPetId(Number(e.target.value))}
            className="w-full rounded-lg border border-vet-border bg-vet-surface px-3 py-2 text-sm text-vet-navy disabled:opacity-60">
            {opcionActiva === '' && (
              <option value="" disabled>{mascotasFiltradas.length ? 'Selecciona una mascota' : 'Sin mascotas disponibles'}</option>
            )}
            {mascotasFiltradas.map((m) => (
              <option key={m.id_mascota} value={m.id_mascota}>
                {m.nombre} ({m.especie} - {m.raza}) [{m.codigo_expediente}]
              </option>
            ))}
          </select>
        </div>
        {hayBusqueda && (
          <div className="space-y-2 md:col-span-2">
            <p role="status" className="text-xs text-vet-muted">
              {mascotasFiltradas.length === 0 ? 'No se encontraron mascotas.' : 'Elige una mascota para ver su carné.'}
            </p>
            {mascotasFiltradas.length > 0 && (
              <ul aria-label="Mascotas encontradas" className="max-h-64 divide-y divide-vet-border overflow-y-auto rounded-lg border border-vet-border">
                {mascotasFiltradas.map((mascota) => (
                  <li key={mascota.id_mascota}>
                    <button type="button" onClick={() => {
                      setSelectedPetId(mascota.id_mascota);
                      setBusquedaMascota('');
                      document.getElementById('mascota-carne')?.focus();
                    }} className="block w-full px-3 py-2 text-left text-sm text-vet-navy hover:bg-vet-ice focus-visible:outline-2 focus-visible:-outline-offset-2">
                      <span className="font-semibold">{mascota.nombre}</span>
                      <span className="block text-xs text-vet-muted wrap-anywhere">{mascota.especie} · {mascota.codigo_expediente}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Digital Vaccination Card Presentation */}
      {activePet && (
        <div className="bg-vet-surface rounded-lg border border-vet-border p-6 md:p-8 shadow-none relative overflow-hidden">
          {/* Watermark badge */}
          <div className="absolute right-4 top-4 opacity-10 pointer-events-none">
            <Syringe className="w-48 h-48 text-vet-navy" />
          </div>

          {/* Card Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-vet-border pb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg bg-vet-navy text-white flex items-center justify-center font-black text-2xl shadow-none ">
                {activePet.especie === 'Canino' ? '🐕' : '🐈'}
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-vet-navy bg-vet-ice text-vet-navy px-2.5 py-0.5 rounded-full border border-vet-border">
                  Carné Oficial Digital de Inmunización
                </span>
                <h3 className="text-2xl font-black text-vet-navy mt-1">{activePet.nombre}</h3>
                <p className="text-xs text-vet-muted font-mono">
                  Expediente: <strong className="text-vet-navy">{activePet.codigo_expediente}</strong> • Microchip:{' '}
                  <strong className="text-vet-navy">{activePet.microchip_id || 'Sin microchip'}</strong>
                </p>
              </div>
            </div>

            {/* QR Simulation & Status */}
            <div className="flex items-center gap-4 bg-vet-surface p-3 rounded-lg border border-vet-border">
              <div className="w-14 h-14 bg-vet-surface p-1 rounded-xl border border-vet-border flex items-center justify-center shadow-none">
                <QrCode className="w-12 h-12 text-vet-navy" />
              </div>
              <div className="text-xs">
                <span className="text-vet-muted block text-[10px]">Tutor Registrado:</span>
                <span className="font-bold text-vet-navy">
                  {activeOwner ? `${activeOwner.nombres} ${activeOwner.apellidos}` : 'N/A'}
                </span>
                <span className="text-[10px] text-vet-muted block">CC: {activeOwner?.cedula_documento}</span>
              </div>
            </div>
          </div>

          {/* Doses Table */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-vet-navy uppercase tracking-wider">
                Registro de Dosis y Biológicos Aplicados
              </h4>
              <span className="text-xs text-vet-muted font-semibold">{petDoses.length} dosis registradas</span>
            </div>

            {petDoses.length === 0 ? (
              <div className="p-8 text-center bg-vet-surface rounded-lg border border-vet-border text-xs text-vet-muted">
                Este paciente no registra vacunas aplicadas en el sistema.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-vet-border text-[11px] font-bold text-vet-muted uppercase tracking-wider bg-vet-surface">
                      <th className="py-2.5 px-3">Biológico / Vacuna</th>
                      <th className="py-2.5 px-3">Laboratorio / Marca</th>
                      <th className="py-2.5 px-3 font-mono">Lote</th>
                      <th className="py-2.5 px-3">Fecha Aplicación</th>
                      <th className="py-2.5 px-3">Próximo Refuerzo</th>
                      <th className="py-2.5 px-3">Estado Refuerzo</th>
                      <th className="py-2.5 px-3">Médico Tratante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {petDoses.map((dose) => {
                      const vac = vacunas.find((v) => v.id_vacuna === dose.id_vacuna);
                      const vet = veterinarios.find((v) => v.id_veterinario === dose.id_veterinario);

                      // Status of booster
                      let statusBadge = { label: 'Al Día', bg: 'bg-vet-ice text-vet-navy' };
                      if (dose.fecha_refuerzo) {
                        const boosterDate = new Date(dose.fecha_refuerzo);
                        const diffDays = Math.ceil((boosterDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

                        if (diffDays < 0) {
                          statusBadge = { label: 'Vencida', bg: 'bg-red-100 text-red-800' };
                        } else if (diffDays <= 30) {
                          statusBadge = {
                            label: `Vence en ${diffDays} días`,
                            bg: 'bg-amber-100 text-amber-800 animate-pulse',
                          };
                        }
                      }

                      return (
                        <tr key={dose.id_historia_vacuna} className="hover:bg-vet-surface/60">
                          <td className="py-3 px-3 font-bold text-vet-navy">{vac?.nombre || 'Vacuna'}</td>
                          <td className="py-3 px-3 text-vet-muted">{vac?.marca || 'N/A'}</td>
                          <td className="py-3 px-3 font-mono font-bold text-vet-navy">{dose.lote}</td>
                          <td className="py-3 px-3 text-vet-muted">{dose.fecha_aplicacion}</td>
                          <td className="py-3 px-3 font-bold text-vet-navy">{dose.fecha_refuerzo || 'N/A'}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge.bg}`}>
                              {statusBadge.label}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-vet-muted font-medium">
                            {vet?.nombres} ({vet?.tarjeta_profesional})
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Professional Seal / Footer */}
          <div className="mt-8 pt-6 border-t border-vet-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-vet-muted">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-vet-navy" />
              <span>Certificado digital avalado por la Dirección Médica de VETSOFT.</span>
            </div>
            <div className="text-right">
              <span className="block font-bold text-vet-navy">Clínica Veterinaria Central</span>
              <span className="text-[10px] text-vet-muted">Generado el: {new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Aplicar Vacuna */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-vet-surface/60 backdrop-blur-xs p-4">
          <div className="bg-vet-surface rounded-lg shadow-2xl max-w-lg w-full border border-vet-border max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="px-6 py-4 bg-vet-ice text-vet-navy border-b border-vet-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Syringe className="w-5 h-5 text-vet-navy" />
                <h3 className="font-bold text-base">Aplicación de Vacuna</h3>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-vet-muted hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApply} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-vet-muted mb-1">Paciente</label>
                <div className="p-2 bg-vet-surface border border-vet-border rounded-lg font-bold text-vet-navy">
                  {activePet?.nombre} ({activePet?.especie}) - {activePet?.codigo_expediente}
                </div>
              </div>

              <div>
                <label htmlFor="aplicacion-vacuna" className="block font-semibold text-vet-muted mb-1">Vacuna</label>
                {sesionReal ? <select id="aplicacion-vacuna" required value={productoVacuna || ''}
                  onChange={(e) => {
                    setProductoVacuna(Number(e.target.value));
                    setLoteVacuna(0);
                    setFeedback(null);
                  }}
                  className="w-full p-2 border border-vet-border rounded-lg"
                >
                  <option value="">Selecciona una vacuna del inventario</option>
                  {vacunasDisponibles.map((producto) => (
                    <option key={producto.id_producto} value={producto.id_producto}>{producto.nombre}</option>
                  ))}
                </select> : <select id="aplicacion-vacuna"
                  value={vacForm.id_vacuna}
                  onChange={(e) => handleVacunaSelect(Number(e.target.value))}
                  className="w-full p-2 border border-vet-border rounded-lg"
                >
                  {vacunas.map((v) => (
                    <option key={v.id_vacuna} value={v.id_vacuna}>
                      {v.nombre} ({v.marca}) - Refuerzo sugerido cada {v.dias_refuerzo_sugeridos} días
                    </option>
                  ))}
                </select>}
                {sesionReal && !vacunasDisponibles.length && (
                  <p className="mt-2 text-vet-muted">Para esta fecha no hay vacunas con lotes vigentes y unidades disponibles. Revisa los lotes en Inventario.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="aplicacion-lote" className="block font-semibold text-vet-muted mb-1">Lote</label>
                  {sesionReal ? (
                    <select id="aplicacion-lote" required disabled={!lotesDeVacuna.length} value={loteVacuna || ''}
                      onChange={(e) => setLoteVacuna(Number(e.target.value))}
                      className="w-full p-2 border border-vet-border rounded-lg">
                      <option value="">Selecciona el lote</option>
                      {lotesDeVacuna.map((lote) => (
                        <option key={lote.id_lote} value={lote.id_lote}>{lote.codigo_lote} · vence {lote.fecha_vencimiento}</option>
                      ))}
                    </select>
                  ) : <input
                    id="aplicacion-lote"
                    type="text"
                    required
                    value={vacForm.lote}
                    onChange={(e) => setVacForm({ ...vacForm, lote: e.target.value })}
                    className="w-full p-2 border border-vet-border rounded-lg font-mono font-bold"
                  />}
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Médico Veterinario</label>
                  <select
                    value={vacForm.id_veterinario}
                    onChange={(e) => setVacForm({ ...vacForm, id_veterinario: Number(e.target.value) })}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  >
                    {veterinarios.map((v) => (
                      <option key={v.id_veterinario} value={v.id_veterinario}>
                        {v.nombres} {v.apellidos}{v.tarjeta_profesional && ` (${v.tarjeta_profesional})`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Fecha de Aplicación</label>
                  <input
                    type="date"
                    required
                    max={todayStr}
                    value={vacForm.fecha_aplicacion}
                    onChange={(e) => handleAppDateChange(e.target.value)}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">
                    {sesionReal ? 'Próximo refuerzo (opcional)' : 'Próximo refuerzo'}
                  </label>
                  <input
                    type="date"
                    required={!sesionReal}
                    min={vacForm.fecha_aplicacion}
                    value={vacForm.fecha_refuerzo}
                    onChange={(e) => setVacForm({ ...vacForm, fecha_refuerzo: e.target.value })}
                    className="w-full p-2 border border-vet-border rounded-lg bg-vet-ice text-vet-navy/50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-vet-muted mb-1">Observaciones</label>
                <input
                  type="text"
                  value={vacForm.observaciones}
                  onChange={(e) => setVacForm({ ...vacForm, observaciones: e.target.value })}
                  placeholder="ej. Aplicación subcutánea sin reacciones inmediatas"
                  className="w-full p-2 border border-vet-border rounded-lg"
                />
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                    feedback.isError
                      ? 'bg-red-50 text-red-800 border border-red-200'
                      : 'bg-vet-ice text-vet-navy border border-vet-border'
                  }`}
                >
                  {feedback.isError ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-vet-navy" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 border border-vet-border text-vet-muted rounded-lg font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoDosis || feedback?.isError === false || (sesionReal && (!loteSeleccionado || !vacForm.id_veterinario))}
                  className="px-4 py-2 bg-vet-emerald hover:bg-vet-emerald-hover text-white rounded-lg font-bold"
                >
                  Registrar en Carné
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
