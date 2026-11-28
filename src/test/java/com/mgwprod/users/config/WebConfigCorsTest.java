package com.mgwprod.users.config;

import com.mgwprod.catalog.controller.BeatController;
import com.mgwprod.catalog.service.BeatService;
import com.mgwprod.users.repository.SessionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Prueba la configuración de CORS de WebConfig simulando lo que hace el navegador:
// antes de un POST desde otro origen, manda un request OPTIONS ("preflight")
// preguntando si tiene permiso. Se usa BeatController como cualquier endpoint de /api.
@WebMvcTest(BeatController.class)
class WebConfigCorsTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BeatService beatService;

    @MockitoBean
    private SessionRepository sessionRepository;

    @Test
    void corsPreflightAllowsViteOrigin() throws Exception {
        mockMvc.perform(options("/api/beats")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    @Test
    void corsRejectsOtherOrigin() throws Exception {
        mockMvc.perform(options("/api/beats")
                        .header("Origin", "http://evil.com")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}
