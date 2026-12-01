import React, { useState } from 'react';
import { useStore } from '../../db/store';
import { DetalleFactura, Factura } from '../../types';

const diaColombia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
const moneda = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', currencyDisplay: 'code' });

export const ReporteVentasPorFecha: React.FC = () => {
  const { facturas, detallesFactura, productos, lotes, cargandoFacturas, errorFacturas, recargarOperacion } = useStore();
  const [desde, setDesde] = useState(() => diaColombia.format(Date.now() - 6 * 86_400_000));
  const [hasta, setHasta] = useState(() => diaColombia.format(Date.now()));
  const rangoValido = Boolean(desde && hasta && desde <= hasta);
  const ventasPorDia = new Map<string, Factura[]>();
  if (rangoValido) {
    for (const factura of facturas) {
      if (factura.estado !== 'PAGADA') continue;
      const dia = diaColombia.format(new Date(factura.fecha_pago ?? factura.fecha));
      if (dia < desde || dia > hasta) continue;
      const ventas = ventasPorDia.get(dia) ?? [];
      ventas.push(factura);
      ventasPorDia.set(dia, ventas);
    }
  }
  const dias = [...ventasPorDia.keys()].sort().reverse();
  const ventas = [...ventasPorDia.values()].flat();
  const total = ventas.reduce((suma, factura) => suma + factura.total, 0);
  const detallesPorFactura = new Map<number, DetalleFactura[]>();
  for (const detalle of detallesFactura) {
    const detalles = detallesPorFactura.get(detalle.id_factura) ?? [];
    detalles.push(detalle);
    detallesPorFactura.set(detalle.id_factura, detalles);
  }
  const nombres = new Map(productos.map((producto) => [producto.id_producto, producto.nombre]));
  const productoPorLote = new Map(lotes.map((lote) => [lote.id_lote, lote.id_producto]));

  return (
    <section aria-labelledby="ventas-por-fecha" className="space-y-4 rounded-lg border border-vet-border bg-vet-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="ventas-por-fecha" className="font-bold text-vet-navy">Ventas por fecha</h3>
          <p className="mt-1 text-xs text-vet-muted">Facturas pagadas, agrupadas por día en hora de Colombia.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="grid gap-1 font-semibold">
            Desde
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)}
              className="rounded-lg border border-vet-border bg-vet-surface p-2" />
          </label>
          <label className="grid gap-1 font-semibold">
            Hasta
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)}
              className="rounded-lg border border-vet-border bg-vet-surface p-2" />
          </label>
        </div>
      </div>

      {!rangoValido && <p role="alert" className="text-sm text-vet-danger-ink">Selecciona un rango de fechas válido.</p>}
      {cargandoFacturas && <p role="status" className="text-sm text-vet-muted">Cargando ventas…</p>}
      {errorFacturas && (
        <div className="text-sm">
          <p role="alert" className="text-vet-danger-ink">{errorFacturas}</p>
          <button type="button" onClick={recargarOperacion} className="font-semibold underline">Volver a cargar</button>
        </div>
      )}
      {rangoValido && !cargandoFacturas && !errorFacturas && (
        <>
          <p className="text-sm text-vet-navy">
            <strong>{moneda.format(total)}</strong> en {ventas.length} {ventas.length === 1 ? 'factura pagada' : 'facturas pagadas'}
          </p>
          {dias.length === 0 && <p className="text-sm text-vet-muted">No hubo ventas pagadas en estas fechas.</p>}
          {dias.map((dia) => {
            const ventasDia = ventasPorDia.get(dia) ?? [];
            const totalDia = ventasDia.reduce((suma, factura) => suma + factura.total, 0);
            return (
              <div key={dia} className="overflow-x-auto rounded-xl border border-vet-border">
                <table className="w-full whitespace-nowrap text-left text-xs">
                  <caption className="bg-vet-ice px-3 py-2 text-left font-bold text-vet-navy">
                    {dia.split('-').reverse().join('/')} · {moneda.format(totalDia)}
                  </caption>
                  <thead className="border-b border-vet-border text-vet-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2">Factura</th>
                      <th scope="col" className="px-3 py-2">Concepto</th>
                      <th scope="col" className="px-3 py-2 text-right">Cantidad</th>
                      <th scope="col" className="px-3 py-2 text-right">Subtotal</th>
                      <th scope="col" className="px-3 py-2 text-right">IVA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-vet-border">
                    {ventasDia.flatMap((factura) => {
                      const productosFactura = (detallesPorFactura.get(factura.id_factura) ?? []).map((detalle) => {
                        const id = detalle.id_producto ?? productoPorLote.get(detalle.id_lote);
                        return { clave: `producto-${detalle.id_detalle}`, nombre: (id && nombres.get(id)) || (id ? `Producto #${id}` : 'Producto'), cantidad: detalle.cantidad, subtotal: detalle.subtotal, iva: detalle.iva ?? 0 };
                      });
                      const consulta = factura.valor_consulta ?? 0;
                      const conceptos = consulta > 0
                        ? [{ clave: `consulta-${factura.id_factura}`, nombre: 'Consulta veterinaria', cantidad: 1, subtotal: consulta, iva: factura.iva_consulta ?? 0 }, ...productosFactura]
                        : productosFactura;
                      if (conceptos.length === 0) {
                        conceptos.push({ clave: `factura-${factura.id_factura}`, nombre: 'Sin detalle registrado', cantidad: 0, subtotal: factura.total - (factura.iva_total ?? 0), iva: factura.iva_total ?? 0 });
                      }
                      return conceptos.map((concepto) => (
                        <tr key={concepto.clave}>
                          <td className="px-3 py-2">#{factura.id_factura}</td>
                          <td className="px-3 py-2">{concepto.nombre}</td>
                          <td className="px-3 py-2 text-right">{concepto.cantidad || '—'}</td>
                          <td className="px-3 py-2 text-right">{moneda.format(concepto.subtotal)}</td>
                          <td className="px-3 py-2 text-right">{moneda.format(concepto.iva)}</td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
          {ventas.some((factura) => !factura.fecha_pago) && (
            <p className="text-xs text-vet-muted">Para las facturas antiguas sin fecha de pago se usa la fecha de emisión.</p>
          )}
        </>
      )}
    </section>
  );
};
