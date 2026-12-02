package com.vetsoft.auth.controller;

import com.vetsoft.auth.model.RolUsuario;
import com.vetsoft.auth.model.Usuario;
import com.vetsoft.auth.repository.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class CuentaController {
    private static final Pattern MINUSCULA = Pattern.compile("\\p{Ll}");
    private static final Pattern MAYUSCULA = Pattern.compile("\\p{Lu}");
    private static final Pattern NUMERO = Pattern.compile("\\p{Nd}");
    private static final Pattern SIGNO = Pattern.compile("[\\p{P}\\p{S}]");
    private final UsuarioRepository usuarios;
    private final PasswordEncoder claves;

    public CuentaController(UsuarioRepository usuarios, PasswordEncoder claves) {
        this.usuarios = usuarios;
        this.claves = claves;
    }

    @Transactional
    @PatchMapping("/api/auth/contrasena")
    public ResponseEntity<Map<String, String>> cambiarContrasena(
            Principal principal,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, defaultValue = "") String autorizacion,
            @RequestBody CambioContrasena cambio) {
        if (!autorizacion.startsWith("Bearer ") || principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("mensaje", "Vuelve a iniciar sesión."));
        }
        String nueva = cambio.nueva();
        if (!esContrasenaValida(nueva)) {
            return error("Usa al menos 12 caracteres, una mayúscula, una minúscula, un número y un signo. Acórtala si es demasiado larga.");
        }
        Usuario usuario = usuarios.bloquearPorCorreo(principal.getName())
                .filter(Usuario::isActivo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        String actual = cambio.actual();
        if (actual == null || actual.isEmpty() || actual.getBytes(StandardCharsets.UTF_8).length > 72
                || !claves.matches(actual, usuario.getContrasena())) {
            return error("La contraseña actual no es correcta.");
        }
        if (actual.equals(nueva) || (usuario.getRol() == RolUsuario.PROPIETARIO
                && usuarios.buscarDocumentoDelTutor(usuario.getCorreo()).filter(nueva::equals).isPresent())) {
            return error("Elige una contraseña nueva diferente de tu contraseña actual y de tu documento.");
        }
        usuario.setContrasena(claves.encode(nueva));
        return ResponseEntity.ok(Map.of("mensaje", "Contraseña actualizada."));
    }

    static boolean esContrasenaValida(String nueva) {
        return nueva != null && nueva.codePointCount(0, nueva.length()) >= 12
                && nueva.getBytes(StandardCharsets.UTF_8).length <= 72
                && MINUSCULA.matcher(nueva).find() && MAYUSCULA.matcher(nueva).find()
                && NUMERO.matcher(nueva).find() && SIGNO.matcher(nueva).find();
    }

    private ResponseEntity<Map<String, String>> error(String mensaje) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", mensaje));
    }

    public record CambioContrasena(String actual, String nueva) {
        @Override
        public String toString() {
            return "CambioContrasena[PROTECTED]";
        }
    }

    @GetMapping("/api/auth/cuenta")
    public Cuenta cuenta(Principal principal) {
        Usuario usuario = usuarios.findByCorreoIgnoreCase(principal.getName())
                .filter(Usuario::isActivo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return new Cuenta(usuario.getIdUsuario(), usuario.getNombreCompleto(), usuario.getCorreo(),
                usuario.getRol(), usuario.getFechaCreacion().toString());
    }

    public record Cuenta(long idUsuario, String nombreCompleto, String correo, RolUsuario rol, String fechaCreacion) {}
}
