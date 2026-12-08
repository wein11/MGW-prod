package com.mgwprod.users.repository;

import com.mgwprod.users.model.PasswordReset;
import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.TestPropertySource;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace.ANY;

@DataJpaTest
@AutoConfigureTestDatabase(replace = ANY)
@TestPropertySource(properties = "spring.jpa.hibernate.ddl-auto=create-drop")
class PasswordResetRepositoryTest {

    @Autowired
    private PasswordResetRepository passwordResetRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void findsUnusedCodeOnlyForThatEmail() {
        User nova = entityManager.persist(newUser("nova@test.com"));
        User kira = entityManager.persist(newUser("kira@test.com"));
        passwordResetRepository.save(newReset(nova, "111111", false));
        passwordResetRepository.save(newReset(kira, "222222", false));

        assertThat(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("nova@test.com", "111111")).isPresent();
        // El código de Kira no sirve para cambiar la contraseña de Nova.
        assertThat(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("nova@test.com", "222222")).isEmpty();
    }

    @Test
    void ignoresCodesAlreadyUsed() {
        User nova = entityManager.persist(newUser("nova@test.com"));
        passwordResetRepository.save(newReset(nova, "111111", true));

        assertThat(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("nova@test.com", "111111")).isEmpty();
    }

    private User newUser(String email) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash("hash");
        user.setDisplayName(email);
        user.setRole(Role.ARTIST);
        return user;
    }

    private PasswordReset newReset(User user, String code, boolean used) {
        PasswordReset reset = new PasswordReset();
        reset.setUser(user);
        reset.setCode(code);
        reset.setExpiresAt(Instant.now().plusSeconds(900));
        reset.setUsed(used);
        return reset;
    }
}
