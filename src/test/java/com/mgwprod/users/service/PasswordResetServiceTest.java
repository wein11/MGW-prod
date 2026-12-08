package com.mgwprod.users.service;

import com.mgwprod.users.model.PasswordReset;
import com.mgwprod.users.model.User;
import com.mgwprod.users.repository.PasswordResetRepository;
import com.mgwprod.users.repository.UserRepository;
import com.mgwprod.users.security.PasswordHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordResetRepository passwordResetRepository;

    private final PasswordHasher passwordHasher = new PasswordHasher();
    private PasswordResetService passwordResetService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        passwordResetService = new PasswordResetService(userRepository, passwordResetRepository, passwordHasher);
    }

    @Test
    void requestResetReturnsNullAndSavesNothingWhenEmailIsUnknown() {
        when(userRepository.findByEmail("nadie@test.com")).thenReturn(Optional.empty());

        assertThat(passwordResetService.requestReset("nadie@test.com")).isNull();
        verify(passwordResetRepository, never()).save(any(PasswordReset.class));
    }

    @Test
    void requestResetSavesSixDigitCodeThatExpiresIn15Minutes() {
        User user = new User();
        user.setEmail("artista@test.com");
        when(userRepository.findByEmail("artista@test.com")).thenReturn(Optional.of(user));

        String code = passwordResetService.requestReset("artista@test.com");

        ArgumentCaptor<PasswordReset> saved = ArgumentCaptor.forClass(PasswordReset.class);
        verify(passwordResetRepository).save(saved.capture());
        assertThat(code).matches("\\d{6}");
        assertThat(saved.getValue().getCode()).isEqualTo(code);
        assertThat(saved.getValue().getUser()).isSameAs(user);
        assertThat(saved.getValue().isUsed()).isFalse();
        assertThat(saved.getValue().getExpiresAt())
                .isBetween(Instant.now().plus(14, ChronoUnit.MINUTES), Instant.now().plus(16, ChronoUnit.MINUTES));
    }

    @Test
    void resetPasswordChangesHashAndMarksCodeAsUsed() {
        User user = new User();
        user.setPasswordHash(passwordHasher.hash("vieja12345"));
        PasswordReset reset = newReset(user, Instant.now().plus(10, ChronoUnit.MINUTES));
        when(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("artista@test.com", "123456"))
                .thenReturn(Optional.of(reset));

        boolean changed = passwordResetService.resetPassword("artista@test.com", "123456", "nueva12345");

        assertThat(changed).isTrue();
        assertThat(passwordHasher.matches("nueva12345", user.getPasswordHash())).isTrue();
        assertThat(reset.isUsed()).isTrue();
        verify(userRepository).save(user);
        verify(passwordResetRepository).save(reset);
    }

    @Test
    void resetPasswordFailsWhenCodeDoesNotMatch() {
        when(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("artista@test.com", "000000"))
                .thenReturn(Optional.empty());

        assertThat(passwordResetService.resetPassword("artista@test.com", "000000", "nueva12345")).isFalse();
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void resetPasswordFailsWhenCodeExpired() {
        User user = new User();
        user.setPasswordHash(passwordHasher.hash("vieja12345"));
        PasswordReset reset = newReset(user, Instant.now().minus(1, ChronoUnit.MINUTES));
        when(passwordResetRepository.findFirstByUserEmailAndCodeAndUsedFalse("artista@test.com", "123456"))
                .thenReturn(Optional.of(reset));

        assertThat(passwordResetService.resetPassword("artista@test.com", "123456", "nueva12345")).isFalse();
        assertThat(passwordHasher.matches("vieja12345", user.getPasswordHash())).isTrue();
        verify(userRepository, never()).save(any(User.class));
    }

    private PasswordReset newReset(User user, Instant expiresAt) {
        PasswordReset reset = new PasswordReset();
        reset.setUser(user);
        reset.setCode("123456");
        reset.setExpiresAt(expiresAt);
        return reset;
    }
}
