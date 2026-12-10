package com.xpoly.backend;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class TcgController {

    private final JdbcClient jdbc;

    public TcgController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/tcg")
    public List<Map<String, Object>> listar() {
        return jdbc.sql("SELECT id, nombre FROM tcg")
                .query()
                .listOfRows();
    }

}
