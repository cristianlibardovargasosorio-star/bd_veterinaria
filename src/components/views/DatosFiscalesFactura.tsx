import { Factura } from '../../types';

export function etiquetaIva(tarifa = 0): string {
  return tarifa > 0 ? `IVA ${tarifa}%` : 'Sin IVA cobrado';
}

export function DatosFiscalesFactura({ factura }: { factura: Factura }) {
  const emisor = factura.emisor_fiscal ? JSON.parse(factura.emisor_fiscal) as {
    razonSocial: string; nit: string; direccion: string; responsabilidadIva: string;
    resolucion: string; prefijo: string; rango: string; vigencia: string;
  } : null;
  const responsabilidad = emisor?.responsabilidadIva;
  return (
    <div className="space-y-1 text-xs text-vet-muted">
      {emisor?.razonSocial && <p className="font-bold text-vet-navy">{emisor.razonSocial}</p>}
      <p>{emisor?.nit ? `NIT ${emisor.nit}` : 'NIT sin configurar'}</p>
      {emisor?.direccion && <p>{emisor.direccion}</p>}
      <p>{responsabilidad === 'RESPONSABLE' ? 'Responsable de IVA'
        : responsabilidad === 'NO_RESPONSABLE' ? 'No responsable de IVA' : 'Responsabilidad de IVA sin configurar'}</p>
      <p>{emisor?.resolucion ? `Resolución de numeración DIAN ${emisor.resolucion}` : 'Resolución de numeración DIAN sin configurar'}</p>
      {emisor?.prefijo && <p>Prefijo {emisor.prefijo}</p>}
      {emisor?.rango && <p>Rango autorizado {emisor.rango}</p>}
      {emisor?.vigencia && <p>Vigencia {emisor.vigencia}</p>}
      <p className="font-semibold text-vet-navy">Comprobante interno · Sin validación DIAN</p>
    </div>
  );
}
