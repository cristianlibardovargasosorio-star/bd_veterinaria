import type { Mascota } from '../types';

function normalizar(texto: string) {
  return texto.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function buscarMascota(busqueda: string) {
  const terminos = normalizar(busqueda.trim()).split(/\s+/).filter(Boolean);
  return (mascota: Mascota) => {
    const datos = normalizar([mascota.nombre, mascota.codigo_expediente, mascota.microchip_id].join(' '));
    return terminos.every((termino) => datos.includes(termino));
  };
}
