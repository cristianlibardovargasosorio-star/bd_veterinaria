package com.vetsoft.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RecuperacionController {
    private static final Logger LOG = LoggerFactory.getLogger(RecuperacionController.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private final ThreadPoolExecutor envios = new ThreadPoolExecutor(
            1, 2, 30, TimeUnit.SECONDS, new ArrayBlockingQueue<>(32));
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final JdbcTemplate jdbc;
    private final PasswordEncoder claves;
    private final ObjectMapper json;
    private final String apiKey;
    private final String remitente;
    private final URI login;

    public RecuperacionController(JdbcTemplate jdbc, PasswordEncoder claves, ObjectMapper json,
            @Value("${VETSOFT_RESEND_API_KEY:}") String apiKey,
            @Value("${VETSOFT_CORREO_REMITENTE:}") String remitente,
            @Value("${VETSOFT_WEB_ORIGEN:http://localhost:3000}") String origen) {
        this.jdbc = jdbc;
        this.claves = claves;
        this.json = json;
        this.apiKey = apiKey;
        this.remitente = remitente;
        this.login = URI.create(origen).resolve("/login");
        if (!apiKey.isBlank() && (login.getHost() == null || login.getUserInfo() != null
                || !("https".equals(login.getScheme())
                || ("http".equals(login.getScheme()) && "localhost".equals(login.getHost()))))) {
            throw new IllegalArgumentException("Configura VETSOFT_WEB_ORIGEN con HTTPS o localhost.");
        }
    }

    @PreDestroy
    void cerrarEnvios() {
        envios.shutdownNow();
    }

    @PostMapping("/api/auth/recuperacion")
    public ResponseEntity<Map<String, String>> solicitar(@Valid @RequestBody Solicitud solicitud) {
        if (apiKey.isBlank() || remitente.isBlank()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("mensaje", "La recuperación por correo aún no está habilitada."));
        }
        try {
            envios.execute(() -> enviarSiCorresponde(solicitud.correo().trim()));
        } catch (RejectedExecutionException ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("mensaje", "Intenta solicitar el enlace en unos minutos."));
        }
        return ResponseEntity.accepted().body(Map.of("mensaje",
                "Si el correo corresponde a una cuenta activa, recibirás un enlace de recuperación."));
    }

    private void enviarSiCorresponde(String correo) {
        try {
            byte[] aleatorio = new byte[32];
            RANDOM.nextBytes(aleatorio);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(aleatorio);
            var destinatarios = jdbc.queryForList("""
                    WITH emitido AS (
                        INSERT INTO recuperaciones_contrasena (id_usuario, token_hash, version_clave, solicitado_en)
                        SELECT id_usuario, ?, md5(contrasena), CURRENT_TIMESTAMP FROM usuarios
                        WHERE LOWER(correo) = LOWER(?) AND activo
                        ON CONFLICT (id_usuario) DO UPDATE SET token_hash = EXCLUDED.token_hash,
                            version_clave = EXCLUDED.version_clave, solicitado_en = EXCLUDED.solicitado_en
                        WHERE recuperaciones_contrasena.solicitado_en <= CURRENT_TIMESTAMP - INTERVAL '2 minutes'
                        RETURNING id_usuario
                    )
                    SELECT correo FROM usuarios JOIN emitido USING (id_usuario)
                    """, String.class, hash(token), correo);
            if (destinatarios.isEmpty()) return;

            var mensaje = Map.of("from", remitente, "to", List.of(destinatarios.getFirst()),
                    "subject", "Recupera tu contraseña de VetSoft",
                    "text", "Abre este enlace para elegir una contraseña nueva. Vence en 30 minutos y se puede usar una vez.\n\n"
                            + login + "#recuperar=" + token
                            + "\n\nSi no solicitaste este cambio, puedes ignorar este correo.");
            var peticion = HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(mensaje))).build();
            int estado = http.send(peticion, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (estado < 200 || estado >= 300) LOG.warn("El proveedor rechazó un correo de recuperación ({})", estado);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            LOG.warn("Falló un envío de recuperación de VetSoft ({})", ex.getClass().getSimpleName());
        }
    }

    @PostMapping("/api/auth/recuperacion/confirmar")
    public ResponseEntity<Map<String, String>> confirmar(@Valid @RequestBody Confirmacion solicitud) {
        if (!CuentaController.esContrasenaValida(solicitud.nueva())) {
            return error("Usa al menos 12 caracteres, una mayúscula, una minúscula, un número y un signo.");
        }
        String tokenHash = hash(solicitud.token());
        var cuentas = jdbc.queryForList("""
                SELECT u.id_usuario FROM usuarios u JOIN recuperaciones_contrasena r USING (id_usuario)
                WHERE r.token_hash = ? AND u.activo AND r.version_clave = md5(u.contrasena)
                AND r.solicitado_en > CURRENT_TIMESTAMP - INTERVAL '30 minutes'
                AND NOT EXISTS (
                    SELECT 1 FROM propietarios p WHERE p.id_usuario = u.id_usuario AND p.documento_identidad = ?
                )
                """, Long.class, tokenHash, solicitud.nueva());
        if (cuentas.isEmpty()) return error("El enlace ya no está disponible o la contraseña no es válida.");
        int actualizadas = jdbc.update("""
                WITH consumido AS (
                    DELETE FROM recuperaciones_contrasena
                    WHERE id_usuario = ? AND token_hash = ?
                    AND solicitado_en > CURRENT_TIMESTAMP - INTERVAL '30 minutes'
                    RETURNING id_usuario, version_clave
                )
                UPDATE usuarios u SET contrasena = ?
                FROM consumido WHERE u.id_usuario = consumido.id_usuario AND u.activo
                  AND consumido.version_clave = md5(u.contrasena)
                """, cuentas.getFirst(), tokenHash, claves.encode(solicitud.nueva()));
        return actualizadas == 1
                ? ResponseEntity.ok(Map.of("mensaje", "Contraseña actualizada. Ya puedes iniciar sesión."))
                : error("El enlace venció o ya fue utilizado.");
    }

    private static ResponseEntity<Map<String, String>> error(String mensaje) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", mensaje));
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    public record Solicitud(@NotBlank @Email @Size(max = 254) String correo) {}
    public record Confirmacion(@NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String token,
            @NotBlank @Size(max = 72) String nueva) {
        @Override
        public String toString() { return "Confirmacion[PROTECTED]"; }
    }
}
