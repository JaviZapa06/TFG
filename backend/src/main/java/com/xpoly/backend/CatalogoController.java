package com.xpoly.backend;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@RestController
public class CatalogoController {

    public record Producto(int id, String nombre, BigDecimal precio, int cantidad,
                           String imagenUrl, String tcg) {}
    public record NuevoProducto(String nombre, BigDecimal precio, Integer cantidad,
                                String imagenUrl, Integer idTcg) {}
    public record Pedido(int cantidad) {}
    public record Reserva(int id, String nombre, int cantidad,
                          BigDecimal precioFinal, boolean pagado) {}

    private final JdbcClient jdbc;
    private final SesionService sesiones;

    public CatalogoController(JdbcClient jdbc, SesionService sesiones) {
        this.jdbc = jdbc;
        this.sesiones = sesiones;
    }

    @GetMapping("/tcg/mios")
    public List<Integer> misJuegos(@RequestHeader("Authorization") String auth) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        return jdbc.sql("SELECT id_tcg FROM usuarios_tcg WHERE id_usuario = ?")
                .param(usuario)
                .query(Integer.class)
                .list();
    }

    @PutMapping("/tcg/mios")
    @Transactional
    public void elegirJuegos(@RequestHeader("Authorization") String auth,
                             @RequestBody List<Integer> ids) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        jdbc.sql("DELETE FROM usuarios_tcg WHERE id_usuario = ?").param(usuario).update();
        for (Integer id : ids.stream().distinct().toList()) {
            jdbc.sql("INSERT INTO usuarios_tcg (id_usuario, id_tcg) VALUES (?, ?)")
                    .params(usuario, id)
                    .update();
        }
    }

    @GetMapping("/productos")
    public List<Producto> listar(@RequestHeader("Authorization") String auth) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        return jdbc.sql("""
                SELECT p.id, p.nombre, p.precio, p.cantidad, p.imagen_url, t.nombre AS tcg
                FROM productos p
                JOIN tcg t ON t.id = p.id_tcg
                JOIN usuarios_tcg ut ON ut.id_tcg = p.id_tcg AND ut.id_usuario = ?
                ORDER BY t.nombre, p.nombre
                """)
                .param(usuario)
                .query(Producto.class)
                .list();
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    public void crear(@RequestHeader("Authorization") String auth,
                      @RequestBody NuevoProducto p) {
        sesiones.exigirAdmin(auth);
        if (p.nombre() == null || p.nombre().isBlank() || p.nombre().length() > 50
                || p.precio() == null || p.precio().signum() <= 0
                || p.precio().compareTo(new BigDecimal("9999999")) > 0
                || p.cantidad() == null || p.cantidad() < 0 || p.cantidad() > 999
                || p.idTcg() == null) {
            throw error(HttpStatus.BAD_REQUEST, "Revisa nombre, precio, stock y juego");
        }
        String imagen = p.imagenUrl() == null || p.imagenUrl().isBlank()
                ? null : p.imagenUrl().trim();
        if (imagen != null && (!imagen.startsWith("https://") || imagen.length() > 255)) {
            throw error(HttpStatus.BAD_REQUEST, "La imagen debe ser una URL https://");
        }
        try {
            jdbc.sql("INSERT INTO productos (id_tcg, nombre, precio, cantidad, imagen_url) VALUES (?, ?, ?, ?, ?)")
                    .params(p.idTcg(), p.nombre().trim(), p.precio(), p.cantidad(), imagen)
                    .update();
        } catch (DataIntegrityViolationException e) {
            throw error(HttpStatus.BAD_REQUEST, "No se pudo guardar el producto");
        }
    }

    // Descuento de stock y reserva en la misma transacción
    @PostMapping("/productos/{id}/reserva")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void reservar(@RequestHeader("Authorization") String auth,
                         @PathVariable int id, @RequestBody Pedido pedido) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        int n = pedido.cantidad();
        if (n < 1 || n > 999) {
            throw error(HttpStatus.BAD_REQUEST, "Cantidad no válida");
        }
        int filas = jdbc.sql("UPDATE productos SET cantidad = cantidad - ? WHERE id = ? AND cantidad >= ?")
                .params(n, id, n).update();
        if (filas == 0) {
            throw error(HttpStatus.CONFLICT, "No hay stock suficiente");
        }
        // El precio lo calcula el servidor, no la app
        jdbc.sql("""
                INSERT INTO usuarios_productos (id_usuario, id_producto, cantidad, precio_final)
                SELECT ?, id, ?, precio * ? FROM productos WHERE id = ?
                """)
                .params(usuario, n, n, id)
                .update();
    }

    @GetMapping("/reservas")
    public List<Reserva> reservas(@RequestHeader("Authorization") String auth) {
        int usuario = sesiones.exigirSesion(auth).idUsuario();
        return jdbc.sql("""
                SELECT r.id, p.nombre, r.cantidad, r.precio_final, r.pagado
                FROM usuarios_productos r JOIN productos p ON p.id = r.id_producto
                WHERE r.id_usuario = ? ORDER BY r.id DESC
                """)
                .param(usuario)
                .query(Reserva.class)
                .list();
    }

    private ResponseStatusException error(HttpStatus estado, String mensaje) {
        return new ResponseStatusException(estado, mensaje);
    }
}