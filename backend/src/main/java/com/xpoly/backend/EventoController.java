package com.xpoly.backend;


import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/eventos")
public class EventoController {

    public record Evento(int id, String nombre, LocalDateTime fecha, String enlaceRegistro, String tcg) {}

    public record NuevoEvento(String nombre, LocalDateTime fecha, String enlaceRegistro, Integer idTcg) {}

    private final JdbcClient jdbc;
    private final SesionService sesiones;

    public EventoController(JdbcClient jdbc, SesionService sesiones) {
        this.jdbc = jdbc;
        this.sesiones = sesiones;
    }

    // Proximos eventos, vista para cualquier usuario
    @GetMapping
    public List<Evento> listar(
            @RequestHeader(value = "Authorization", required = false) String cabecera) {
        sesiones.exigirSesion(cabecera);
        return jdbc.sql("""
                SELECT e.id, e.nombre, e.fecha, e.enlace_registro, t.nombre AS tcg
                FROM eventos e JOIN tcg t ON t.id = e.id_tcg
                WHERE e.fecha >= CURDATE()
                ORDER BY e.fecha
                """)
                .query(Evento.class)
                .list();
    }

    // Crear eventos, administradores
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void crear(
            @RequestHeader(value = "Authorization", required = false) String cabecera,
            @RequestBody NuevoEvento e) {
        sesiones.exigirAdmin(cabecera);

        if (e.nombre() == null ||e.nombre().isBlank() || e.nombre().length() > 50) {
            throw error("El nombre debe tener entre 1 y 50 caracteres");
        }
        if (e.fecha() == null ||e.fecha().isBefore(LocalDateTime.now())) {
            throw error("La fecha debe ser futura");
        }
        if (e.idTcg() == null) {
            throw error("Elige un juego");
        }
        String enlace = e.enlaceRegistro() == null || e.enlaceRegistro().isBlank()
                ? null : e.enlaceRegistro().trim();
        if (enlace != null && (!enlace.matches("https?://.+") ||
                enlace.length() > 255)) {
            throw error("El enlace debe empezar por http:// o https://");
        }

        try {
            jdbc.sql("INSERT INTO eventos (nombre, fecha, enlace_registro, id_tcg) VALUES (?, ?, ?, ?)")
                    .params(e.nombre().trim(), e.fecha(), enlace, e.idTcg())
                    .update();
        } catch (DataIntegrityViolationException ex) {
            throw error("El juego no existe");
        }
    }

    private ResponseStatusException error(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
    }
}
