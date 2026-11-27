package com.vetsoft.clinic.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/facturacion")
public class FacturacionController {
    private final JdbcTemplate jdbc;
    private final EmisorFiscal emisor;
    private final String emisorJson;

    public FacturacionController(JdbcTemplate jdbc, Environment entorno, ObjectMapper json) throws JsonProcessingException {
        this.jdbc = jdbc;
        this.emisor = EmisorFiscal.cargar(entorno);
        this.emisorJson = json.writeValueAsString(emisor);
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Facturas listar() {
        var facturas = jdbc.queryForList("""
                SELECT f.id_factura, COALESCE(f.id_cliente, p.id_propietario, 0) AS id_cliente, f.id_usuario_cajero,
                       to_char(f.fecha_emision AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha,
                       to_char(f.fecha_pago AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS fecha_pago,
                       CASE f.estado WHEN 'PENDIENTE' THEN 'BORRADOR' ELSE f.estado END AS estado,
                       f.total, f.valor_consulta, f.iva_total, f.iva_consulta_tarifa,
                       round(f.valor_consulta * f.iva_consulta_tarifa / 100, 2) AS iva_consulta,
                       CASE WHEN f.estado = 'PENDIENTE' THEN COALESCE(f.emisor_fiscal, CAST(? AS jsonb))
                            ELSE f.emisor_fiscal END::text AS emisor_fiscal
                FROM facturas f LEFT JOIN citas c ON c.id_cita = f.id_cita
                LEFT JOIN pacientes p ON p.id_paciente = c.id_paciente
                ORDER BY f.fecha_emision DESC, f.id_factura DESC
                """, emisorJson);
        var detalles = jdbc.queryForList("""
                SELECT id_detalle, id_factura, COALESCE(id_lote, 0) AS id_lote, id_producto,
                       cantidad, COALESCE(precio_unitario, subtotal / cantidad) AS precio_unitario,
                       subtotal, iva_tarifa, round(subtotal * iva_tarifa / 100, 2) AS iva
                FROM detalles_factura ORDER BY id_detalle
                """);
        return new Facturas(facturas, detalles);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> crear(@Valid @RequestBody NuevaFactura factura, Principal actor) {
        var ids = jdbc.query("""
                INSERT INTO facturas (id_cliente, id_usuario_cajero, total, estado, emisor_fiscal)
                SELECT t.id_propietario, u.id_usuario, 0, 'PENDIENTE', CAST(? AS jsonb)
                FROM propietarios t CROSS JOIN usuarios u
                WHERE t.id_propietario = ? AND u.correo = ? AND %s
                RETURNING id_factura
                """.formatted(Tutores.ELEGIBLE), (fila, numero) -> fila.getLong(1), emisorJson, factura.idCliente(), actor.getName());
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un cliente registrado.");
        }
        return Map.of("idFactura", ids.getFirst());
    }

    @PostMapping("/{id}/detalles")
    @Transactional
    public Map<String, String> agregar(@PathVariable long id, @Valid @RequestBody NuevoDetalle detalle) {
        bloquearBorrador(id);
        BigDecimal tarifa = tarifaIva(id, detalle.ivaTarifa());
        var lotes = jdbc.query("""
                SELECT l.id_producto, l.cantidad_disponible, p.precio_unitario
                FROM lotes_inventario l JOIN productos p USING (id_producto)
                WHERE l.id_lote = ? AND (l.fecha_vencimiento IS NULL OR l.fecha_vencimiento >= CURRENT_DATE)
                """, (fila, numero) -> new LoteVenta(fila.getLong(1), fila.getInt(2), fila.getBigDecimal(3)), detalle.idLote());
        if (lotes.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El lote no existe o está vencido.");
        }
        var lote = lotes.getFirst();
        Long cantidadActual = jdbc.queryForObject("""
                SELECT COALESCE(SUM(cantidad), 0) FROM detalles_factura WHERE id_factura = ? AND id_lote = ?
                """, Long.class, id, detalle.idLote());
        long cantidadFinal = cantidadActual + detalle.cantidad();
        if (cantidadFinal > lote.stock()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El lote no tiene stock suficiente.");
        }
        int modificadas = jdbc.update("""
                UPDATE detalles_factura SET cantidad = cantidad + ?, precio_unitario = ?, subtotal = (cantidad + ?) * ?
                WHERE id_factura = ? AND id_lote = ? AND iva_tarifa = ?
                """, detalle.cantidad(), lote.precio(), detalle.cantidad(), lote.precio(), id, detalle.idLote(), tarifa);
        if (modificadas == 0) {
            jdbc.update("""
                    INSERT INTO detalles_factura (id_factura, id_lote, id_producto, cantidad, precio_unitario, subtotal, iva_tarifa)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, id, detalle.idLote(), lote.producto(), detalle.cantidad(), lote.precio(),
                    lote.precio().multiply(BigDecimal.valueOf(detalle.cantidad())), tarifa);
        }
        recalcularTotal(id);
        return Map.of("mensaje", "Producto agregado a la factura.");
    }

    @PutMapping("/{id}/consulta")
    @Transactional
    public Map<String, String> guardarConsulta(@PathVariable long id, @Valid @RequestBody CargoConsulta cargo) {
        bloquearBorrador(id);
        BigDecimal tarifa = tarifaIva(id, cargo.ivaTarifa());
        jdbc.update("UPDATE facturas SET valor_consulta = ?, iva_consulta_tarifa = ? WHERE id_factura = ?",
                cargo.valor(), cargo.valor().signum() == 0 ? BigDecimal.ZERO : tarifa, id);
        recalcularTotal(id);
        return Map.of("mensaje", cargo.valor().signum() == 0 ? "Cargo de consulta retirado." : "Consulta agregada a la factura.");
    }

    private void recalcularTotal(long id) {
        jdbc.update("""
                UPDATE facturas f SET iva_total = d.iva + round(f.valor_consulta * f.iva_consulta_tarifa / 100, 2),
                    total = f.valor_consulta + d.base + d.iva + round(f.valor_consulta * f.iva_consulta_tarifa / 100, 2),
                    version = f.version + 1
                FROM (SELECT COALESCE(SUM(subtotal), 0) AS base,
                             COALESCE(SUM(round(subtotal * iva_tarifa / 100, 2)), 0) AS iva
                      FROM detalles_factura WHERE id_factura = ?) d
                WHERE f.id_factura = ?
                """, id, id);
    }

    private BigDecimal tarifaIva(long id, BigDecimal tarifa) {
        if (tarifa == null || tarifa.signum() == 0) return BigDecimal.ZERO;
        String responsabilidad = jdbc.queryForObject("""
                SELECT COALESCE(emisor_fiscal->>'responsabilidadIva', ?) FROM facturas WHERE id_factura = ?
                """, String.class, emisor.responsabilidadIva(), id);
        if ("NO_RESPONSABLE".equals(responsabilidad)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El emisor está configurado como no responsable de IVA.");
        }
        return tarifa;
    }

    @PostMapping("/{id}/confirmar")
    @Transactional
    public Map<String, Object> confirmar(@PathVariable long id, Principal actor) {
        bloquearBorrador(id);
        var lineas = jdbc.query("""
                SELECT id_lote, SUM(cantidad) AS unidades FROM detalles_factura
                WHERE id_factura = ? GROUP BY id_lote ORDER BY id_lote
                """, (fila, numero) -> new Consumo(fila.getObject(1, Long.class), fila.getInt(2)), id);
        BigDecimal valorConsulta = jdbc.queryForObject(
                "SELECT valor_consulta FROM facturas WHERE id_factura = ?", BigDecimal.class, id);
        if (lineas.isEmpty() && valorConsulta.signum() == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Agrega una consulta o un producto a la factura.");
        }
        for (var linea : lineas) {
            int modificado = jdbc.update("""
                    UPDATE lotes_inventario SET cantidad_disponible = cantidad_disponible - ?, version = version + 1
                    WHERE id_lote = ? AND cantidad_disponible >= ?
                      AND (fecha_vencimiento IS NULL OR fecha_vencimiento >= CURRENT_DATE)
                    """, linea.cantidad(), linea.lote(), linea.cantidad());
            if (modificado == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Un lote está vencido o ya no tiene stock suficiente.");
            }
            jdbc.update("""
                    INSERT INTO movimientos_inventario (id_lote, tipo, cantidad, cantidad_delta, motivo, id_usuario_responsable)
                    VALUES (?, 'SALIDA', ?, ?, ?, (SELECT id_usuario FROM usuarios WHERE correo = ?))
                    """, linea.lote(), linea.cantidad(), -linea.cantidad(), "Venta POS #" + id, actor.getName());
        }
        jdbc.update("""
                UPDATE facturas SET estado = 'PAGADA', fecha_pago = CURRENT_TIMESTAMP, version = version + 1,
                    emisor_fiscal = COALESCE(emisor_fiscal, CAST(? AS jsonb))
                WHERE id_factura = ?
                """, emisorJson, id);
        return jdbc.queryForMap("""
                SELECT 'Venta confirmada.' AS mensaje, total, valor_consulta, iva_total, iva_consulta_tarifa,
                       round(valor_consulta * iva_consulta_tarifa / 100, 2) AS iva_consulta,
                       emisor_fiscal::text AS emisor_fiscal
                FROM facturas WHERE id_factura = ?
                """, id);
    }

    @PostMapping("/{id}/anular")
    @Transactional
    public Map<String, String> anular(@PathVariable long id) {
        bloquearBorrador(id);
        jdbc.update("UPDATE facturas SET estado = 'ANULADA', version = version + 1 WHERE id_factura = ?", id);
        return Map.of("mensaje", "Factura anulada.");
    }

    private void bloquearBorrador(long id) {
        var estados = jdbc.query("SELECT estado FROM facturas WHERE id_factura = ? FOR UPDATE",
                (fila, numero) -> fila.getString(1), id);
        if (estados.isEmpty() || !estados.getFirst().equals("PENDIENTE")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La factura ya no está en borrador.");
        }
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> estado(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("mensaje", ex.getReason()));
    }

    public record Facturas(List<Map<String, Object>> facturas, List<Map<String, Object>> detallesFactura) {}
    public record NuevaFactura(@Positive long idCliente) {}
    public record NuevoDetalle(@Positive long idLote, @Positive int cantidad,
                               @PositiveOrZero @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal ivaTarifa) {}
    public record CargoConsulta(@NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal valor,
                                @PositiveOrZero @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal ivaTarifa) {}
    private record LoteVenta(long producto, int stock, java.math.BigDecimal precio) {}
    private record Consumo(Long lote, int cantidad) {}
}
