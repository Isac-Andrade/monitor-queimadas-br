package br.com.Isacandrade.backend;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/focos")
public class FocoController {

    private final JdbcTemplate jdbc;

    public FocoController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<FocoDto> listar() {
        String sql = """
                SELECT id,
                       ST_Y(geom) AS lat,
                       ST_X(geom) AS lon,
                       data_hora_gmt,
                       satelite,
                       municipio,
                       estado,
                       bioma,
                       frp
                  FROM foco_queimada
                 ORDER BY data_hora_gmt DESC
                 LIMIT 500
                """;


        return jdbc.query(sql, (rs, linha) -> new FocoDto(
                rs.getObject("id", UUID.class),
                rs.getDouble("lat"),
                rs.getDouble("lon"),
                rs.getObject("data_hora_gmt", OffsetDateTime.class),
                rs.getString("satelite"),
                rs.getString("municipio"),
                rs.getString("estado"),
                rs.getString("bioma"),
                rs.getObject("frp", Double.class)
        ));
    }

    @GetMapping("/por-estado")
    public List<ContagemDto> porEstado() {
        String sql = """
                SELECT estado,
                       COUNT(*) AS total
                  FROM foco_queimada
                 GROUP BY estado
                 ORDER BY total DESC
                """;

        return jdbc.query(sql, (rs, linha) -> new ContagemDto(
                rs.getString("estado"),
                rs.getLong("total")
        ));
    }

    @GetMapping("/por-bioma")
    public List<ContagemDto> porBioma() {
        String sql = """
                SELECT bioma,
                       COUNT(*) AS total
                  FROM foco_queimada
                 GROUP BY bioma
                 ORDER BY total DESC
                """;

        return jdbc.query(sql, (rs, linha) -> new ContagemDto(
                rs.getString("bioma"),
                rs.getLong("total")
        ));
    }

}