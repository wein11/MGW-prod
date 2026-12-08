package com.mgwprod.users.controller;

import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.Session;
import com.mgwprod.users.model.User;
import com.mgwprod.users.service.AuthService;
import com.mgwprod.users.service.PasswordResetService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Los únicos endpoints excluidos de SessionAuthInterceptor (ver WebConfig, /api/auth/**)
// — no hace falta tener sesión para crear una, loguearse o recuperar la contraseña.
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;

    public AuthController(AuthService authService, PasswordResetService passwordResetService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
    }

    // Cada chequeo de 400 acá es un `if` manual en vez de @Valid/@NotBlank en la entidad.
    @PostMapping("/register")
    public ResponseEntity<User> register(@RequestBody User user) {
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body(null);
        }
        if (user.getPassword() == null || user.getPassword().length() < 8) {
            return ResponseEntity.badRequest().body(null);
        }
        if (user.getDisplayName() == null || user.getDisplayName().isBlank()) {
            return ResponseEntity.badRequest().body(null);
        }
        if (user.getRole() == null) {
            return ResponseEntity.badRequest().body(null);
        }
        // Nadie puede crearse una cuenta de admin desde afuera: el admin ya viene cargado
        // en la base (ver el INSERT al final de docs/db/schema.sql).
        if (user.getRole() == Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(null);
        }
        if (authService.emailExists(user.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(null);
        }
        User created = authService.register(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Acá no hace falta ningún chequeo manual de campos: si algo viene vacío o mal,
    // simplemente no va a coincidir con ningún usuario real dentro de AuthService.login,
    // que ya junta todos los casos de fallo (campos faltantes incluidos) en el mismo
    // null -> 401.
    @PostMapping("/login")
    public ResponseEntity<Session> login(@RequestBody User credentials) {
        Session session = authService.login(credentials.getEmail(), credentials.getPassword());
        if (session == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(null);
        }
        return ResponseEntity.ok(session);
    }

    // Paso 1 de "olvidé mi contraseña". El body es un User con solo el email (mismo
    // truco que en /login: se reusa la entidad en vez de crear un DTO).
    // Siempre devuelve 200 aunque el email no exista: si respondiera 404, cualquiera
    // podría averiguar qué emails tienen cuenta.
    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(@RequestBody User request) {
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        passwordResetService.requestReset(request.getEmail());
        return ResponseEntity.ok().build();
    }

    // Paso 2: el código viaja como parámetro (?code=123456) y el body es un User con
    // email + password nueva. Misma regla de 8 caracteres que en el registro.
    // Código incorrecto, vencido o ya usado -> 400.
    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@RequestParam String code, @RequestBody User request) {
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        if (request.getPassword() == null || request.getPassword().length() < 8) {
            return ResponseEntity.badRequest().build();
        }
        if (!passwordResetService.resetPassword(request.getEmail(), code, request.getPassword())) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok().build();
    }
}
