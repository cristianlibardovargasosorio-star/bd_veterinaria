import React from 'react';
import { useStore } from '../../db/store';
import { ActiveTab } from '../Sidebar';
import {
  PawPrint,
  CalendarCheck2,
  DollarSign,
  AlertTriangle,
  Sparkles,
  Stethoscope,
  Receipt,
  Clock,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  CheckCircle2,
} from 'lucide-react';

interface DashboardViewProps {
  onNavigateTab: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const {
    currentRole,
    currentUser,
    mascotas,
    citas,
    consultas,
    facturas,
    vwAlertasStock,
    fichasIA,
    auditoria,
    propietarios,
  } = useStore();

  // Metrics
  const activePets = mascotas.filter((m) => m.activo).length;
  const todayCitas = citas.filter((c) => c.estado !== 'CANCELADA');
  const pendingCitas = citas.filter((c) => c.estado === 'PENDIENTE');
  const totalSales = facturas
    .filter((f) => f.estado === 'PAGADA')
    .reduce((sum, f) => sum + f.total, 0);

  // If user is PROPIETARIO, find their pets
  const ownerRecord = propietarios.find((p) => p.id_usuario === currentUser.id_usuario);
  const userPets = ownerRecord ? mascotas.filter((m) => m.id_propietario === ownerRecord.id_propietario) : [];

  return (
    <div className="vetsoft-dashboard space-y-[16px]">
      {/* Clean Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-vet-navy">
            {currentRole === 'PROPIETARIO'
              ? `Hola, ${ownerRecord?.nombres || 'Tutor'}`
              : 'Panel principal'}
          </h1>
          <p className="text-sm text-vet-muted mt-1">
            {currentRole === 'PROPIETARIO'
              ? 'Resumen de tus mascotas, citas e historial clínico.'
              : 'Resumen general de pacientes, agenda, facturación e inventario.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentRole !== 'PROPIETARIO' ? (
            <>
              <button
                onClick={() => onNavigateTab('consultas')}
                className="px-3.5 py-2 bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Nueva Consulta</span>
              </button>
              <button
                onClick={() => onNavigateTab('facturacion')}
                className="px-3.5 py-2 bg-vet-surface hover:bg-vet-ice text-vet-navy border border-vet-border text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-vet-slate" />
                <span>Facturación POS</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => onNavigateTab('citas')}
              className="px-3.5 py-2 bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Solicitar Cita</span>
            </button>
          )}
        </div>
      </div>

      {/* Uniform 4-Column KPI Grid */}
      <div className="vetsoft-stat-grid">
        <button
          type="button"
          onClick={() => onNavigateTab('pacientes')}
          className="p-[14px] bg-vet-surface rounded-lg border border-vet-border hover:border-vet-navy/40 transition-colors text-left cursor-pointer flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium text-vet-muted">
              {currentRole === 'PROPIETARIO' ? 'Mis Mascotas' : 'Pacientes'}
            </span>
            <div className="w-7 h-7 rounded-md bg-info-soft text-info-ink flex items-center justify-center">
              <PawPrint className="size-[16px]" />
            </div>
          </div>
          <div className="text-2xl font-semibold tabular-nums text-vet-navy">
            {currentRole === 'PROPIETARIO' ? userPets.length : activePets}
          </div>
          <div className="text-xs text-vet-muted flex items-center gap-1">
            <span>Ver expedientes</span>
            <ArrowRight className="size-[12px]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('citas')}
          className="p-[14px] bg-vet-surface rounded-lg border border-vet-border hover:border-vet-navy/40 transition-colors text-left cursor-pointer flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium text-vet-muted">Citas</span>
            <div className="w-7 h-7 rounded-md bg-action/15 text-action-hover flex items-center justify-center">
              <CalendarCheck2 className="size-[16px]" />
            </div>
          </div>
          <div className="text-2xl font-semibold tabular-nums text-vet-navy">{todayCitas.length}</div>
          <div className="text-xs text-vet-muted flex items-center gap-1">
            <span>{pendingCitas.length} pendientes</span>
            <ArrowRight className="size-[12px]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab(currentRole === 'PROPIETARIO' ? 'fichas-ia' : 'facturacion')}
          className="p-[14px] bg-vet-surface rounded-lg border border-vet-border hover:border-vet-navy/40 transition-colors text-left cursor-pointer flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium text-vet-muted">
              {currentRole === 'PROPIETARIO' ? 'Fichas Médicas' : 'Facturación'}
            </span>
            <div className="w-7 h-7 rounded-md bg-action/15 text-action-hover flex items-center justify-center">
              {currentRole === 'PROPIETARIO' ? <Sparkles className="size-[16px]" /> : <DollarSign className="size-[16px]" />}
            </div>
          </div>
          <div className="text-2xl font-semibold tabular-nums text-vet-navy">
            {currentRole === 'PROPIETARIO' ? fichasIA.length : `$${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          </div>
          <div className="text-xs text-vet-muted flex items-center gap-1">
            <span>{currentRole === 'PROPIETARIO' ? 'Ver resúmenes' : 'Ver facturas'}</span>
            <ArrowRight className="size-[12px]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inventario')}
          className="p-[14px] bg-vet-surface rounded-lg border border-vet-border hover:border-vet-amber transition-colors text-left cursor-pointer flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-medium text-vet-amber-ink">Stock Crítico</span>
            <div className="w-7 h-7 rounded-md bg-vet-amber-soft text-vet-amber flex items-center justify-center">
              <AlertTriangle className="size-[16px]" />
            </div>
          </div>
          <div className="text-2xl font-semibold tabular-nums text-vet-navy">{vwAlertasStock.length}</div>
          <div className="text-xs text-vet-muted flex items-center gap-1">
            <span>Gestionar inventario</span>
            <ArrowRight className="size-[12px]" />
          </div>
        </button>
      </div>

      {/* Main 2-Column Content Grid */}
      <div className="vetsoft-dashboard-panels grid gap-[16px]">
        {/* Left Column: Agenda Próxima */}
        <div className="bg-vet-surface rounded-lg border border-vet-border p-[14px]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="size-[16px] text-vet-navy" />
              <h3 className="font-semibold text-sm text-vet-navy">Agenda Próxima</h3>
            </div>
            <button
              onClick={() => onNavigateTab('citas')}
              className="text-xs font-medium text-vet-emerald hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Ver todo</span>
              <ArrowRight className="size-[12px]" />
            </button>
          </div>

          <div className="space-y-2">
            {citas.length === 0 && <p className="py-10 text-center text-sm text-vet-muted">No hay citas para mostrar.</p>}
            {citas.slice(0, 5).map((cita) => {
              const pet = mascotas.find((m) => m.id_mascota === cita.id_mascota);
              const owner = propietarios.find((p) => p.id_propietario === cita.id_propietario);

              const statusColors: Record<string, string> = {
                PENDIENTE: 'bg-vet-amber-soft text-vet-amber-ink border-vet-amber/35',
                CONFIRMADA: 'bg-info-soft text-info-ink border-info/25',
                ATENDIDA: 'bg-action/12 text-action-hover border-action/25',
                CANCELADA: 'bg-vet-danger-soft text-vet-danger-ink border-vet-danger/25',
              };

              return (
                <div
                  key={cita.id_cita}
                  className="px-1 py-2.5 border-b last:border-b-0 border-vet-border hover:bg-vet-ice/60 transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-vet-navy truncate">
                        {pet?.nombre || 'Paciente'} ({pet?.especie || 'Mascota'})
                      </span>
                      <span className={`inline-flex items-center whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusColors[cita.estado]}`}>
                        {cita.estado}
                      </span>
                    </div>
                    <p className="text-[11px] text-vet-muted mt-0.5 truncate">
                      {owner ? `${owner.nombres} ${owner.apellidos}` : 'N/A'} · {cita.motivo_general}
                    </p>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-2">
                    <div className="text-left xl:text-right text-[11px] text-vet-muted">
                      <span className="font-semibold text-vet-navy">{new Date(cita.fecha_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="ml-1.5">{new Date(cita.fecha_hora).toLocaleDateString()}</span>
                    </div>
                    {cita.estado === 'CONFIRMADA' && currentRole !== 'PROPIETARIO' && (
                      <button
                        onClick={() => onNavigateTab('consultas')}
                        className="vetsoft-row-control col-start-2 px-2.5 bg-vet-emerald hover:bg-vet-emerald-hover text-white rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Atender
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Alertas de Inventario & Auditoría */}
        <div className="space-y-[16px]">
          <div className="bg-vet-surface rounded-lg border border-vet-border p-[14px]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-[16px] text-vet-amber" />
                <h3 className="font-semibold text-sm text-vet-navy">Alertas de Inventario</h3>
              </div>
              <button
                onClick={() => onNavigateTab('inventario')}
                className="text-xs font-medium text-vet-emerald hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todo</span>
                <ArrowRight className="size-[12px]" />
              </button>
            </div>

            {vwAlertasStock.length === 0 ? (
              <div className="text-center py-6 text-xs text-vet-muted">
                <CheckCircle2 className="w-7 h-7 text-vet-muted mx-auto mb-1 opacity-70" />
                <span>Todos los insumos sobre el stock mínimo.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {vwAlertasStock.map((prod) => (
                  <div
                    key={prod.id_producto}
                    className="p-2.5 rounded-md border border-vet-amber/35 bg-vet-amber-soft flex items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-vet-navy truncate">{prod.nombre}</div>
                      <div className="text-[10px] text-vet-muted font-mono">SKU: {prod.sku}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-vet-amber-ink text-xs whitespace-nowrap">
                        {prod.stock_vendible} / {prod.stock_minimo} min
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-vet-surface rounded-lg border border-vet-border p-[14px]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="size-[16px] text-vet-muted" />
                <h3 className="font-semibold text-sm text-vet-navy">Actividad Reciente</h3>
              </div>
              <button
                onClick={() => onNavigateTab('auditoria')}
                className="text-xs font-medium text-vet-emerald hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todo</span>
                <ArrowRight className="size-[12px]" />
              </button>
            </div>

            <div className="space-y-2">
              {auditoria.slice(0, 4).map((a) => (
                <div key={a.id_auditoria} className="text-xs border-b border-vet-border last:border-b-0 pb-2 last:pb-0">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono font-semibold text-vet-navy">{a.tabla_afectada}</span>
                    <span className="text-vet-muted">{new Date(a.fecha).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-vet-muted mt-0.5 text-[11px] line-clamp-1">{a.detalles}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
