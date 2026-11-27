package com.vetsoft.auth.controller;

import com.vetsoft.auth.model.RolUsuario;
import com.vetsoft.auth.model.Usuario;
import com.vetsoft.auth.repository.UsuarioRepository;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class CuentaController {
    private final UsuarioRepository usuarios;

    public CuentaController(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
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
