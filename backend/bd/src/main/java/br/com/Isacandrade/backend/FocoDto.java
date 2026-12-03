package br.com.Isacandrade.backend;

import java.time.OffsetDateTime;
import java.util.UUID;

public record FocoDto(
        UUID id,
        double lat,
        double lon,
        OffsetDateTime dataHoraGmt,
        String satelite,
        String municipio,
        String estado,
        String bioma,
        Double frp
) {}