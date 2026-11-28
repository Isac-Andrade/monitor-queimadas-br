package br.com.Isacandrade.backend;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.nio.file.Path;

@Component
public class ImportaçaoRunner implements CommandLineRunner {

    private final FocoImportService servico;

    public ImportaçaoRunner(FocoImportService servico) {
        this.servico = servico;
    }

    @Override
    public void run(String... args) throws Exception {
        int total = servico.importar(Path.of("../../dados/focos_diario_br_20261128.csv"));
        System.out.println("Focos processados: " + total);
    }
}