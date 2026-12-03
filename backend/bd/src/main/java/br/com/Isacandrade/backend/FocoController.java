package br.com.Isacandrade.backend;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;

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

    public record FocoProximoDto(
            UUID id,
            double lat,
            double lon,
            OffsetDateTime dataHoraGmt,
            String satelite,
            String municipio,
            String estado,
            String bioma,
            Double frp,
            double distanciaKm
    ) {}

    @GetMapping("/proximos")
    public List<FocoProximoDto> proximos(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "50") double raioKm) {

        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "lat deve estar entre -90 e 90, e lon entre -180 e 180");
        }
        if (raioKm <= 0 || raioKm > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "raioKm deve estar entre 0 e 500");
        }

        String sql = """
            SELECT id,
                   ST_Y(geom) AS lat,
                   ST_X(geom) AS lon,
                   data_hora_gmt,
                   satelite,
                   municipio,
                   estado,
                   bioma,
                   frp,
                   ST_Distance(geom::geography,
                               ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) / 1000.0
                       AS distancia_km
              FROM foco_queimada
             WHERE ST_DWithin(geom::geography,
                              ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography,
                              ?)
             ORDER BY distancia_km
             LIMIT 500
            """;

        return jdbc.query(sql, (rs, linha) -> new FocoProximoDto(
                rs.getObject("id", UUID.class),
                rs.getDouble("lat"),
                rs.getDouble("lon"),
                rs.getObject("data_hora_gmt", OffsetDateTime.class),
                rs.getString("satelite"),
                rs.getString("municipio"),
                rs.getString("estado"),
                rs.getString("bioma"),
                rs.getObject("frp", Double.class),
                rs.getDouble("distancia_km")
        ), lon, lat, lon, lat, raioKm * 1000);
    }
}