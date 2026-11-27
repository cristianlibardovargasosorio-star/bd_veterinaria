package com.vetsoft.clinic.controller;

import com.vetsoft.clinic.service.AgendaTransaccionalService;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import javax.imageio.ImageIO;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/pacientes")
public class PacientesController {
    private static final int LIMITE_FOTO = 750_000;
    private static final String ACCESO_FOTO = """
            p.id_paciente = ? AND (? OR EXISTS (
                SELECT 1 FROM propietarios t JOIN usuarios u ON u.id_usuario = t.id_usuario
                WHERE t.id_propietario = p.id_propietario AND u.correo = ?
            ))
            """;
    private static final String PACIENTES = """
            SELECT p.id_paciente, p.id_propietario, p.nombre, p.especie, p.raza, p.sexo,
                   p.fecha_nacimiento, p.peso_kg, p.microchip_id, p.activo, p.fecha_registro,
                   p.foto_jpeg IS NOT NULL AS tiene_foto,
                   COALESCE(p.codigo_expediente, p.codigo_qr, CONCAT('PAC-', p.id_paciente)) AS expediente
            FROM pacientes p JOIN propietarios t ON t.id_propietario = p.id_propietario
            LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
            """;
    private static final String PROPIETARIOS = """
            SELECT t.id_propietario, t.id_usuario, COALESCE(u.nombre_completo, t.correo_contacto, 'Tutor') AS nombre,
                   t.documento_identidad, t.telefono, t.direccion, (%s) AS elegible,
                   CASE WHEN t.id_usuario IS NULL THEN t.correo_contacto END AS correo_pendiente
            FROM propietarios t LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
            """.formatted(Tutores.ELEGIBLE);

    private final JdbcTemplate jdbc;
    private final AgendaTransaccionalService agenda;
    private final PasswordEncoder claves;

    public PacientesController(JdbcTemplate jdbc, AgendaTransaccionalService agenda, PasswordEncoder claves) {
        this.jdbc = jdbc;
        this.agenda = agenda;
        this.claves = claves;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Listado listar(Authentication usuario) {
        boolean puedeVerConsultas = usuario.getAuthorities().stream()
                .noneMatch(rol -> rol.getAuthority().equals("ROLE_RECEPCIONISTA"));
        return cargar("", new Object[0], puedeVerConsultas, false);
    }

    @GetMapping("/mis-mascotas")
    @Transactional(readOnly = true)
    public Listado listarPropias(Principal usuario) {
        return cargar(" WHERE u.correo = ?", new Object[] { usuario.getName() }, true, true);
    }

    private Listado cargar(String filtro, Object[] parametros, boolean puedeVerConsultas, boolean esTutor) {
        var pacientes = jdbc.query(PACIENTES + filtro + " ORDER BY p.nombre, p.id_paciente",
                (fila, numero) -> new Paciente(
                        fila.getLong("id_paciente"), fila.getLong("id_propietario"), fila.getString("expediente"),
                        fila.getString("nombre"), fila.getString("especie"), fila.getString("raza"),
                        fila.getString("sexo"), fila.getObject("fecha_nacimiento", LocalDate.class),
                        fila.getBigDecimal("peso_kg"), fila.getString("microchip_id"),
                        fila.getBoolean("activo"), fila.getObject("fecha_registro", OffsetDateTime.class),
                        fila.getBoolean("tiene_foto")), parametros);
        var propietarios = jdbc.query(PROPIETARIOS + filtro + " ORDER BY nombre, t.id_propietario",
                (fila, numero) -> new Propietario(fila.getLong("id_propietario"),
                        fila.getObject("id_usuario", Long.class), fila.getString("nombre"),
                        fila.getString("documento_identidad"), fila.getString("telefono"),
                        fila.getString("direccion"), fila.getBoolean("elegible"),
                        fila.getString("correo_pendiente")), parametros);
        String vinculos = """
                 JOIN pacientes p ON p.id_paciente = r.id_paciente
                 JOIN propietarios t ON t.id_propietario = p.id_propietario
                 LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
                """;
        var citas = jdbc.queryForList("""
                SELECT r.id_cita, r.id_paciente AS id_mascota, p.id_propietario, r.id_veterinario,
                       to_char(r.fecha_hora AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha_hora,
                       r.tipo_cita, r.motivo_general, r.estado
                FROM citas r
                """ + vinculos + filtro + " ORDER BY r.fecha_hora DESC, r.id_cita DESC", parametros);
        List<Map<String, Object>> consultas = puedeVerConsultas ? jdbc.queryForList("""
                SELECT r.id_historial AS id_consulta, r.id_cita, r.id_paciente AS id_mascota, r.id_veterinario,
                       to_char(r.fecha_consulta AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha_consulta,
                       r.peso_registrado AS peso_actual,
                       r.motivo_consulta AS anamnesis_sintomas, r.frecuencia_cardiaca, r.temperatura_c,
                       r.diagnostico, r.tratamiento AS tratamiento_recetado, r.observaciones
                FROM historiales_clinicos r
                """ + vinculos + filtro + " ORDER BY r.fecha_consulta DESC, r.id_historial DESC", parametros) : List.of();
        var vacunas = jdbc.queryForList("""
                SELECT r.id_vacuna AS id_historia_vacuna, r.id_paciente AS id_mascota, r.nombre_vacuna,
                       r.id_veterinario, l.codigo_lote AS lote, r.fecha_aplicacion::text AS fecha_aplicacion,
                       r.proxima_dosis::text AS fecha_refuerzo, r.observaciones
                FROM vacunas r LEFT JOIN lotes_inventario l ON l.id_lote = r.id_lote
                """ + vinculos + filtro + " ORDER BY r.fecha_aplicacion DESC, r.id_vacuna DESC", parametros);
        var veterinarios = jdbc.queryForList("""
                SELECT id_usuario AS id_veterinario, id_usuario, nombre_completo AS nombre
                FROM usuarios WHERE rol = 'VETERINARIO' AND activo ORDER BY nombre_completo, id_usuario
                """);
        String sintesis = esTutor ? "'' AS sintesis_tecnica" : "f.sintesis_tecnica";
        String filtroFichas = esTutor ? filtro + " AND f.aprobado_por_veterinario" : filtro;
        List<Map<String, Object>> fichas = puedeVerConsultas ? jdbc.queryForList("""
                SELECT f.id_ficha, f.id_consulta, f.resumen_propietario, %s,
                       f.modelo_utilizado, f.aprobado_por_veterinario,
                       to_char(f.fecha_generacion AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha_generacion
                FROM fichas_ia f JOIN historiales_clinicos r ON r.id_historial = f.id_consulta
                """.formatted(sintesis) + vinculos + filtroFichas + " ORDER BY f.id_ficha DESC", parametros) : List.of();
        return new Listado(pacientes, propietarios, citas, consultas, vacunas, veterinarios, fichas);
    }

    @PatchMapping("/fichas/{id}")
    public Map<String, Boolean> aprobarFicha(@PathVariable long id, @Valid @RequestBody AprobacionFicha cambio) {
        int modificadas = jdbc.update("UPDATE fichas_ia SET aprobado_por_veterinario = ? WHERE id_ficha = ?",
                cambio.aprobada(), id);
        if (modificadas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La ficha no existe.");
        }
        return Map.of("aprobada", cambio.aprobada());
    }

    @PostMapping("/fichas/consulta/{id}")
    public Map<String, Long> generarFicha(@PathVariable long id) {
        var ids = jdbc.query("""
                INSERT INTO fichas_ia (id_consulta, resumen_propietario, sintesis_tecnica, modelo_utilizado)
                SELECT h.id_historial,
                    concat('Resumen de la consulta de ', p.nombre, '. Diagnóstico registrado: ', h.diagnostico,
                        CASE WHEN nullif(trim(h.tratamiento), '') IS NULL THEN ''
                             ELSE concat('. Plan registrado: ', h.tratamiento) END),
                    concat('Motivo: ', h.motivo_consulta, '. Diagnóstico: ', h.diagnostico,
                        CASE WHEN nullif(trim(h.observaciones), '') IS NULL THEN ''
                             ELSE concat('. Observaciones: ', h.observaciones) END),
                    'Resumen de consulta VetSoft'
                FROM historiales_clinicos h JOIN pacientes p ON p.id_paciente = h.id_paciente
                WHERE h.id_historial = ?
                ON CONFLICT (id_consulta) DO UPDATE SET
                    resumen_propietario = EXCLUDED.resumen_propietario,
                    sintesis_tecnica = EXCLUDED.sintesis_tecnica,
                    modelo_utilizado = EXCLUDED.modelo_utilizado, fecha_generacion = CURRENT_TIMESTAMP,
                    aprobado_por_veterinario = FALSE
                RETURNING id_ficha
                """, (fila, numero) -> fila.getLong(1), id);
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La consulta no existe.");
        }
        return Map.of("idFicha", ids.getFirst());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Map<String, Long>> registrar(@Valid @RequestBody NuevoPaciente paciente, Authentication actor) {
        long tutor = resolverTutor(paciente.idPropietario(), paciente.nuevoTutor(), actor);
        var ids = jdbc.query("""
                INSERT INTO pacientes (id_propietario, nombre, especie, raza, sexo, fecha_nacimiento,
                                       peso_kg, codigo_expediente, microchip_id)
                SELECT t.id_propietario, ?, ?, ?, ?, ?, ?, ?, ?
                FROM propietarios t WHERE t.id_propietario = ? AND %s
                RETURNING id_paciente
                """.formatted(Tutores.ELEGIBLE), (fila, numero) -> fila.getLong(1), paciente.nombre().trim(), paciente.especie().trim(),
                paciente.raza(), paciente.sexo(), paciente.fechaNacimiento(), paciente.pesoKg(),
                paciente.codigoExpediente().trim(), paciente.microchipId(), tutor);
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un tutor registrado.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("idPaciente", ids.getFirst()));
    }

    @PatchMapping("/{id}")
    @Transactional
    public Map<String, Long> actualizar(@PathVariable long id, @Valid @RequestBody EdicionPaciente paciente, Authentication actor) {
        bloquearPaciente(id);
        long tutor = resolverTutor(paciente.idPropietario(), paciente.nuevoTutor(), actor);
        int actualizados = jdbc.update("""
                UPDATE pacientes p SET id_propietario = t.id_propietario, nombre = ?, especie = ?,
                    raza = ?, sexo = ?, fecha_nacimiento = ?, peso_kg = ?, microchip_id = ?
                FROM propietarios t WHERE p.id_paciente = ? AND t.id_propietario = ? AND %s
                """.formatted(Tutores.ELEGIBLE), paciente.nombre().trim(), paciente.especie().trim(), paciente.raza(),
                paciente.sexo(), paciente.fechaNacimiento(), paciente.pesoKg(), paciente.microchipId(), id, tutor);
        if (actualizados == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un tutor registrado.");
        }
        return Map.of("idPaciente", id);
    }

    @GetMapping(value = "/{id}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> verFoto(@PathVariable long id, Authentication usuario) {
        var fotos = jdbc.query("SELECT p.foto_jpeg FROM pacientes p WHERE " + ACCESO_FOTO + " AND p.foto_jpeg IS NOT NULL",
                (fila, numero) -> fila.getBytes(1), id, esPersonal(usuario), usuario.getName());
        if (fotos.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.noStore()).body(fotos.getFirst());
    }

    @PutMapping(value = "/{id}/foto", consumes = MediaType.IMAGE_JPEG_VALUE)
    public Map<String, Long> guardarFoto(@PathVariable long id, HttpServletRequest solicitud, Authentication usuario) throws IOException {
        byte[] foto = solicitud.getInputStream().readNBytes(LIMITE_FOTO + 1);
        if (foto.length > LIMITE_FOTO) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La foto supera el tamaño permitido.");
        }
        validarFoto(foto);
        if (jdbc.update("UPDATE pacientes p SET foto_jpeg = ? WHERE " + ACCESO_FOTO,
                foto, id, esPersonal(usuario), usuario.getName()) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "El expediente no está disponible.");
        }
        return Map.of("idPaciente", id);
    }

    private static boolean esPersonal(Authentication usuario) {
        return usuario.getAuthorities().stream().anyMatch(rol -> switch (rol.getAuthority()) {
            case "ROLE_ADMINISTRADOR", "ROLE_VETERINARIO", "ROLE_RECEPCIONISTA" -> true;
            default -> false;
        });
    }

    private static void validarFoto(byte[] foto) {
        try (var imagen = new javax.imageio.stream.MemoryCacheImageInputStream(new ByteArrayInputStream(foto))) {
            var lectores = ImageIO.getImageReaders(imagen);
            if (lectores.hasNext()) {
                var lector = lectores.next();
                try {
                    lector.setInput(imagen);
                    if ("JPEG".equalsIgnoreCase(lector.getFormatName()) && lector.getWidth(0) <= 1200
                            && lector.getHeight(0) <= 1200 && lector.read(0) != null) {
                        return;
                    }
                } finally {
                    lector.dispose();
                }
            }
        } catch (IOException | IllegalArgumentException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La foto JPEG no es válida.", error);
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La foto JPEG no es válida.");
    }

    @PostMapping("/{id}/vincular-tutor")
    @Transactional
    public Map<String, Long> vincularTutorPendiente(@PathVariable long id, @Valid @RequestBody VinculoTutor vinculo) {
        bloquearPaciente(id);
        int vinculados = jdbc.update("""
                UPDATE propietarios t SET id_usuario = u.id_usuario
                FROM pacientes p, usuarios u
                WHERE p.id_paciente = ? AND p.id_propietario = t.id_propietario
                  AND t.id_usuario IS NULL AND lower(t.correo_contacto) = lower(u.correo)
                  AND lower(t.correo_contacto) = lower(?)
                  AND u.activo AND u.rol = 'PROPIETARIO'
                  AND NOT EXISTS (SELECT 1 FROM propietarios otro WHERE otro.id_usuario = u.id_usuario)
                """, id, vinculo.correo());
        if (vinculados == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Verifica que el correo tenga una cuenta activa de Propietario. Si ya tiene un tutor vinculado, selecciónalo en Editar expediente.");
        }
        return Map.of("idPaciente", id);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, Long> eliminar(@PathVariable long id) {
        bloquearPaciente(id);
        jdbc.queryForList("SELECT id_cita FROM citas WHERE id_paciente = ? FOR UPDATE", Long.class, id);
        jdbc.queryForList("SELECT id_historial FROM historiales_clinicos WHERE id_paciente = ? FOR UPDATE",
                Long.class, id);
        jdbc.update("""
                DELETE FROM fichas_ia WHERE id_consulta IN
                    (SELECT id_historial FROM historiales_clinicos WHERE id_paciente = ?)
                """, id);
        jdbc.update("DELETE FROM historiales_clinicos WHERE id_paciente = ?", id);
        jdbc.update("DELETE FROM vacunas WHERE id_paciente = ?", id);
        jdbc.update("DELETE FROM facturas WHERE id_cita IN (SELECT id_cita FROM citas WHERE id_paciente = ?)", id);
        jdbc.update("DELETE FROM citas WHERE id_paciente = ?", id);
        jdbc.update("DELETE FROM pacientes WHERE id_paciente = ?", id);
        return Map.of("idPaciente", id);
    }

    private void bloquearPaciente(long id) {
        if (jdbc.queryForList("SELECT id_paciente FROM pacientes WHERE id_paciente = ? FOR UPDATE",
                Long.class, id).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "El expediente no existe.");
        }
    }

    private long resolverTutor(long id, NuevoTutor nuevo, Authentication actor) {
        boolean puedeCrearCuenta = actor.getAuthorities().stream().anyMatch(rol ->
                rol.getAuthority().equals("ROLE_RECEPCIONISTA") || rol.getAuthority().equals("ROLE_ADMINISTRADOR"));
        if (nuevo != null) {
            return vincularTutor(nuevo, puedeCrearCuenta);
        }
        if (puedeCrearCuenta) {
            var pendientes = jdbc.query("""
                    SELECT correo_contacto, documento_identidad, telefono, direccion
                    FROM propietarios WHERE id_propietario = ? AND id_usuario IS NULL
                      AND correo_contacto IS NOT NULL
                    """, (fila, numero) -> new NuevoTutor(fila.getString("correo_contacto"),
                    fila.getString("documento_identidad"), fila.getString("telefono"),
                    fila.getString("direccion"), null), id);
            if (!pendientes.isEmpty()) {
                return vincularTutor(pendientes.getFirst(), true);
            }
        }
        return id;
    }

    private long vincularTutor(NuevoTutor tutor, boolean puedeCrearCuenta) {
        String correo = tutor.correo().trim().toLowerCase(Locale.ROOT);
        String documento = tutor.documento().trim();
        if (puedeCrearCuenta && !Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM usuarios WHERE lower(correo) = ?)", Boolean.class, correo))) {
            if (documento.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El número de documento es demasiado largo.");
            }
            String nombre = tutor.nombreCompleto() == null || tutor.nombreCompleto().isBlank()
                    ? correo : tutor.nombreCompleto().trim();
            jdbc.update("""
                    INSERT INTO usuarios (nombre_completo, correo, contrasena, rol, activo)
                    VALUES (?, ?, ?, 'PROPIETARIO', true) ON CONFLICT DO NOTHING
                    """, nombre, correo, claves.encode(documento));
        }
        var ids = jdbc.query("""
                WITH correo_registrado AS (
                    SELECT id_usuario, rol, activo FROM usuarios WHERE lower(correo) = lower(?)
                ), cuenta AS (
                    SELECT id_usuario FROM correo_registrado WHERE activo AND rol = 'PROPIETARIO'
                ), tutor_vinculado AS (
                    SELECT id_propietario, documento_identidad FROM propietarios JOIN cuenta USING (id_usuario)
                ), tutor_guardado AS (
                    INSERT INTO propietarios (id_usuario, documento_identidad, telefono, direccion, correo_contacto)
                    SELECT (SELECT id_usuario FROM cuenta), ?, ?, ?, lower(?)
                    WHERE NOT EXISTS (SELECT 1 FROM tutor_vinculado)
                      AND NOT EXISTS (SELECT 1 FROM correo_registrado WHERE (rol <> 'PROPIETARIO' OR NOT activo))
                    ON CONFLICT (documento_identidad) DO UPDATE
                        SET id_usuario = COALESCE(propietarios.id_usuario, EXCLUDED.id_usuario),
                            telefono = EXCLUDED.telefono, direccion = EXCLUDED.direccion
                        WHERE propietarios.id_usuario IS NULL
                          AND propietarios.correo_contacto = EXCLUDED.correo_contacto
                    RETURNING id_propietario
                )
                SELECT id_propietario FROM tutor_vinculado WHERE documento_identidad = ?
                UNION ALL
                SELECT id_propietario FROM tutor_guardado
                """, (fila, numero) -> fila.getLong(1), correo, documento,
                tutor.telefono().trim(), tutor.direccion(), correo, documento);
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Usa un correo sin cuenta o con rol Propietario y verifica que el documento corresponda al tutor.");
        }
        return ids.getFirst();
    }

    @GetMapping("/citas/disponibilidad")
    public Map<String, List<String>> horariosDisponibles(@RequestParam long veterinario,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime fechaHora) {
        return Map.of("horarios", agenda.sugerirHorarios(veterinario, fechaHora).stream()
                .map(OffsetDateTime::toString).toList());
    }

    @PostMapping("/citas")
    @Transactional
    public ResponseEntity<Map<String, Long>> agendarCita(@Valid @RequestBody NuevaCita cita, Authentication usuario) {
        boolean propietario = esPropietario(usuario);
        if (!Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM pacientes p JOIN propietarios t USING (id_propietario)
                    LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
                    WHERE p.id_paciente = ? AND p.activo AND (NOT ? OR u.correo = ?))
                """, Boolean.class, cita.idPaciente(), propietario, usuario.getName()))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La mascota seleccionada no está disponible.");
        }
        if (!Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM usuarios WHERE id_usuario = ? AND rol = 'VETERINARIO' AND activo)
                """, Boolean.class, cita.idVeterinario()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un veterinario activo.");
        }
        try {
            var registrada = agenda.agendarCita(cita.idPaciente(), cita.idVeterinario(), cita.fechaHora(),
                    cita.tipoCita(), cita.motivoGeneral().trim());
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("idCita", registrada.getIdCita()));
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage(), ex);
        }
    }

    @PatchMapping("/citas/{id}")
    public Map<String, String> cambiarEstadoCita(@PathVariable long id,
            @Valid @RequestBody CambioCita cambio, Authentication usuario) {
        boolean propietario = esPropietario(usuario);
        if (propietario && !cambio.estado().equals("CANCELADA")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo puedes cancelar tus citas.");
        }
        int actualizadas = jdbc.update("""
                UPDATE citas c SET estado = ?, version = c.version + 1
                FROM pacientes p JOIN propietarios t USING (id_propietario)
                LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
                WHERE c.id_paciente = p.id_paciente AND c.id_cita = ?
                AND (NOT ? OR u.correo = ?)
                AND (c.estado = 'PENDIENTE' OR (c.estado = 'CONFIRMADA' AND ? = 'CANCELADA'))
                """, cambio.estado(), id, propietario, usuario.getName(), cambio.estado());
        if (actualizadas == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La cita ya no está disponible para ese cambio.");
        }
        return Map.of("estado", cambio.estado());
    }

    private boolean esPropietario(Authentication usuario) {
        return usuario.getAuthorities().stream().anyMatch(rol -> rol.getAuthority().equals("ROLE_PROPIETARIO"));
    }

    @PostMapping("/consultas")
    @Transactional
    public ResponseEntity<Map<String, Long>> registrarConsulta(@Valid @RequestBody NuevaConsulta consulta) {
        var ids = jdbc.query("""
                WITH atendida AS (
                    UPDATE citas SET estado = 'ATENDIDA', version = version + 1
                    WHERE id_cita = ? AND estado IN ('PENDIENTE', 'CONFIRMADA')
                    RETURNING id_cita, id_paciente, id_veterinario
                )
                INSERT INTO historiales_clinicos (id_cita, id_paciente, id_veterinario, motivo_consulta, diagnostico,
                    tratamiento, observaciones, peso_registrado, frecuencia_cardiaca, temperatura_c)
                SELECT id_cita, id_paciente, id_veterinario, ?, ?, ?, ?, ?, ?, ? FROM atendida
                RETURNING id_historial
                """, (fila, numero) -> fila.getLong(1), consulta.idCita(), consulta.motivo(),
                consulta.diagnostico(), consulta.tratamiento(), consulta.observaciones(), consulta.pesoKg(),
                consulta.frecuenciaCardiaca(), consulta.temperatura());
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Selecciona una cita pendiente o confirmada.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("idConsulta", ids.getFirst()));
    }

    @PostMapping("/vacunas")
    @Transactional
    public ResponseEntity<Map<String, Long>> registrarVacuna(@Valid @RequestBody NuevaVacuna vacuna) {
        if (vacuna.fechaRefuerzo() != null && vacuna.fechaRefuerzo().isBefore(vacuna.fechaAplicacion())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La próxima dosis debe ser posterior o igual a la aplicación.");
        }
        LoteVacuna lote = resolverLoteVacuna(vacuna);
        var ids = jdbc.query("""
                INSERT INTO vacunas (id_paciente, id_lote, id_veterinario, nombre_vacuna,
                                     fecha_aplicacion, proxima_dosis, observaciones)
                SELECT p.id_paciente, ?, u.id_usuario, ?, ?, ?, ?
                FROM pacientes p CROSS JOIN usuarios u
                WHERE p.id_paciente = ? AND p.activo AND u.id_usuario = ? AND u.rol = 'VETERINARIO' AND u.activo
                RETURNING id_vacuna
                """, (fila, numero) -> fila.getLong(1), lote.id(), lote.nombre(),
                vacuna.fechaAplicacion(), vacuna.fechaRefuerzo(), vacuna.observaciones(),
                vacuna.idPaciente(), vacuna.idVeterinario());
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona una mascota y un veterinario activos.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("idVacuna", ids.getFirst()));
    }

    private LoteVacuna resolverLoteVacuna(NuevaVacuna vacuna) {
        if (vacuna.idLote() != null) {
            var disponibles = jdbc.query("""
                    SELECT l.id_lote, p.nombre FROM lotes_inventario l JOIN productos p USING (id_producto)
                    WHERE l.id_lote = ? AND p.es_vacuna AND l.cantidad_disponible > 0
                      AND l.fecha_vencimiento >= ?
                    """, (fila, numero) -> new LoteVacuna(fila.getLong(1), fila.getString(2)),
                    vacuna.idLote(), vacuna.fechaAplicacion());
            if (disponibles.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Selecciona un lote de vacuna vigente y con existencias.");
            }
            return disponibles.getFirst();
        }
        if (vacuna.lote() == null || vacuna.lote().isBlank() || vacuna.nombre() == null || vacuna.nombre().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona una vacuna y su lote.");
        }
        var lotes = jdbc.queryForList("SELECT id_lote FROM lotes_inventario WHERE codigo_lote = ?",
                Long.class, vacuna.lote().trim());
        if (lotes.size() != 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usa un código de lote único registrado en inventario.");
        }
        return new LoteVacuna(lotes.getFirst(), vacuna.nombre().trim());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> estado(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("mensaje", ex.getReason()));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<Map<String, String>> duplicado() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("mensaje", "El expediente o documento del tutor ya está en uso."));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validacion() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "Revisa los datos de la mascota y del tutor."));
    }

    public record Paciente(long idMascota, long idPropietario, String expediente, String nombre, String especie,
                           String raza, String sexo, LocalDate fechaNacimiento, BigDecimal pesoKg,
                           String microchipId, boolean activo, OffsetDateTime fechaRegistro, boolean tieneFoto) {}
    public record Propietario(long idPropietario, Long idUsuario, String nombre, String documento,
                              String telefono, String direccion, boolean elegible, String correoPendiente) {}
    public record Listado(List<Paciente> pacientes, List<Propietario> propietarios,
                          List<Map<String, Object>> citas, List<Map<String, Object>> consultas,
                          List<Map<String, Object>> vacunas, List<Map<String, Object>> veterinarios,
                          List<Map<String, Object>> fichas) {}
    public record AprobacionFicha(@NotNull Boolean aprobada) {}
    public record VinculoTutor(@NotBlank @Email @Size(max = 150) String correo) {}
    public record NuevoPaciente(long idPropietario, @Valid NuevoTutor nuevoTutor,
                                @NotBlank @Size(max = 120) String codigoExpediente,
                                @NotBlank @Size(max = 80) String nombre, @NotBlank @Size(max = 40) String especie,
                                @Size(max = 60) String raza, @NotNull @Pattern(regexp = "MACHO|HEMBRA") String sexo,
                                @PastOrPresent LocalDate fechaNacimiento, @NotNull @Positive @DecimalMax("999.99") BigDecimal pesoKg,
                                @Size(max = 60) String microchipId) {}
    public record EdicionPaciente(long idPropietario, @Valid NuevoTutor nuevoTutor,
                                  @NotBlank @Size(max = 80) String nombre, @NotBlank @Size(max = 40) String especie,
                                  @Size(max = 60) String raza, @Pattern(regexp = "MACHO|HEMBRA") String sexo,
                                  @PastOrPresent LocalDate fechaNacimiento, @Positive @DecimalMax("999.99") BigDecimal pesoKg,
                                  @Size(max = 60) String microchipId) {}
    public record NuevoTutor(@NotBlank @Email @Size(max = 150) String correo,
                             @NotBlank @Size(max = 30) String documento, @NotBlank @Size(max = 20) String telefono,
                             @Size(max = 150) String direccion, @Size(max = 150) String nombreCompleto) {}
    public record NuevaCita(@Positive long idPaciente, @Positive long idVeterinario,
                            @NotNull OffsetDateTime fechaHora,
                            @NotNull @Pattern(regexp = "CONSULTA|VACUNACION|CONTROL|URGENCIA") String tipoCita,
                            @NotBlank @Size(max = 250) String motivoGeneral) {}
    public record CambioCita(@NotNull @Pattern(regexp = "CONFIRMADA|CANCELADA") String estado) {}
    public record NuevaConsulta(@Positive long idCita, @NotBlank String motivo, @NotBlank String diagnostico,
                                @NotBlank String tratamiento, String observaciones,
                                @Positive @DecimalMax("999.99") BigDecimal pesoKg,
                                @Positive Integer frecuenciaCardiaca, @Positive @DecimalMax("999.99") BigDecimal temperatura) {}
    public record NuevaVacuna(@Positive long idPaciente, @Positive long idVeterinario,
                              @Size(max = 120) String nombre, @Size(max = 50) String lote, @Positive Long idLote,
                              @NotNull @PastOrPresent LocalDate fechaAplicacion, LocalDate fechaRefuerzo,
                              @Size(max = 255) String observaciones) {}
    private record LoteVacuna(long id, String nombre) {}
}
