package com.vetsoft.auth.service;

import com.vetsoft.auth.dto.RegistroUsuarioRequestDto;
import com.vetsoft.auth.dto.UsuarioResponseDto;
import com.vetsoft.auth.exception.CorreoDuplicadoException;
import com.vetsoft.auth.model.Usuario;
import com.vetsoft.auth.model.RolUsuario;
import com.vetsoft.auth.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Servicio de administración de cuentas con correo único y contraseña protegida con BCrypt.
 */
@Service
public class AdminUsuarioService {

    private static final Logger log = LoggerFactory.getLogger(AdminUsuarioService.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminUsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UsuarioResponseDto registrarUsuarioInterno(RegistroUsuarioRequestDto request) {
        String correoNormalizado = request.getCorreo().trim().toLowerCase();

        Usuario existente = usuarioRepository.findByCorreoIgnoreCase(correoNormalizado).orElse(null);
        if (existente != null) {
            if (existente.isEliminado()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Este correo pertenece a una cuenta eliminada y sigue reservado. Usa otro correo.");
            }
            throw new CorreoDuplicadoException();
        }

        Usuario nuevoUsuario = new Usuario();
        nuevoUsuario.setNombreCompleto(request.getNombreCompleto().trim());
        nuevoUsuario.setCorreo(correoNormalizado);
        // Cifrado BCrypt antes de persistir; la contraseña en texto plano nunca se almacena ni registra
        nuevoUsuario.setContrasena(passwordEncoder.encode(request.getContrasena()));
        nuevoUsuario.setRol(request.getRol());
        nuevoUsuario.setActivo(true);

        try {
            Usuario guardado = usuarioRepository.save(nuevoUsuario);
            log.info("Cuenta registrada con correo={} y rol={}", guardado.getCorreo(), guardado.getRol());
            return UsuarioResponseDto.fromEntity(guardado);
        } catch (DataIntegrityViolationException ex) {
            if (ex.getCause() instanceof ConstraintViolationException violation
                    && "23505".equals(violation.getSQLState())
                    && "usuarios_correo_key".equals(violation.getConstraintName())) {
                throw new CorreoDuplicadoException();
            }
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public Page<UsuarioResponseDto> listarUsuariosPaginados(Pageable pageable) {
        return usuarioRepository.findAllByEliminadoFalseOrderByIdUsuarioDesc(pageable)
                .map(UsuarioResponseDto::fromEntity);
    }

    @Transactional
    public UsuarioResponseDto actualizarAcceso(long id, String administrador, RolUsuario rol, Boolean activo) {
        Usuario usuario = obtenerCuentaAdministrable(id, administrador);
        if (rol != null) {
            usuario.setRol(rol);
        }
        if (activo != null) {
            usuario.setActivo(activo);
        }
        usuarioRepository.registrarCambioDeAcceso(administrador,
                "Cuenta #" + id + ": " + usuario.getRol().name() + (usuario.isActivo() ? " activa" : " suspendida"));
        return UsuarioResponseDto.fromEntity(usuario);
    }

    @Transactional
    public void eliminarCuentaSuspendida(long id, String administrador) {
        Usuario usuario = obtenerCuentaAdministrable(id, administrador);
        if (usuario.isActivo()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Suspende la cuenta antes de eliminarla.");
        }
        usuario.marcarEliminado();
        usuarioRepository.registrarCambioDeAcceso(administrador, "Cuenta #" + id + ": eliminada");
    }

    private Usuario obtenerCuentaAdministrable(long id, String administrador) {
        boolean autorizado = usuarioRepository.findAllByRolAndActivoTrueOrderByIdUsuario(RolUsuario.ADMINISTRADOR)
                .stream().anyMatch(usuario -> usuario.getCorreo().equalsIgnoreCase(administrador));
        if (!autorizado) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta no tiene acceso administrativo.");
        }
        Usuario usuario = usuarioRepository.findById(id)
                .filter(cuenta -> !cuenta.isEliminado())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La cuenta no existe."));
        if (usuario.getCorreo().equalsIgnoreCase(administrador)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Otro administrador debe modificar tu cuenta.");
        }
        return usuario;
    }
}

