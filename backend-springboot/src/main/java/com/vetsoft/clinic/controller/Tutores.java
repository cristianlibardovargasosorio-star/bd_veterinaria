package com.vetsoft.clinic.controller;

final class Tutores {
    // La consulta que usa este predicado identifica a propietarios con el alias t.
    static final String ELEGIBLE = """
            NOT EXISTS (
                SELECT 1 FROM usuarios cuenta
                WHERE (cuenta.rol <> 'PROPIETARIO' OR cuenta.eliminado)
                  AND (cuenta.id_usuario = t.id_usuario OR
                       (t.id_usuario IS NULL AND lower(cuenta.correo) = lower(t.correo_contacto)))
            )
            """;

    private Tutores() {}
}
