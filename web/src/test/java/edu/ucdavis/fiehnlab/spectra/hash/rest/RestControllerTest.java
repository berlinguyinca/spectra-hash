package edu.ucdavis.fiehnlab.spectra.hash.rest;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class RestControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private final String spectra = "{\n" +
            "\"ions\": [\n" +
            "{\n" +
            "\"mass\": 100,\n" +
            "\"intensity\": 1\n" +
            "},\n" +
            "{\n" +
            "\"mass\": 101,\n" +
            "\"intensity\": 2\n" +
            "},\n" +
            "{\n" +
            "\"mass\": 102,\n" +
            "\"intensity\": 3\n" +
            "}\n" +
            "],\n" +
            "\"metaData\": { }\n," +
            "\"type\": \"MS\"\n" +
            "}";

    private static final String SPLASH = "splash10-0udi-0900000000-f5bf6f6a4a1520a35d4f";

    @Test
    public void convertReturnsReferenceSplash() throws Exception {
        mockMvc.perform(post("/splash/it")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(spectra))
                .andExpect(status().isOk())
                .andExpect(content().string(SPLASH));
    }

    @Test
    public void validateAcceptsMatchingSplash() throws Exception {
        validate(SPLASH, true);
    }

    @Test
    public void validateRejectsDifferentSplash() throws Exception {
        validate("splash10-0udi-0900000000-00000000000000000000", false);
    }

    private void validate(String splash, boolean expected) throws Exception {
        mockMvc.perform(post("/splash/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"spectrum\": " + spectra + ", \"splash\": \"" + splash + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.validationSuccessful").value(expected))
                .andExpect(jsonPath("$.referenceSplash").value(SPLASH));
    }
}
