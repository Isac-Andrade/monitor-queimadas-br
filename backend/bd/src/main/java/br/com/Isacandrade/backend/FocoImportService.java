package br.com.Isacandrade.backend;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class FocoImportService {

    private static final DateTimeFormatter FORMATO =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private static final String INSERT_SQL = """
        INSERT INTO foco_queimada
          (id, data_hora_gmt, satelite, municipio, municipio_id, estado, estado_id,
           pais, bioma, frp, numero_dias_sem_chuva, precipitacao, risco_fogo, geom)
        VALUES
          (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ST_SetSRID(ST_MakePoint(?, ?), 4326))
        ON CONFLICT (id) DO NOTHING
        """;

    private final JdbcTemplate jdbc;

    public FocoImportService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int importar(Path arquivo) throws IOException {
        CSVFormat formato = CSVFormat.DEFAULT.builder()
                .setDelimiter('\t')
                .setHeader()
                .setSkipHeaderRecord(true)
                .build();

        try (Reader reader = Files.newBufferedReader(arquivo);
             CSVParser parser = formato.parse(reader)) {

            List<CSVRecord> registros = parser.getRecords();

            jdbc.batchUpdate(INSERT_SQL, registros, 1000, (ps, r) -> {
                ps.setObject(1, UUID.fromString(r.get("id")));

                OffsetDateTime quando = LocalDateTime
                        .parse(r.get("data_hora_gmt"), FORMATO)
                        .atOffset(ZoneOffset.UTC);
                ps.setObject(2, quando);

                ps.setString(3, r.get("satelite"));
                ps.setString(4, r.get("municipio"));
                ps.setInt(5, Integer.parseInt(r.get("municipio_id")));
                ps.setString(6, r.get("estado"));
                ps.setInt(7, Integer.parseInt(r.get("estado_id")));
                ps.setString(8, r.get("pais"));
                ps.setString(9, r.get("bioma"));

                setDoubleOuNulo(ps, 10, valor(r, "frp"));
                setDoubleOuNulo(ps, 11, valor(r, "numero_dias_sem_chuva"));
                setDoubleOuNulo(ps, 12, valor(r, "precipitacao"));
                setDoubleOuNulo(ps, 13, valor(r, "risco_fogo"));

                ps.setDouble(14, Double.parseDouble(r.get("lon"))); // longitude primeiro
                ps.setDouble(15, Double.parseDouble(r.get("lat"))); // latitude depois
            });

            return registros.size();
        }
    }

    private static void setDoubleOuNulo(PreparedStatement ps, int posicao, String valor)
            throws SQLException {
        if (valor == null || valor.isBlank()) {
            ps.setNull(posicao, Types.DOUBLE);
        } else {
            ps.setDouble(posicao, Double.parseDouble(valor.trim()));
        }
    }

    private static String valor(CSVRecord r, String coluna) {
        return r.isSet(coluna) ? r.get(coluna) : null;
    }
}