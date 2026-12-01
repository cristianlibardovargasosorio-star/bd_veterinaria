import React, { useState } from 'react';
import { useStore } from '../../db/store';
import { actualizarFactura, agregarDetalle, asignarMascotaFactura, crearFactura, guardarCargoConsulta } from '../../services/operacionApiService';
import { Factura, DetalleFactura, Lote, Producto } from '../../types';
import confetti from 'canvas-confetti';
import { DatosFiscalesFactura, etiquetaIva } from './DatosFiscalesFactura';
import { buscarMascota } from '../../utils/busquedaMascota';
import {
  Receipt,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Printer,
  DollarSign,
  Boxes,
  Clock,
  User,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Search,
} from 'lucide-react';

export const FacturacionPOSView: React.FC = () => {
  const {
    facturas,
    detallesFactura,
    productos,
    lotes,
    propietarios,
    mascotas,
    currentUser,
    spCrearFactura,
    asignarMascotaEnFactura,
    spAgregarDetalle,
    guardarConsultaEnFactura,
    spConfirmarFactura,
    anularFactura,
    sesionReal,
    jwtToken,
    recargarOperacion,
    errorOperacion,
  } = useStore();

  const [activeFacturaId, setActiveFacturaId] = useState<number | null>(() => {
    // If there is an existing draft, select it
    const draft = facturas.find((f) => f.estado === 'BORRADOR');
    return draft ? draft.id_factura : null;
  });

  const clientesElegibles = propietarios.filter((cliente) => cliente.elegible !== false);
  const [selectedClienteId, setSelectedClienteId] = useState<number | null>(null);
  const clienteId = selectedClienteId === null
    ? clientesElegibles[0]?.id_propietario ?? 0
    : clientesElegibles.find((cliente) => cliente.id_propietario === selectedClienteId)?.id_propietario ?? 0;
  const [selectedLoteId, setSelectedLoteId] = useState<number>(lotes[0]?.id_lote || 101);
  const [selectedCantidad, setSelectedCantidad] = useState<number>(1);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<Factura | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [busquedaMascota, setBusquedaMascota] = useState('');

  // Active Invoice
  const activeFactura = facturas.find((f) => f.id_factura === activeFacturaId);
  const activeDetalles = activeFactura
    ? detallesFactura.filter((d) => d.id_factura === activeFactura.id_factura)
    : [];
  const valorConsulta = activeFactura?.valor_consulta ?? 0;

  const activeCliente = activeFactura
    ? propietarios.find((p) => p.id_propietario === activeFactura.id_cliente)
    : null;
  const mascotasCliente = mascotas.filter((mascota) => mascota.id_propietario === activeFactura?.id_cliente);
  const hayBusquedaMascota = Boolean(busquedaMascota.trim());
  const mascotasCoincidentes = hayBusquedaMascota ? mascotasCliente.filter(buscarMascota(busquedaMascota)) : mascotasCliente;

  const todayStr = new Date().toISOString().split('T')[0];

  // Actions
  const operarFactura = async (operacion: (token: string) => Promise<void>) => {
    if (!jwtToken) return;
    setProcesando(true);
    setFeedback(null);
    try {
      await operacion(jwtToken);
      recargarOperacion();
    } catch (error) {
      setFeedback({ text: (error as Error).message, isError: true });
    } finally {
      setProcesando(false);
    }
  };

  const seleccionarMascota = (idMascota: number) => {
    if (!activeFactura || activeFactura.estado !== 'BORRADOR' || procesando) return;
    if (idMascota === activeFactura.id_mascota) {
      setBusquedaMascota('');
      return;
    }
    if (sesionReal) {
      void operarFactura(async (token) => {
        const { mensaje } = await asignarMascotaFactura(token, activeFactura.id_factura, idMascota);
        setBusquedaMascota('');
        setFeedback({ text: mensaje, isError: false });
      });
    } else {
      asignarMascotaEnFactura(activeFactura.id_factura, idMascota);
      setBusquedaMascota('');
    }
  };

  const handleNuevaFactura = () => {
    if (!clienteId) return;
    if (sesionReal) {
      void operarFactura(async (token) => {
        const { idFactura } = await crearFactura(token, clienteId);
        setActiveFacturaId(idFactura);
        setFeedback({ text: 'Factura iniciada en borrador.', isError: false });
      });
      return;
    }
    const newId = spCrearFactura(clienteId);
    setActiveFacturaId(newId);
    setFeedback({ text: `Factura #${newId} iniciada en BORRADOR (sp_crear_factura)`, isError: false });
  };

  const handleAgregarItem = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeFacturaId) return;
    setFeedback(null);

    if (sesionReal) {
      const ivaTarifa = Number(new FormData(e.currentTarget).get('ivaProducto'));
      void operarFactura(async (token) => {
        const idLote = lotes.find((l) => l.id_lote === selectedLoteId)?.id_lote ?? lotes[0]?.id_lote ?? 0;
        const { mensaje } = await agregarDetalle(token, activeFacturaId, idLote, selectedCantidad, ivaTarifa);
        setFeedback({ text: mensaje, isError: false });
        setSelectedCantidad(1);
      });
      return;
    }
    const res = spAgregarDetalle(activeFacturaId, selectedLoteId, selectedCantidad);
    if (res.success) {
      setFeedback({ text: res.message, isError: false });
      setSelectedCantidad(1);
    } else {
      setFeedback({ text: res.message, isError: true });
    }
  };

  const handleConfirmarVenta = () => {
    if (!activeFacturaId) return;
    setFeedback(null);

    if (sesionReal) {
      void operarFactura(async (token) => {
        const cobro = await actualizarFactura(token, activeFacturaId, 'confirmar');
        if (activeFactura) setShowReceiptModal({
          ...activeFactura, estado: 'PAGADA', total: cobro.total ?? activeFactura.total,
          valor_consulta: cobro.valor_consulta ?? valorConsulta,
          iva_consulta_tarifa: cobro.iva_consulta_tarifa ?? activeFactura.iva_consulta_tarifa,
          iva_consulta: cobro.iva_consulta ?? activeFactura.iva_consulta,
          iva_total: cobro.iva_total ?? activeFactura.iva_total,
          emisor_fiscal: cobro.emisor_fiscal ?? activeFactura.emisor_fiscal,
          id_mascota: cobro.id_mascota ?? activeFactura.id_mascota,
          nombre_mascota: cobro.nombre_mascota ?? activeFactura.nombre_mascota,
        });
        setActiveFacturaId(null);
      });
      return;
    }
    const res = spConfirmarFactura(activeFacturaId);
    if (res.success) {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      const fact = facturas.find((f) => f.id_factura === activeFacturaId);
      if (fact) {
        setShowReceiptModal({ ...fact, estado: 'PAGADA' });
      }
      setActiveFacturaId(null);
    } else {
      setFeedback({ text: res.message, isError: true });
    }
  };

  const guardarConsulta = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeFactura || procesando) return;
    const datos = new FormData(event.currentTarget);
    const valor = Number(datos.get('valorConsulta'));
    if (sesionReal) {
      void operarFactura(async (token) => {
        const { mensaje } = await guardarCargoConsulta(token, activeFactura.id_factura, valor, Number(datos.get('ivaConsulta')));
        setFeedback({ text: mensaje, isError: false });
      });
      return;
    }
    const resultado = guardarConsultaEnFactura(activeFactura.id_factura, valor);
    setFeedback({ text: resultado.message, isError: !resultado.success });
  };

  return (
    <div className="space-y-6">
      {errorOperacion && <p role="alert" className="text-sm text-vet-danger-ink">{errorOperacion}</p>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-vet-navy tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-vet-navy" />
            <span>Módulo de Facturación POS e Inventario</span>
          </h2>
          <p className="text-xs text-vet-muted mt-0.5">
            Cobra consultas veterinarias y agrega los medicamentos que se entreguen.
          </p>
        </div>

        {!activeFactura && (
          <button
            onClick={handleNuevaFactura}
            disabled={procesando}
            className="px-4 py-2 rounded-xl bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-none "
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Factura POS</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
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

      {/* POS Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Active Invoice Detail or Setup */}
        <div className="lg:col-span-2 space-y-6">
          {activeFactura ? (
            <div className="bg-vet-surface rounded-lg border-2 border-vet-border p-6 shadow-none space-y-6">
              {/* Invoice Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-vet-navy">
                      Factura #{activeFactura.id_factura}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                      {activeFactura.estado}
                    </span>
                  </div>
                  <p className="text-xs text-vet-muted mt-0.5">
                    Cliente:{' '}
                    <strong className="text-vet-navy">
                      {activeCliente ? `${activeCliente.nombres} ${activeCliente.apellidos}` : 'N/A'} (CC: {activeCliente?.cedula_documento})
                    </strong>
                  </p>
                </div>

                <div className="text-right text-xs">
                  <span className="text-vet-muted block text-[10px]">Cajero Responsable:</span>
                  <span className="font-bold text-vet-navy">{currentUser.correo}</span>
                </div>
              </div>

              {sesionReal && <DatosFiscalesFactura factura={activeFactura} />}

              <div className="rounded-lg border border-vet-border p-3">
                {activeFactura.estado === 'BORRADOR' ? (
                  <div className="space-y-2">
                    <label htmlFor="buscar-mascota-factura" className="block text-sm font-semibold text-vet-navy">Buscar mascota</label>
                    <div className="flex gap-2">
                      <div className="relative min-w-0 flex-1">
                        <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-vet-muted" />
                        <input id="buscar-mascota-factura" type="search" value={busquedaMascota}
                          disabled={procesando || mascotasCliente.length === 0}
                          onChange={(evento) => setBusquedaMascota(evento.target.value)}
                          placeholder="Nombre, expediente o microchip"
                          className="w-full rounded-lg border border-vet-border bg-vet-ice py-2 pr-3 pl-9 text-sm text-vet-navy focus-visible:outline-2 focus-visible:outline-vet-emerald disabled:opacity-60" />
                      </div>
                      {busquedaMascota && (
                        <button type="button" disabled={procesando} onClick={() => setBusquedaMascota('')} className="vetsoft-row-control rounded-lg border border-vet-border px-3 text-sm text-vet-navy hover:bg-vet-ice">Limpiar</button>
                      )}
                    </div>
                    {hayBusquedaMascota && (
                      <>
                        <p role="status" className="text-xs text-vet-muted">
                          {mascotasCoincidentes.length === 0 ? 'No se encontraron mascotas de este cliente.' : 'Elige la mascota destinataria.'}
                        </p>
                        {mascotasCoincidentes.length > 0 && (
                          <ul aria-label="Mascotas encontradas" className="max-h-64 divide-y divide-vet-border overflow-y-auto rounded-lg border border-vet-border">
                            {mascotasCoincidentes.map((mascota) => (
                              <li key={mascota.id_mascota}>
                                <button type="button" disabled={procesando} onClick={() => seleccionarMascota(mascota.id_mascota)}
                                  className="block w-full px-3 py-2 text-left text-sm text-vet-navy hover:bg-vet-ice focus-visible:outline-2 focus-visible:-outline-offset-2">
                                  <span className="font-semibold">{mascota.nombre}</span>
                                  <span className="block text-xs text-vet-muted wrap-anywhere">{mascota.especie} · {mascota.codigo_expediente}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                    <label htmlFor="mascota-destinataria" className="block text-sm font-semibold text-vet-navy">Mascota destinataria</label>
                    <select value={mascotasCliente.some((pet) => pet.id_mascota === activeFactura.id_mascota) ? activeFactura.id_mascota ?? '' : ''}
                      id="mascota-destinataria"
                      disabled={procesando || mascotasCliente.length === 0}
                      onChange={(evento) => seleccionarMascota(Number(evento.currentTarget.value))}
                      className="block w-full rounded-lg border border-vet-border bg-vet-surface px-3 py-2 text-sm font-normal disabled:opacity-60">
                      <option value="" disabled>
                        {activeFactura.nombre_mascota || (mascotasCliente.length ? 'Selecciona una mascota del cliente (opcional)' : 'Este cliente no tiene mascotas registradas')}
                      </option>
                      {mascotasCliente.map((pet) => (
                        <option key={pet.id_mascota} value={pet.id_mascota}>
                          {pet.nombre} · {pet.especie} · {pet.codigo_expediente}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p className="text-sm text-vet-navy">Mascota destinataria: {activeFactura.nombre_mascota || 'Sin asignar'}</p>
                )}
              </div>

              <form key={`${activeFactura.id_factura}-${valorConsulta}-${activeFactura.iva_consulta_tarifa}`} onSubmit={guardarConsulta}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-vet-border p-3">
                <div>
                  <label htmlFor="valor-consulta" className="mb-1 block text-xs font-semibold">Consulta veterinaria (USD)</label>
                  <input id="valor-consulta" name="valorConsulta" type="number" min="0" max="9999999999.99" step="0.01"
                    defaultValue={valorConsulta || ''} required disabled={procesando} placeholder="0.00"
                    className="w-full rounded-lg border border-vet-border bg-vet-surface p-2 text-sm" />
                </div>
                {sesionReal && (
                  <label className="grid gap-1 text-xs font-semibold">
                    IVA de la consulta (%)
                    <input name="ivaConsulta" type="number" min="0" max="100" step="0.01" required disabled={procesando}
                      defaultValue={activeFactura.iva_consulta_tarifa ?? 0}
                      className="w-28 rounded-lg border border-vet-border bg-vet-surface p-2 text-sm" />
                  </label>
                )}
                <button type="submit" disabled={procesando}
                  className="rounded-lg border border-vet-border px-3 py-2 text-xs font-bold disabled:opacity-50">
                  Guardar cargo
                </button>
              </form>

              {/* Add item to invoice form (sp_agregar_detalle) */}
              <form
                onSubmit={handleAgregarItem}
                className="p-4 bg-vet-surface rounded-xl border border-vet-border space-y-3 text-xs"
              >
                <div className="font-bold text-vet-muted uppercase tracking-wider text-[11px] flex items-center justify-between">
                  <span>Agregar Producto por Lote Específico</span>
                  <span className="text-vet-muted font-normal">Validación FIFO / Vencimiento</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-vet-muted mb-1 font-semibold">
                      Seleccionar Lote de Producto
                    </label>
                    <select
                      value={selectedLoteId}
                      onChange={(e) => setSelectedLoteId(Number(e.target.value))}
                      className="w-full p-2 border border-vet-border rounded-lg bg-vet-surface"
                    >
                      {lotes.map((l) => {
                        const prod = productos.find((p) => p.id_producto === l.id_producto);
                        const isExpired = l.fecha_vencimiento && l.fecha_vencimiento < todayStr;
                        return (
                          <option key={l.id_lote} value={l.id_lote}>
                            {prod?.nombre} - Lote: {l.codigo_lote} (Disp: {l.stock_actual} | Vence:{' '}
                            {l.fecha_vencimiento || 'No expira'}) {isExpired ? '⚠️ [VENCIDO]' : ''} - $
                            {prod?.precio_venta.toFixed(2)}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-vet-muted mb-1 font-semibold">Cantidad a Vender</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        required
                        value={selectedCantidad}
                        onChange={(e) => setSelectedCantidad(parseInt(e.target.value) || 1)}
                        className="w-full p-2 border border-vet-border rounded-lg bg-vet-surface font-bold text-center"
                      />
                      <button
                        type="submit"
                        disabled={procesando}
                        className="px-4 py-2 bg-vet-emerald hover:bg-vet-emerald-hover text-white rounded-lg font-bold shrink-0 transition-colors"
                      >
                        + Agregar
                      </button>
                    </div>
                  </div>
                </div>
                {sesionReal && (
                  <label className="grid w-fit gap-1 font-semibold">
                    IVA del producto (%)
                    <input key={selectedLoteId} name="ivaProducto" type="number" min="0" max="100" step="0.01" required defaultValue={0}
                      className="w-28 rounded-lg border border-vet-border bg-vet-surface p-2 text-sm" />
                  </label>
                )}
              </form>

              {/* Items Table */}
              <div className="space-y-2">
                <span className="font-bold text-vet-muted uppercase tracking-wider text-xs">
                  Detalle de la Factura (detalle_factura)
                </span>

                {activeDetalles.length === 0 && !valorConsulta ? (
                  <div className="p-6 text-center bg-vet-surface rounded-xl text-xs text-vet-muted">
                    Agrega una consulta o un producto a esta factura.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-vet-border text-vet-muted bg-vet-surface">
                          <th className="py-2 px-3">Concepto</th>
                          <th className="py-2 px-3 font-mono">Lote</th>
                          <th className="py-2 px-3 text-center">Cantidad</th>
                          <th className="py-2 px-3 text-right">Precio Unit.</th>
                          <th className="py-2 px-3 text-right">Base</th>
                          <th className="py-2 px-3 text-right">IVA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {valorConsulta > 0 && (
                          <tr>
                            <td className="py-2.5 px-3 font-bold">Consulta veterinaria</td>
                            <td className="py-2.5 px-3">—</td>
                            <td className="py-2.5 px-3 text-center">1</td>
                            <td className="py-2.5 px-3 text-right">${valorConsulta.toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right font-bold">${valorConsulta.toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right">{etiquetaIva(activeFactura.iva_consulta_tarifa)} · ${(activeFactura.iva_consulta ?? 0).toFixed(2)}</td>
                          </tr>
                        )}
                        {activeDetalles.map((det) => {
                          const lote = lotes.find((l) => l.id_lote === det.id_lote);
                          const prod = productos.find((p) => p.id_producto === (lote?.id_producto ?? det.id_producto));

                          return (
                            <tr key={det.id_detalle}>
                              <td className="py-2.5 px-3 font-bold text-vet-navy">{prod?.nombre}</td>
                              <td className="py-2.5 px-3 font-mono text-vet-navy">{lote?.codigo_lote}</td>
                              <td className="py-2.5 px-3 text-center font-bold">{det.cantidad}</td>
                              <td className="py-2.5 px-3 text-right">${det.precio_unitario.toFixed(2)}</td>
                              <td className="py-2.5 px-3 text-right font-bold text-vet-navy">
                                ${det.subtotal.toFixed(2)}
                              </td>
                              <td className="py-2.5 px-3 text-right">{etiquetaIva(det.iva_tarifa)} · ${(det.iva ?? 0).toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Total & Confirmation */}
              <div className="pt-4 border-t border-vet-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <p className="text-xs text-vet-muted">
                    Subtotal ${(activeFactura.total - (activeFactura.iva_total ?? 0)).toFixed(2)} · IVA ${(activeFactura.iva_total ?? 0).toFixed(2)}
                  </p>
                  <span className="text-xs text-vet-muted uppercase tracking-wider font-semibold block">
                    Total a Cobrar
                  </span>
                  <div className="text-3xl font-black text-vet-navy">
                    ${activeFactura.total.toFixed(2)}{' '}
                    <span className="text-xs text-vet-muted font-normal">USD</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (!sesionReal) {
                        anularFactura(activeFactura.id_factura);
                        return;
                      }
                      void operarFactura(async (token) => {
                        const { mensaje } = await actualizarFactura(token, activeFactura.id_factura, 'anular');
                        setFeedback({ text: mensaje, isError: false });
                        setActiveFacturaId(null);
                      });
                    }}
                    disabled={procesando}
                    className="px-4 py-2.5 border border-red-300 text-red-700 hover:bg-red-50 rounded-xl text-xs font-bold transition-colors"
                  >
                    Anular Factura
                  </button>

                  <button
                    onClick={handleConfirmarVenta}
                    disabled={procesando || (activeDetalles.length === 0 && !valorConsulta)}
                    className="px-6 py-2.5 bg-vet-emerald hover:bg-vet-emerald-hover text-white disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-none  transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirmar Venta y Cobrar</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Create new invoice start card */
            <div className="bg-vet-surface rounded-lg border border-vet-border p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-lg bg-vet-ice text-vet-navy flex items-center justify-center mx-auto">
                <Receipt className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-vet-navy">No hay factura en curso</h3>
                <p className="text-xs text-vet-muted max-w-sm mx-auto mt-1">
                  Selecciona el cliente para cobrar consultas y medicamentos.
                </p>
              </div>

              <div className="max-w-xs mx-auto text-left space-y-2">
                <label className="block text-xs font-semibold text-vet-muted">Cliente / Propietario</label>
                <select
                  value={clienteId}
                  onChange={(e) => setSelectedClienteId(Number(e.target.value))}
                  className="w-full text-xs p-2 border border-vet-border rounded-xl bg-vet-surface"
                >
                  {!clienteId && <option value={0}>{clientesElegibles.length ? 'Selecciona un propietario' : 'No hay propietarios disponibles'}</option>}
                  {clientesElegibles.map((p) => (
                    <option key={p.id_propietario} value={p.id_propietario}>
                      {p.nombres} {p.apellidos} (CC: {p.cedula_documento})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleNuevaFactura}
                disabled={procesando || !clienteId}
                className="px-6 py-3 bg-vet-emerald hover:bg-vet-emerald-hover text-white text-xs font-bold rounded-xl shadow-none  inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Iniciar Factura POS</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column (1 col): Invoices History & ACID Summary */}
        <div className="space-y-6">
          <div className="bg-vet-surface rounded-lg border border-vet-border p-5 shadow-none">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-vet-navy">Historial de Facturas</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-vet-ice text-vet-muted">
                {facturas.length} registradas
              </span>
            </div>

            <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
              {facturas.map((f) => {
                const client = propietarios.find((p) => p.id_propietario === f.id_cliente);
                const isSelected = f.id_factura === activeFacturaId;

                const statusColors = {
                  BORRADOR: 'bg-amber-100 text-amber-800 border-amber-200',
                  PAGADA: 'bg-vet-ice text-vet-navy border-vet-border',
                  ANULADA: 'bg-red-100 text-red-800 border-red-200',
                };

                return (
                  <div
                    key={f.id_factura}
                    onClick={() => {
                      if (f.estado === 'BORRADOR') {
                        setActiveFacturaId(f.id_factura);
                        setBusquedaMascota('');
                      }
                      else setShowReceiptModal(f);
                    }}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'border-vet-navy bg-vet-ice text-vet-navy/30'
                        : 'border-vet-border hover:border-vet-border hover:bg-vet-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-vet-navy">#{f.id_factura}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full border ${statusColors[f.estado]}`}>
                        {f.estado}
                      </span>
                    </div>
                    <div className="text-vet-muted mt-1">
                      {client ? `${client.nombres} ${client.apellidos}` : 'Cliente'}
                    </div>
                    {f.nombre_mascota && <div className="text-vet-muted mt-1">Mascota: {f.nombre_mascota}</div>}
                    <div className="flex items-center justify-between mt-1 text-[11px]">
                      <span className="text-vet-muted">{new Date(f.fecha).toLocaleDateString()}</span>
                      <strong className="text-vet-navy text-xs">${f.total.toFixed(2)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Comprobante Térmico / Factura Fiscal */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-vet-surface/60 backdrop-blur-xs p-4">
          <div className="bg-vet-surface rounded-lg shadow-2xl max-w-md w-full border border-vet-border overflow-hidden font-mono text-xs">
            {/* Ticket Header */}
            <div className="p-6 bg-vet-surface border-b border-dashed border-vet-border text-center space-y-1">
              <DatosFiscalesFactura factura={showReceiptModal} />
              <div className="pt-2">
                <span className="px-2 py-0.5 rounded bg-vet-ice text-vet-navy font-bold text-[10px]">
                  COMPROBANTE INTERNO #{showReceiptModal.id_factura}
                </span>
              </div>
            </div>

            {/* Ticket Body */}
            <div className="p-6 space-y-3">
              <div className="text-[11px] space-y-1 border-b border-dashed border-vet-border pb-3">
                <div className="flex justify-between">
                  <span className="text-vet-muted">Fecha y Hora:</span>
                  <span>{new Date(showReceiptModal.fecha_pago ?? showReceiptModal.fecha).toLocaleString('es-CO', { timeZone: 'America/Bogota' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-vet-muted">Cliente:</span>
                  <span>
                    {(() => {
                      const c = propietarios.find((p) => p.id_propietario === showReceiptModal.id_cliente);
                      return c ? `${c.nombres} ${c.apellidos}` : 'Consumidor Final';
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-vet-muted">Estado:</span>
                  <span className="font-bold text-vet-navy">{showReceiptModal.estado}</span>
                </div>
                {showReceiptModal.nombre_mascota && (
                  <div className="flex justify-between gap-2">
                    <span className="text-vet-muted">Mascota destinataria:</span>
                    <span>{showReceiptModal.nombre_mascota}</span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="space-y-1.5 border-b border-dashed border-vet-border pb-3">
                {!!showReceiptModal.valor_consulta && (
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Consulta veterinaria · {etiquetaIva(showReceiptModal.iva_consulta_tarifa)}
                      {!!showReceiptModal.iva_consulta && ` ($${showReceiptModal.iva_consulta.toFixed(2)})`}
                    </span>
                    <span>${showReceiptModal.valor_consulta.toFixed(2)}</span>
                  </div>
                )}
                {detallesFactura
                  .filter((d) => d.id_factura === showReceiptModal.id_factura)
                  .map((det) => {
                    const lote = lotes.find((l) => l.id_lote === det.id_lote);
                    const prod = productos.find((p) => p.id_producto === (lote?.id_producto ?? det.id_producto));
                    return (
                      <div key={det.id_detalle} className="flex justify-between text-[11px]">
                        <div>
                          <div className="font-bold text-vet-navy">{prod?.nombre}</div>
                          <span className="text-[10px] text-vet-muted">
                            Lote: {lote?.codigo_lote} x {det.cantidad} · {etiquetaIva(det.iva_tarifa)}
                            {!!det.iva && ` ($${det.iva.toFixed(2)})`}
                          </span>
                        </div>
                        <span className="font-bold text-vet-navy">${det.subtotal.toFixed(2)}</span>
                      </div>
                    );
                  })}
              </div>

              {/* Total */}
              <div className="space-y-1 text-xs">
                <p className="flex justify-between"><span>Subtotal</span><span>${(showReceiptModal.total - (showReceiptModal.iva_total ?? 0)).toFixed(2)}</span></p>
                <p className="flex justify-between"><span>IVA</span><span>${(showReceiptModal.iva_total ?? 0).toFixed(2)}</span></p>
              </div>
              <div className="flex justify-between text-sm font-black pt-1">
                <span>TOTAL PAGADO:</span>
                <span className="text-vet-navy">${showReceiptModal.total.toFixed(2)} USD</span>
              </div>

            </div>

            {/* Footer Buttons */}
            <div className="p-4 bg-vet-surface border-t border-vet-border flex justify-end gap-2">
              <button
                onClick={() => setShowReceiptModal(null)}
                className="px-4 py-2 border border-vet-border text-vet-muted rounded-lg text-xs font-bold"
              >
                Cerrar
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-vet-emerald text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Ticket</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
