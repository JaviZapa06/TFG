package com.xpoly.backend;


import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record Registro(String nombre, String apellido1, String apellido2,
                           String alias, String email, String contrasena) {}

    public record Login(String email, String contrasena) {}

    // Lo que se envía a la app
    public record Usuario(int id, String alias, String vista, String token) {}

    private record UsuarioDb(int id, String alias, String vista, String contrasenaHash) {}

    private final JdbcClient jdbc;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    private final SesionService sesiones;

    public AuthController(JdbcClient jdbc, SesionService sesiones) {
        this.jdbc = jdbc;
        this.sesiones = sesiones;
    }

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public void registrar(@RequestBody Registro r) {
        obligatorio(r.nombre(), "nombre", 50);
        obligatorio(r.apellido1(), "primer apellido", 50);
        obligatorio(r.alias(), "alias", 50);
        obligatorio(r.email(), "email", 100);

        if (r.apellido2() != null && r.apellido2().length() > 50) {
            throw error("El segundo apellido es demasiado largo");
        }

        // BCrypt no admite más de 72 caracteres
        if (r.contrasena() == null || r.contrasena().length() < 8 || r.contrasena().length() > 72) {
            throw error("La contraseña tiene que tener entre 8 y 72 caracteres");
        }

        try {
            jdbc.sql("""
                    INSERT INTO usuarios (nombre, apellido1, apellido2, alias, email, contrasena_hash)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """)
                    .params(r.nombre().trim(),
                            r.apellido1().trim(),
                            r.apellido2(),
                            r.alias().trim(),
                            r.email().trim(),
                            encoder.encode(r.contrasena())
                    ).update();
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El email o el alias ya están en uso");
        }
    }

    @PostMapping("/login")
    public Usuario login(@RequestBody Login l) {
        if (l.email() == null || l.contrasena() == null) {
            throw error("Faltan el email o la contraseña");
        }

        UsuarioDb u = jdbc.sql("""
                            SELECT id, alias, vista, contrasena_hash
                            FROM usuarios WHERE email = ?
                            """)
                .param(l.email().trim())
                .query(UsuarioDb.class)
                .optional()
                .filter(x -> encoder.matches(l.contrasena(), x.contrasenaHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Email o contraseña incorrectos"));

        return new Usuario(u.id(), u.alias(), u.vista(), sesiones.crear(u.id()));
    }

    @GetMapping("/yo")
    public SesionService.Sesion yo(
            @RequestHeader(value = "Authorization", required = false) String cabecera) {
        return sesiones.exigirSesion(cabecera);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            @RequestHeader(value = "Authorization", required = false) String cabecera) {
        sesiones.cerrar(cabecera);
    }

    private void obligatorio(String valor, String campo, int maximo) {
        if (valor == null || valor.isBlank() || valor.length() > maximo) {
            throw error("Revisa el campo " + campo);
        }
    }

    private ResponseStatusException error(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
    }
}
