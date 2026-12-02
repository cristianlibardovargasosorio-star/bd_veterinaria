import React, { useEffect, useState } from 'react';
import { useStore } from '../../db/store';
import { kilosALibras, librasAKilos, mostrarPesoEnLibras } from '../../utils/peso';
import { eliminarPacienteApi, guardarPaciente, vincularTutorPendienteApi } from '../../services/pacientesApiService';
import { Mascota } from '../../types';
import { ActiveTab } from '../Sidebar';
import { FotoMascota } from '../common/FotoMascota';
import {
  PawPrint,
  Search,
  Plus,
  QrCode,
  Calendar,
  FileText,
  Syringe,
  Sparkles,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Phone,
  MapPin,
  IdCard,
} from 'lucide-react';

interface PacientesViewProps {
  onNavigateTab: (tab: ActiveTab) => void;
  requestedPetId?: number | null;
  onPatientOpened?: () => void;
  onSelectPetForCard?: (idMascota: number) => void;
}

export const PacientesView: React.FC<PacientesViewProps> = ({
  onNavigateTab,
  requestedPetId,
  onPatientOpened,
  onSelectPetForCard,
}) => {
  const {
    mascotas,
    propietarios,
    consultas,
    historiaVacunas,
    fichasIA,
    currentUser,
    currentRole,
    registrarMascota,
    sesionReal,
    jwtToken,
    cargandoPacientes,
    errorPacientes,
    recargarPacientes,
  } = useStore();
  const tutoresElegibles = propietarios.filter((tutor) => tutor.elegible !== false);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterEspecie, setFilterEspecie] = useState('TODAS');
  const [selectedPet, setSelectedPet] = useState<Mascota | null>(null);
  useEffect(() => {
    if (requestedPetId == null) return;
    const mascota = mascotas.find((item) => item.id_mascota === requestedPetId);
    if (!mascota) return;
    setSelectedPet(mascota);
    onPatientOpened?.();
  }, [mascotas, requestedPetId, onPatientOpened]);
  const correoPendiente = propietarios.find((tutor) => tutor.id_propietario === selectedPet?.id_propietario)?.correo_pendiente;
  const [vinculandoTutor, setVinculandoTutor] = useState(false);
  const [avisoVinculo, setAvisoVinculo] = useState<string | null>(null);
  const [editandoPaciente, setEditandoPaciente] = useState(false);
  const [eliminandoPaciente, setEliminandoPaciente] = useState(false);
  const [errorExpediente, setErrorExpediente] = useState<string | null>(null);

  // Modals state
  const [showNewPetModal, setShowNewPetModal] = useState(false);
  const [guardandoPaciente, setGuardandoPaciente] = useState(false);
  const [correoTutor, setCorreoTutor] = useState('');
  const [modalFeedback, setModalFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  // Form New Pet
  const [petForm, setPetForm] = useState({
    id_propietario: tutoresElegibles.length ? 0 : -1,
    codigo_expediente: `EXP-2026-${String(mascotas.length + 1).padStart(3, '0')}`,
    nombre: '',
    especie: 'Canino',
    raza: '',
    fecha_nacimiento: '2024-01-01',
    genero: 'MACHO' as Mascota['genero'],
    peso_lb: kilosALibras(10),
    microchip_id: '',
    estado_salud: 'SANO',
    activo: true,
  });

  // Form New Owner
  const [ownerForm, setOwnerForm] = useState({
    cedula_documento: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    direccion: '',
    id_usuario: null as number | null,
  });

  // Filter for Owner Role
  const ownerRecord = propietarios.find((p) => p.id_usuario === currentUser.id_usuario);
  const displayedPets = (
    currentRole === 'PROPIETARIO'
      ? mascotas.filter((m) => m.id_propietario === ownerRecord?.id_propietario)
      : mascotas
  ).filter((m) => {
    const owner = propietarios.find((p) => p.id_propietario === m.id_propietario);
    const matchesSearch =
      m.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.codigo_expediente.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.microchip_id && m.microchip_id.includes(searchTerm)) ||
      (owner &&
        (owner.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
          owner.cedula_documento.includes(searchTerm)));

    const matchesEspecie = filterEspecie === 'TODAS' || m.especie === filterEspecie;
    return matchesSearch && matchesEspecie;
  });

  // Handlers
  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalFeedback(null);
    if (!petForm.nombre.trim()) {
      setModalFeedback({ text: 'El nombre del paciente es obligatorio', isError: true });
      return;
    }

    const tutor = petForm.id_propietario === -1 ? {
      ...ownerForm,
      cedula_documento: ownerForm.cedula_documento.trim(),
      nombres: ownerForm.nombres.trim(),
      apellidos: ownerForm.apellidos.trim(),
      telefono: ownerForm.telefono.trim(),
      direccion: ownerForm.direccion.trim(),
    } : undefined;

    if (!sesionReal && tutor && Object.values(tutor).some((value) => value === '')) {
      setModalFeedback({ text: 'Completa los datos del tutor.', isError: true });
      return;
    }

    let res: { success: boolean; message: string };
    const { peso_lb, ...datosMascota } = petForm;
    const mascota = { ...datosMascota, peso_kg: librasAKilos(peso_lb) };
    if (sesionReal) {
      if (!jwtToken) return;
      setGuardandoPaciente(true);
      try {
        await guardarPaciente(jwtToken, mascota, tutor && { ...tutor, correo: correoTutor.trim() },
          editandoPaciente ? selectedPet?.id_mascota : undefined);
        recargarPacientes();
        if (editandoPaciente) {
          setShowNewPetModal(false);
          setSelectedPet(null);
          return;
        }
        res = { success: true, message: 'Paciente guardado en VetSoft.' };
      } catch (error) {
        res = { success: false, message: (error as Error).message };
      } finally {
        setGuardandoPaciente(false);
      }
    } else {
      res = registrarMascota(mascota, tutor);
    }
    if (res.success) {
      setModalFeedback({ text: res.message, isError: false });
      setTimeout(() => {
        setShowNewPetModal(false);
        setModalFeedback(null);
        setCorreoTutor('');
        setOwnerForm({
          cedula_documento: '',
          nombres: '',
          apellidos: '',
          telefono: '',
          direccion: '',
          id_usuario: null,
        });
        setPetForm({
          id_propietario: 0,
          codigo_expediente: `EXP-2026-${String(mascotas.length + 2).padStart(3, '0')}`,
          nombre: '',
          especie: 'Canino',
          raza: '',
          fecha_nacimiento: '2024-01-01',
          genero: 'MACHO',
          peso_lb: kilosALibras(10),
          microchip_id: '',
          estado_salud: 'SANO',
          activo: true,
        });
      }, 1000);
    } else {
      setModalFeedback({ text: res.message, isError: true });
    }
  };

  const editarExpediente = (paciente: Mascota) => {
    setPetForm({
      ...paciente,
      id_propietario: tutoresElegibles.some((tutor) => tutor.id_propietario === paciente.id_propietario)
        ? paciente.id_propietario : 0,
      peso_lb: kilosALibras(paciente.peso_kg),
      microchip_id: paciente.microchip_id ?? '',
    });
    setCorreoTutor('');
    setOwnerForm({ cedula_documento: '', nombres: '', apellidos: '', telefono: '', direccion: '', id_usuario: null });
    setModalFeedback(null);
    setEditandoPaciente(true);
    setShowNewPetModal(true);
  };

  const eliminarExpediente = async (paciente: Mascota) => {
    if (!jwtToken || eliminandoPaciente) return;
    if (!window.confirm(`¿Eliminar a ${paciente.nombre} de forma permanente? También se eliminarán sus citas, consultas, vacunas, fichas y facturas vinculadas a sus citas.`)) return;
    setErrorExpediente(null);
    setEliminandoPaciente(true);
    try {
      await eliminarPacienteApi(jwtToken, paciente.id_mascota);
      setSelectedPet(null);
      recargarPacientes();
    } catch (error) {
      setErrorExpediente((error as Error).message);
    } finally {
      setEliminandoPaciente(false);
    }
  };

  const vincularCuentaDelTutor = async (id: number, correo: string) => {
    if (!jwtToken || vinculandoTutor) return;
    if (!window.confirm(`¿Confirmas que ${correo} pertenece al tutor? Al vincular la cuenta, podrá ver las mascotas registradas a su nombre en el portal.`)) return;
    setErrorExpediente(null);
    setAvisoVinculo(null);
    setVinculandoTutor(true);
    try {
      await vincularTutorPendienteApi(jwtToken, id, correo);
      setAvisoVinculo('Cuenta vinculada. El tutor ya puede consultar sus mascotas en el portal.');
      recargarPacientes();
    } catch (error) {
      setErrorExpediente((error as Error).message);
    } finally {
      setVinculandoTutor(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-vet-navy tracking-tight flex items-center gap-2">
            <PawPrint className="w-6 h-6 text-vet-navy" />
            <span>Gestión de Pacientes y Expedientes</span>
          </h2>
          <p className="text-xs text-vet-muted mt-0.5">
            Registro unificado con código único de expediente, microchip y vinculación a tutor legal.
          </p>
        </div>

        {currentRole !== 'PROPIETARIO' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditandoPaciente(false);
                setModalFeedback(null);
                setPetForm({
                  id_propietario: tutoresElegibles.length ? 0 : -1, codigo_expediente: '',
                  nombre: '', especie: 'Canino', raza: '', fecha_nacimiento: '2024-01-01',
                  genero: 'MACHO', peso_lb: kilosALibras(10), microchip_id: '', estado_salud: 'SANO', activo: true,
                });
                if (sesionReal) {
                  setPetForm((form) => ({
                    ...form, codigo_expediente: `EXP-${crypto.randomUUID().toUpperCase()}`,
                    id_propietario: tutoresElegibles.length ? 0 : -1,
                  }));
                } else {
                  setPetForm((form) => ({ ...form, codigo_expediente: `EXP-2026-${String(mascotas.length + 1).padStart(3, '0')}` }));
                }
                setShowNewPetModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-none  transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo paciente</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-vet-surface rounded-lg border border-vet-border shadow-none flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-vet-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, expediente, microchip o cédula..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-vet-border text-xs focus:outline-hidden focus:border-vet-navy focus:ring-1 focus:ring-vet-emerald/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-vet-muted font-semibold shrink-0">Especie:</span>
          {['TODAS', 'Canino', 'Felino'].map((esp) => (
            <button
              key={esp}
              onClick={() => setFilterEspecie(esp)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filterEspecie === esp
                  ? 'bg-vet-emerald text-white'
                  : 'bg-vet-ice text-vet-muted hover:bg-vet-ice'
              }`}
            >
              {esp}
            </button>
          ))}
        </div>
      </div>

      {/* Pacientes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedPets.map((pet) => {
          const owner = propietarios.find((p) => p.id_propietario === pet.id_propietario);
          const petConsultas = consultas.filter((c) => c.id_mascota === pet.id_mascota);
          const petVacunas = historiaVacunas.filter((v) => v.id_mascota === pet.id_mascota);

          return (
            <div
              key={pet.id_mascota}
              onClick={() => { setErrorExpediente(null); setAvisoVinculo(null); setSelectedPet(pet); }}
              className="bg-vet-surface rounded-lg border border-vet-border hover:border-vet-border p-5 shadow-none hover:shadow-none transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <FotoMascota id={pet.id_mascota} nombre={pet.nombre} especie={pet.especie} tieneFoto={pet.tiene_foto}
                      token={sesionReal ? jwtToken : null} onGuardada={recargarPacientes} />
                    <div>
                      <h3 className="font-bold text-base text-vet-navy group-hover:text-vet-navy transition-colors">
                        {pet.nombre}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-vet-muted">
                        <span>{pet.especie}</span>
                        <span>•</span>
                        <span>{pet.raza}</span>
                      </div>
                    </div>
                  </div>

                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-vet-surface text-vet-navy">
                    {pet.codigo_expediente}
                  </span>
                </div>

                <div className="p-3 bg-vet-surface rounded-xl space-y-1.5 text-xs text-vet-muted">
                  <div className="flex justify-between">
                    <span className="text-vet-muted">Tutor:</span>
                    <span className="font-bold text-vet-navy">
                      {owner ? `${owner.nombres} ${owner.apellidos}` : 'No asignado'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-vet-muted">Microchip:</span>
                    <span className="font-mono font-medium text-vet-muted">
                      {pet.microchip_id || 'Sin microchip'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-vet-muted">Peso actual:</span>
                    <span className="font-bold text-vet-navy">{mostrarPesoEnLibras(pet.peso_kg)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-vet-muted">Estado de salud:</span>
                    <span className="px-1.5 py-0.2 rounded font-bold text-[10px] bg-vet-ice text-vet-navy">
                      {pet.estado_salud}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-vet-muted">
                <div className="flex items-center gap-3">
                  <span title="Consultas registradas">🩺 {petConsultas.length}</span>
                  <span title="Dosis de vacunas aplicadas">💉 {petVacunas.length}</span>
                </div>
                <span className="text-vet-navy font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                  Ver expediente <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>

            </div>
          );
        })}
      </div>

      {cargandoPacientes && <p role="status" className="p-4">Cargando pacientes…</p>}
      {errorPacientes && (
        <div role="alert" className="p-4">
          <p>{errorPacientes}</p>
          <button type="button" className="underline" onClick={recargarPacientes}>Volver a cargar</button>
        </div>
      )}
      {!cargandoPacientes && !errorPacientes && displayedPets.length === 0 && (
        <div className="p-12 text-center bg-vet-surface rounded-lg border border-vet-border">
          <PawPrint className="w-12 h-12 text-vet-muted mx-auto mb-2" />
          <h3 className="font-bold text-vet-muted">No se encontraron pacientes</h3>
          <p className="text-xs text-vet-muted mt-1">
            {currentRole === 'PROPIETARIO' && !mascotas.length
              ? 'La clínica puede vincular una mascota a tu cuenta usando tu correo.'
              : 'Prueba con otro término de búsqueda.'}
          </p>
        </div>
      )}

      {/* Selected Pet Drawer / Modal */}
      {selectedPet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-vet-surface/60 backdrop-blur-xs p-4">
          <div className="bg-vet-surface rounded-lg shadow-2xl max-w-2xl w-full border border-vet-border overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-vet-ice text-vet-navy border-b border-vet-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <FotoMascota key={selectedPet.id_mascota} id={selectedPet.id_mascota} nombre={selectedPet.nombre} especie={selectedPet.especie}
                  tieneFoto={mascotas.find((pet) => pet.id_mascota === selectedPet.id_mascota)?.tiene_foto}
                  token={sesionReal ? jwtToken : null} onGuardada={recargarPacientes} />
                <div>
                  <h3 className="font-black text-lg">{selectedPet.nombre}</h3>
                  <p className="text-xs text-vet-navy font-mono">
                    Expediente {selectedPet.codigo_expediente} • Microchip: {selectedPet.microchip_id || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                disabled={eliminandoPaciente || vinculandoTutor}
                onClick={() => setSelectedPet(null)}
                className="text-vet-muted hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Pet Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-vet-surface rounded-xl border border-vet-border">
                  <span className="text-vet-muted block text-[10px]">Especie / Raza</span>
                  <span className="font-bold text-vet-navy">{selectedPet.especie} - {selectedPet.raza}</span>
                </div>
                <div className="p-3 bg-vet-surface rounded-xl border border-vet-border">
                  <span className="text-vet-muted block text-[10px]">Género</span>
                  <span className="font-bold text-vet-navy">{selectedPet.genero}</span>
                </div>
                <div className="p-3 bg-vet-surface rounded-xl border border-vet-border">
                  <span className="text-vet-muted block text-[10px]">Peso Actual</span>
                  <span className="font-bold text-vet-navy">{mostrarPesoEnLibras(selectedPet.peso_kg)}</span>
                </div>
                <div className="p-3 bg-vet-surface rounded-xl border border-vet-border">
                  <span className="text-vet-muted block text-[10px]">Nacimiento</span>
                  <span className="font-bold text-vet-navy">{selectedPet.fecha_nacimiento}</span>
                </div>
              </div>

              {/* Owner info */}
              {(() => {
                const owner = propietarios.find((p) => p.id_propietario === selectedPet.id_propietario);
                return (
                  <div className="p-4 rounded-xl border border-vet-border bg-vet-surface/50 space-y-2">
                    <div className="text-xs font-bold text-vet-muted uppercase tracking-wider flex items-center gap-1.5">
                      <IdCard className="w-4 h-4 text-vet-navy" />
                      <span>Datos del Tutor Legal</span>
                    </div>
                    {owner ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-vet-muted">Nombre: </span>
                          <strong className="text-vet-navy">{owner.nombres} {owner.apellidos}</strong>
                        </div>
                        <div>
                          <span className="text-vet-muted">Cédula/Documento: </span>
                          <strong className="text-vet-navy font-mono">{owner.cedula_documento}</strong>
                        </div>
                        <div className="flex items-center gap-1 text-vet-muted">
                          <Phone className="w-3.5 h-3.5 text-vet-muted" />
                          <span>{owner.telefono}</span>
                        </div>
                        <div className="flex items-center gap-1 text-vet-muted">
                          <MapPin className="w-3.5 h-3.5 text-vet-muted" />
                          <span className="truncate">{owner.direccion}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-red-500">Sin tutor asociado</p>
                    )}
                  </div>
                );
              })()}

              {/* Quick Clinical History */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-vet-muted uppercase tracking-wider">
                  Historial de Consultas Médicas
                </div>
                {consultas.filter((c) => c.id_mascota === selectedPet.id_mascota).length === 0 ? (
                  <div className="p-4 text-center bg-vet-surface rounded-xl text-xs text-vet-muted">
                    No registra consultas médicas previas.
                  </div>
                ) : (
                  consultas
                    .filter((c) => c.id_mascota === selectedPet.id_mascota)
                    .map((con) => (
                      <div
                        key={con.id_consulta}
                        className="p-3.5 rounded-xl border border-vet-border bg-vet-surface space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-vet-navy">Consulta #{con.id_consulta}</span>
                          <span className="text-vet-muted">{new Date(con.fecha_consulta).toLocaleDateString()}</span>
                        </div>
                        <p className="font-semibold text-vet-navy">Dx: {con.diagnostico}</p>
                        <p className="text-vet-muted text-[11px]">Tx: {con.tratamiento_recetado}</p>
                      </div>
                    ))
                )}
              </div>
            </div>

            {errorExpediente && <p role="alert" className="px-6 py-2 text-sm text-vet-danger-ink">{errorExpediente}</p>}
            {avisoVinculo && <p role="status" className="px-6 py-2 text-sm text-vet-navy">{avisoVinculo}</p>}
            <div className="px-6 py-3 bg-vet-ice border-t border-vet-border flex flex-wrap items-center justify-between gap-2 shrink-0">
              {sesionReal && currentRole !== 'PROPIETARIO' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={eliminandoPaciente || vinculandoTutor} onClick={() => editarExpediente(selectedPet)} className="rounded-lg border border-vet-border px-3 py-1.5 text-xs font-bold">
                    Editar expediente
                  </button>
                  {correoPendiente && (
                    <button type="button" disabled={eliminandoPaciente || vinculandoTutor || Boolean(avisoVinculo)}
                      onClick={() => void vincularCuentaDelTutor(selectedPet.id_mascota, correoPendiente)}
                      className="rounded-lg border border-vet-border px-3 py-1.5 text-xs font-bold">
                      {vinculandoTutor ? 'Vinculando…' : 'Vincular cuenta del tutor'}
                    </button>
                  )}
                  <button type="button" disabled={eliminandoPaciente || vinculandoTutor} onClick={() => void eliminarExpediente(selectedPet)} className="rounded-lg border border-vet-danger/30 px-3 py-1.5 text-xs font-bold text-vet-danger-ink enabled:hover:bg-vet-danger-soft disabled:opacity-60">
                    {eliminandoPaciente ? 'Eliminando…' : 'Eliminar mascota'}
                  </button>
                </div>
              )}
              <button
                onClick={() => {
                  if (onSelectPetForCard) onSelectPetForCard(selectedPet.id_mascota);
                  onNavigateTab('vacunacion');
                }}
                className="px-3 py-1.5 bg-vet-surface hover:bg-vet-ice text-vet-navy rounded-lg text-xs font-bold border border-vet-border flex items-center gap-1.5"
              >
                <Syringe className="w-3.5 h-3.5 text-vet-navy" />
                <span>Ver Carné de Vacunas</span>
              </button>

              {currentRole !== 'PROPIETARIO' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onNavigateTab('citas');
                    }}
                    className="px-3.5 py-1.5 bg-vet-surface hover:bg-vet-ice text-vet-navy hover:text-vet-navy border border-vet-border rounded-full text-xs font-medium transition-colors"
                  >
                    Agendar Cita
                  </button>
                  <button
                    onClick={() => {
                      onNavigateTab('consultas');
                    }}
                    className="px-3.5 py-1.5 bg-vet-emerald hover:bg-vet-emerald-hover text-white rounded-full text-xs font-medium transition-colors"
                  >
                    Iniciar Consulta
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar Paciente (RF05) */}
      {showNewPetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-vet-surface/60 backdrop-blur-xs p-4">
          <div className="bg-vet-surface rounded-lg shadow-2xl max-w-xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto border border-vet-border">
            <div className="px-6 py-4 bg-vet-ice text-vet-navy border-b border-vet-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PawPrint className="w-5 h-5 text-vet-navy" />
                <h3 className="font-bold text-base">{editandoPaciente ? 'Editar expediente' : 'Registrar mascota y tutor'}</h3>
              </div>
              <button
                disabled={guardandoPaciente}
                onClick={() => setShowNewPetModal(false)}
                className="text-vet-muted hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePet} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-vet-muted mb-1">
                    Código de Expediente (Único)
                  </label>
                  <input
                    type="text"
                    required={!editandoPaciente}
                    readOnly={editandoPaciente}
                    value={petForm.codigo_expediente}
                    onChange={(e) => setPetForm({ ...petForm, codigo_expediente: e.target.value })}
                    className="w-full p-2 border border-vet-border rounded-lg font-mono font-bold uppercase"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Nombre del Paciente</label>
                  <input
                    type="text"
                    required
                    value={petForm.nombre}
                    onChange={(e) => setPetForm({ ...petForm, nombre: e.target.value })}
                    placeholder="ej. Bruno"
                    className="w-full p-2 border border-vet-border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Especie</label>
                  <select
                    value={petForm.especie}
                    onChange={(e) => setPetForm({ ...petForm, especie: e.target.value })}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  >
                    <option value="Canino">Canino</option>
                    <option value="Felino">Felino</option>
                    <option value="Ave">Ave</option>
                    <option value="Roedor">Roedor</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Raza</label>
                  <input
                    type="text"
                    required={!editandoPaciente}
                    value={petForm.raza}
                    onChange={(e) => setPetForm({ ...petForm, raza: e.target.value })}
                    placeholder="ej. Labrador, Mestizo, etc."
                    className="w-full p-2 border border-vet-border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Género</label>
                  <select
                    value={petForm.genero}
                    onChange={(e) => setPetForm({ ...petForm, genero: e.target.value as any })}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  >
                    {editandoPaciente && <option value="">Sin registrar</option>}
                    <option value="MACHO">MACHO</option>
                    <option value="HEMBRA">HEMBRA</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="paciente-peso" className="block font-semibold text-vet-muted mb-1">Peso (lb)</label>
                  <input
                    id="paciente-peso"
                    type="number"
                    step="0.01"
                    min="0.02"
                    max="2204.60"
                    required={!editandoPaciente}
                    value={petForm.peso_lb || ''}
                    onChange={(e) => setPetForm({ ...petForm, peso_lb: e.target.valueAsNumber || 0 })}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-vet-muted mb-1">Fecha de Nacimiento</label>
                  <input
                    type="date"
                    required={!editandoPaciente}
                    value={petForm.fecha_nacimiento}
                    onChange={(e) => setPetForm({ ...petForm, fecha_nacimiento: e.target.value })}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-vet-muted mb-1">Microchip ID (Opcional)</label>
                  <input
                    type="text"
                    value={petForm.microchip_id}
                    onChange={(e) => setPetForm({ ...petForm, microchip_id: e.target.value })}
                    placeholder="ej. 985141002948123"
                    className="w-full p-2 border border-vet-border rounded-lg font-mono"
                  />
                </div>
              </div>

              <fieldset className="space-y-3 rounded-xl border border-vet-border p-3">
                <legend className="px-1 text-sm font-semibold text-vet-navy">Datos del tutor</legend>
                <label className="block space-y-1 text-xs font-semibold text-vet-muted">
                  Tutor de la mascota
                  <select
                    required
                    value={petForm.id_propietario || ''}
                    onChange={(e) => {
                      setPetForm({ ...petForm, id_propietario: Number(e.target.value) });
                      setModalFeedback(null);
                    }}
                    className="w-full p-2 border border-vet-border rounded-lg"
                  >
                    <option value="">Selecciona un tutor</option>
                    <option value={-1}>Registrar un tutor nuevo</option>
                  {tutoresElegibles.map((p) => (
                      <option key={p.id_propietario} value={p.id_propietario}>
                        {p.nombres} {p.apellidos} (CC: {p.cedula_documento})
                      </option>
                    ))}
                  </select>
                </label>
                {petForm.id_propietario === -1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {sesionReal && (
                      <label className="block space-y-1 font-semibold text-vet-muted sm:col-span-2">
                        Correo del tutor
                        <input type="email" required value={correoTutor}
                          onChange={(e) => setCorreoTutor(e.target.value)}
                          className="w-full p-2 border border-vet-border rounded-lg" />
                      </label>
                    )}
                    {sesionReal && (currentRole === 'RECEPCIONISTA' || currentRole === 'ADMINISTRADOR') && (
                      <p className="sm:col-span-2 text-vet-muted">
                        Si el tutor aún no tiene cuenta, podrá iniciar sesión con este correo y su número de documento.
                      </p>
                    )}
                    <label className="block space-y-1 font-semibold text-vet-muted">
                      Cédula o documento de identidad
                      <input
                        type="text"
                        required
                        maxLength={30}
                        value={ownerForm.cedula_documento}
                        onChange={(e) => setOwnerForm({ ...ownerForm, cedula_documento: e.target.value })}
                        className="w-full p-2 border border-vet-border rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1 font-semibold text-vet-muted">
                      {sesionReal ? 'Nombre completo del tutor' : 'Nombres'}
                      <input
                        type="text"
                        required
                        maxLength={150}
                        value={ownerForm.nombres}
                        onChange={(e) => setOwnerForm({ ...ownerForm, nombres: e.target.value })}
                        className="w-full p-2 border border-vet-border rounded-lg"
                      />
                    </label>
                    {!sesionReal && <label className="block space-y-1 font-semibold text-vet-muted">
                      Apellidos
                      <input
                        type="text"
                        required
                        value={ownerForm.apellidos}
                        onChange={(e) => setOwnerForm({ ...ownerForm, apellidos: e.target.value })}
                        className="w-full p-2 border border-vet-border rounded-lg"
                      />
                    </label>}

                    <label className="block space-y-1 font-semibold text-vet-muted">
                      Teléfono de contacto
                      <input
                        type="tel"
                        required
                        value={ownerForm.telefono}
                        onChange={(e) => setOwnerForm({ ...ownerForm, telefono: e.target.value })}
                        className="w-full p-2 border border-vet-border rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1 font-semibold text-vet-muted sm:col-span-2">
                      Dirección
                      <input
                        type="text"
                        required={!sesionReal}
                        value={ownerForm.direccion}
                        onChange={(e) => setOwnerForm({ ...ownerForm, direccion: e.target.value })}
                        className="w-full p-2 border border-vet-border rounded-lg"
                      />
                    </label>
                  </div>
                )}
              </fieldset>

              {modalFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                    modalFeedback.isError
                      ? 'bg-red-50 text-red-800 border border-red-200'
                      : 'bg-vet-ice text-vet-navy border border-vet-border'
                  }`}
                >
                  {modalFeedback.isError ? (
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-vet-navy" />
                  )}
                  <span>{modalFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={guardandoPaciente}
                  onClick={() => setShowNewPetModal(false)}
                  className="px-4 py-2 border border-vet-border text-vet-muted rounded-lg text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoPaciente || modalFeedback?.isError === false}
                  className="px-4 py-2 bg-vet-emerald hover:bg-vet-emerald-hover text-white rounded-lg text-xs font-bold"
                >
                  Guardar Paciente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
