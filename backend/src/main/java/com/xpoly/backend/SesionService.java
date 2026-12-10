package com.xpoly.backend;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class SesionService {

    public record Sesion(int idUsuario, String alias, String vista) {}

    private final JdbcClient jdbc;
    private final SecureRandom random = new SecureRandom();

    public SesionService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // Genero un token aleatorio para usar 7 días
    public String crear(int idUsuario) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token =
                Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        jdbc.sql("""
                INSERT INTO sesiones (token_hash, id_usuario, expira)
                VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY ))
                """)
                .params(hash(token), idUsuario)
                .update();
        return token;
    }

    // Error 401 si no hay una sesión válida
    public Sesion exigirSesion(String cabecera) {
        return jdbc.sql("""
                        SELECT u.id AS id_usuario, u.alias, u.vista
                        FROM sesiones s
                        JOIN usuarios u ON u.id = s.id_usuario
                        WHERE s.token_hash = ? AND s.expira > NOW()
                        """)
                .param(hash(extraerToken(cabecera)))
                .query(Sesion.class)
                .optional()
                .orElseThrow(this::noAutorizado);
    }

    // Error 403 si el usuario no es administrador
    public Sesion exigirAdmin(String cabecera) {
        Sesion sesion = exigirSesion(cabecera);
        if (!"administrador".equals(sesion.vista())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Solo disponible para administradores");
        }
        return sesion;
    }

    public void cerrar(String cabecera) {
        jdbc.sql("DELETE FROM sesiones WHERE token_hash = ?")
                .param(hash(extraerToken(cabecera)))
                .update();
    }

    private String extraerToken(String cabecera) {
        if (cabecera == null || !cabecera.startsWith("Bearer ")) {
            throw noAutorizado();
        }
        return cabecera.substring(7);
    }

    private ResponseStatusException noAutorizado() {
        return  new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                "Inicia sesión de nuevo");
    }

    private String hash(String token) {
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    sha.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
