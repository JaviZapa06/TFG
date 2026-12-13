package com.xpoly.backend;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/cuenta")
public class CuentaController {

    public record Alias(String alias) {}
    public record Baja(String contrasena) {}

    private final JdbcClient jdbc;
    private final SesionService sesiones;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public CuentaController(JdbcClient jdbc, SesionService sesiones) {
        this.jdbc = jdbc;
        this.sesiones = sesiones;
    }

    @PutMapping("/alias")
    public void cambiarAlias(@RequestHeader("Authorization") String auth,
                             @RequestBody Alias a) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        if (a.alias() == null || a.alias().isBlank() || a.alias().trim().length() > 50) {
            throw error(HttpStatus.BAD_REQUEST, "El alias debe tener entre 1 y 50 caracteres");
        }
        try {
            jdbc.sql("UPDATE usuarios SET alias = ? WHERE id = ?")
                    .params(a.alias().trim(), usuario).update();
        } catch (DuplicateKeyException e) {
            throw error(HttpStatus.CONFLICT, "Ese alias ya está en uso");
        }
    }

    @PostMapping("/baja")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void darDeBaja(@RequestHeader("Authorization") String auth,
                          @RequestBody Baja b) {
        SesionService.Sesion s = sesiones.exigirSesion(auth);
        int id = s.idUsuario();

        String hash = jdbc.sql("SELECT contrasena_hash FROM usuarios WHERE id = ?")
                .param(id).query(String.class).single();
        if (b.contrasena() == null || !encoder.matches(b.contrasena(), hash)) {
            throw error(HttpStatus.FORBIDDEN, "Contraseña incorrecta");
        }

        if ("administrador".equals(s.vista())) {
            int admins = jdbc.sql("SELECT COUNT(*) FROM usuarios WHERE vista = 'administrador'")
                    .query(Integer.class).single();
            if (admins <= 1) {
                throw error(HttpStatus.CONFLICT, "Eres el único administrador");
            }
        }

        // Las reservas sin pagar devuelven sus unidades al stock
        jdbc.sql("""
                UPDATE productos p
                SET p.cantidad = p.cantidad + (
                    SELECT SUM(r.cantidad) FROM usuarios_productos r
                    WHERE r.id_producto = p.id AND r.id_usuario = ? AND r.pagado = 0)
                WHERE p.id IN (
                    SELECT id_producto FROM usuarios_productos
                    WHERE id_usuario = ? AND pagado = 0)
                """).params(id, id).update();

        // Sesiones, juegos y reservas se borran en cascada; los resultados quedan anónimos
        jdbc.sql("DELETE FROM usuarios WHERE id = ?").param(id).update();
    }

    private ResponseStatusException error(HttpStatus estado, String mensaje) {
        return new ResponseStatusException(estado, mensaje);
    }
}