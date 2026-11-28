CREATE TABLE foco_queimada(
    id                    UUID PRIMARY KEY,
    data_hora_gmt         TIMESTAMPTZ NOT NULL,
    satelite              VARCHAR(30) NOT NULL,
    municipio             VARCHAR(100),
    municipio_id          INTEGER,
    estado                VARCHAR(50),
    estado_id             INTEGER,
    pais                  VARCHAR(50),
    bioma                 VARCHAR(50),
    frp                   DOUBLE PRECISION,
    numero_dias_sem_chuva DOUBLE PRECISION,
    precipitacao          DOUBLE PRECISION,
    risco_fogo            DOUBLE PRECISION,
    geom                  geometry(Point, 4326) NOT NULL
);

CREATE INDEX idx_foco_queimada_geom ON foco_queimada USING GIST (geom);
CREATE INDEX idx_foco_queimada_data ON foco_queimada (data_hora_gmt);