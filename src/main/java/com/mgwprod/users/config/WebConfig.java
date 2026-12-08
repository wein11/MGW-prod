package com.mgwprod.users.config;

import com.mgwprod.users.repository.SessionRepository;
import com.mgwprod.users.security.SessionAuthInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Clase de configuración: acá es donde SessionAuthInterceptor queda enganchado al
// pipeline de requests. Sin este registro, la clase del interceptor existiría pero
// nunca se ejecutaría. También define CORS, para que el front (otro puerto) pueda
// llamar a la API.
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final SessionRepository sessionRepository;

    public WebConfig(SessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    // Spring llama a este método al arrancar para registrar nuestros interceptores.
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // Aplica a todo endpoint /api/** EXCEPTO /api/auth/** (register/login), porque
        // no tendría sentido exigir ya tener un token de sesión para poder loguearse.
        registry.addInterceptor(new SessionAuthInterceptor(sessionRepository))
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/auth/**");
    }

    // CORS (Cross-Origin Resource Sharing). El front de React corre en otro "origen"
    // (http://localhost:5173, el servidor de Vite) que el back (http://localhost:8080).
    // Por seguridad, el navegador bloquea las respuestas de un origen distinto salvo que
    // el servidor diga explícitamente "a este origen lo dejo pasar". Eso es lo que hace
    // este método: agrega los headers Access-Control-Allow-* a las respuestas de /api/**.
    // Antes de un POST/PUT/DELETE el navegador manda un request OPTIONS ("preflight")
    // para preguntar; Spring lo responde solo con estas reglas.
    // Se permite UN solo origen (el de Vite) en vez de "*" para que ninguna otra página
    // pueda llamar a la API desde el navegador de un usuario.
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE")
                // Authorization: para mandar el token ("Bearer ..."). Content-Type: para
                // poder mandar JSON en el body.
                .allowedHeaders("Authorization", "Content-Type");
    }
}
