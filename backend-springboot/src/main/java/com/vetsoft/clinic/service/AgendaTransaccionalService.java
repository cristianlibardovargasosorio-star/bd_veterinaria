package com.vetsoft.clinic.service;

import com.vetsoft.auth.model.Usuario;
import com.vetsoft.auth.model.RolUsuario;
import com.vetsoft.auth.repository.UsuarioRepository;
import com.vetsoft.clinic.model.Cita;
import com.vetsoft.clinic.repository.CitaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.OffsetDateTime;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class AgendaTransaccionalService {
    private static final int MINUTOS_CITA = 30;
    private static final ZoneId ZONA = ZoneId.of("America/Bogota");
    private static final LocalTime APERTURA = LocalTime.of(7, 0);
    private static final LocalTime CIERRE = LocalTime.of(20, 0);

    private final CitaRepository citaRepository;
    private final UsuarioRepository usuarioRepository;
    private final JdbcTemplate jdbc;

    public AgendaTransaccionalService(CitaRepository citaRepository, UsuarioRepository usuarioRepository, JdbcTemplate jdbc) {
        this.citaRepository = citaRepository;
        this.usuarioRepository = usuarioRepository;
        this.jdbc = jdbc;
    }

    /**
     * Invocado externamente vía proxy Spring para garantizar transaccionalidad ACID.
     * La agenda es compartida. La comprobación y el alta se serializan en PostgreSQL.
     */
    @Transactional(rollbackFor = Exception.class)
    public Cita agendarCita(Long idPaciente, Long idVeterinario, OffsetDateTime fechaHora, String tipoCita, String motivo) {
        if (idPaciente == null || idVeterinario == null || fechaHora == null) {
            throw new IllegalArgumentException("Paciente, veterinario y fecha son obligatorios");
        }
        // Todas las altas de citas pasan por este bloqueo, incluso con veterinarios distintos.
        jdbc.execute("SELECT pg_advisory_xact_lock(0, 1)");
        Usuario veterinario = usuarioRepository.bloquearPorId(idVeterinario)
                .orElseThrow(() -> new EntityNotFoundException("Veterinario no encontrado"));
        if (!veterinario.isActivo() || veterinario.getRol() != RolUsuario.VETERINARIO) {
            throw new IllegalArgumentException("Selecciona un veterinario activo.");
        }

        if (!citaRepository.buscarHorariosOcupados(
                fechaHora.minusMinutes(MINUTOS_CITA), fechaHora.plusMinutes(MINUTOS_CITA)).isEmpty()) {
            throw new IllegalStateException("Ese horario está ocupado en la agenda de la clínica. Elige otra hora.");
        }

        Cita cita = new Cita();
        cita.setIdPaciente(idPaciente);
        cita.setVeterinario(veterinario);
        cita.setFechaHora(fechaHora);
        cita.setTipoCita(tipoCita);
        cita.setMotivoGeneral(motivo);
        cita.setEstado("PENDIENTE");
        return citaRepository.save(cita);
    }

    @Transactional(readOnly = true)
    public List<OffsetDateTime> sugerirHorarios(long veterinario, OffsetDateTime fechaSolicitada) {
        usuarioRepository.findById(veterinario)
                .filter(usuario -> usuario.isActivo() && usuario.getRol() == RolUsuario.VETERINARIO)
                .orElseThrow(() -> new EntityNotFoundException("Veterinario activo no encontrado."));
        var ahora = OffsetDateTime.now(ZONA);
        var dia = (fechaSolicitada.isBefore(ahora) ? ahora : fechaSolicitada).atZoneSameInstant(ZONA).toLocalDate();
        int diasBusqueda = 7;
        var ocupados = citaRepository.buscarHorariosOcupados(
                dia.atTime(APERTURA).atZone(ZONA).toOffsetDateTime().minusMinutes(MINUTOS_CITA),
                dia.plusDays(diasBusqueda).atStartOfDay(ZONA).toOffsetDateTime());
        List<OffsetDateTime> disponibles = new ArrayList<>();
        for (int i = 0; i < diasBusqueda; i++) {
            var fecha = dia.plusDays(i);
            if (fecha.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
            for (var hora = APERTURA; hora.isBefore(CIERRE); hora = hora.plusMinutes(MINUTOS_CITA)) {
                var inicio = fecha.atTime(hora).atZone(ZONA).toOffsetDateTime();
                if (!inicio.isAfter(ahora)) continue;
                var limiteAnterior = inicio.minusMinutes(MINUTOS_CITA);
                var limitePosterior = inicio.plusMinutes(MINUTOS_CITA);
                if (ocupados.stream().noneMatch(cita -> cita.isAfter(limiteAnterior) && cita.isBefore(limitePosterior))) {
                    disponibles.add(inicio);
                }
            }
        }
        return disponibles.stream()
                .sorted(Comparator.comparing(hora -> Duration.between(fechaSolicitada, hora).abs()))
                .limit(5).toList();
    }
}
