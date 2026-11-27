package com.vetsoft.clinic.repository;

import com.vetsoft.clinic.model.Cita;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.OffsetDateTime;
import java.util.List;

public interface CitaRepository extends JpaRepository<Cita, Long> {

    @Query("""
            SELECT c.fechaHora FROM Cita c
            WHERE c.estado <> 'CANCELADA'
              AND c.fechaHora > :desde AND c.fechaHora < :hasta
            """)
    List<OffsetDateTime> buscarHorariosOcupados(@Param("desde") OffsetDateTime desde, @Param("hasta") OffsetDateTime hasta);

    @EntityGraph(attributePaths = {"veterinario"})
    Page<Cita> findByFechaHoraBetweenOrderByFechaHoraAsc(
            OffsetDateTime inicio, OffsetDateTime fin, Pageable pageable);
}
