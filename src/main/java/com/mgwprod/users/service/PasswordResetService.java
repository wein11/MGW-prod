package com.mgwprod.users.service;

import com.mgwprod.users.model.PasswordReset;
import com.mgwprod.users.model.User;
import com.mgwprod.users.repository.PasswordResetRepository;
import com.mgwprod.users.repository.UserRepository;
import com.mgwprod.users.security.PasswordHasher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

// "Olvidé mi contraseña" en dos pasos:
//   1. requestReset(email): genera un código de 6 dígitos, lo guarda con vencimiento
//      y lo "manda por mail". No tenemos servidor de mail, así que el envío se
//      SIMULA imprimiendo el código en la consola del backend.
//   2. resetPassword(email, código, nueva): si el código es de ese email, no venció
//      y no se usó, cambia la contraseña (guardando solo el hash) y marca el código
//      como usado.
// Va en un service aparte de AuthService porque es otro problema (no es registro ni
// login) y tiene su propio repositorio.
@Service
public class PasswordResetService {

    private static final long CODE_DURATION_MINUTES = 15;

    // SecureRandom en vez de Random: genera números que no se pueden predecir,
    // importante porque el código es lo único que protege la cuenta.
    private final SecureRandom random = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetRepository passwordResetRepository;
    private final PasswordHasher passwordHasher;

    public PasswordResetService(UserRepository userRepository,
                                PasswordResetRepository passwordResetRepository,
                                PasswordHasher passwordHasher) {
        this.userRepository = userRepository;
        this.passwordResetRepository = passwordResetRepository;
        this.passwordHasher = passwordHasher;
    }

    // Devuelve el código generado, o null si el email no existe. El controller igual
    // responde 200 en los dos casos, para no revelar qué emails están registrados
    // (misma idea que el 401 genérico del login).
    @Transactional
    public String requestReset(String email) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return null;
        }

        // %06d rellena con ceros a la izquierda: 4821 -> "004821".
        String code = String.format("%06d", random.nextInt(1_000_000));

        PasswordReset reset = new PasswordReset();
        reset.setUser(user);
        reset.setCode(code);
        reset.setExpiresAt(Instant.now().plus(CODE_DURATION_MINUTES, ChronoUnit.MINUTES));
        reset.setUsed(false);
        passwordResetRepository.save(reset);

        // Envío de mail SIMULADO: en la demo el código se copia de esta línea.
        System.out.println("[MAIL SIMULADO] Código para recuperar la contraseña de " + email + ": " + code);
        return code;
    }

    // true si se cambió la contraseña; false si el código no es válido o venció.
    @Transactional
    public boolean resetPassword(String email, String code, String newPassword) {
        PasswordReset reset = passwordResetRepository
                .findFirstByUserEmailAndCodeAndUsedFalse(email, code)
                .orElse(null);
        if (reset == null || reset.getExpiresAt().isBefore(Instant.now())) {
            return false;
        }

        User user = reset.getUser();
        // Igual que en el registro: nunca se guarda la contraseña, solo su hash.
        user.setPasswordHash(passwordHasher.hash(newPassword));
        userRepository.save(user);

        reset.setUsed(true);
        passwordResetRepository.save(reset);
        return true;
    }
}
