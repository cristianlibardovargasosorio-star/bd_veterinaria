import { Cita } from '../types';

const horaColombia = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function fechaParaFormulario(instante: Date): string {
  return horaColombia.format(instante).replace(' ', 'T');
}

export function instanteCita(fecha: string): Date {
  return new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(fecha) ? fecha : `${fecha}-05:00`);
}

export function citasSeCruzan(primera: string, segunda: string): boolean {
  return Math.abs(instanteCita(primera).getTime() - instanteCita(segunda).getTime()) < 30 * 60_000;
}

export function horariosDemo(citas: Cita[], fecha: string): string[] {
  const ahora = new Date();
  const solicitada = instanteCita(fecha);
  const dia = fechaParaFormulario(solicitada > ahora ? solicitada : ahora).slice(0, 10);
  const inicio = instanteCita(`${dia}T07:00`);
  const ocupadas = citas.filter((cita) => cita.estado !== 'CANCELADA');
  const disponibles: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const apertura = new Date(inicio.getTime() + i * 86_400_000);
    if (apertura.getUTCDay() === 0) continue;
    for (let turno = 0; turno < 26; turno++) {
      const horario = new Date(apertura.getTime() + turno * 30 * 60_000);
      if (horario > ahora && !ocupadas.some((cita) => citasSeCruzan(cita.fecha_hora, horario.toISOString()))) {
        disponibles.push(horario);
      }
    }
  }
  return disponibles.sort((a, b) => Math.abs(+a - +solicitada) - Math.abs(+b - +solicitada))
    .slice(0, 5).map((hora) => hora.toISOString());
}
