package edu.ucdavis.fiehnlab.spectra.hash.core.validation.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.parallel.ResourceLock;
import org.junit.jupiter.api.parallel.Resources;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ValidationControllerTest {
    @TempDir
    Path directory;

    @Test
    void createsSplashForReferenceSpectrum() throws Exception {
        Path input = Files.writeString(directory.resolve("input.csv"), "100:1 101:2 102:3\n");
        Path output = directory.resolve("output.csv");

        new ValidationController().run("--create", "--spectra", "1", "--type", "ms",
                input.toString(), output.toString());

        var rows = Files.readAllLines(output);
        assertEquals(1, rows.size());
        assertTrue(rows.getFirst().contains("splash10-0udi-0900000000-f5bf6f6a4a1520a35d4f"), rows::toString);
    }

    @Test
    @ResourceLock(Resources.SYSTEM_OUT)
    void rejectsInvalidSpectrumType() throws Exception {
        var output = new ByteArrayOutputStream();
        PrintStream original = System.out;
        try (var capture = new PrintStream(output, true, StandardCharsets.UTF_8)) {
            System.setOut(capture);
            new ValidationController().run("--create", "--spectra", "1", "--type", "invalid");
        } finally {
            System.setOut(original);
        }

        String message = output.toString(StandardCharsets.UTF_8);
        assertTrue(message.contains("you provided an invalid spectra type, invalid"), message);
    }
}