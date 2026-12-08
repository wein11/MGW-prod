package com.mgwprod.users.repository;

import com.mgwprod.users.model.PasswordReset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetRepository extends JpaRepository<PasswordReset, Long> {
    // Query derivada del nombre del método: Spring arma solo el SELECT.
    // "UserEmail" navega la relación (password_resets.user -> users.email), así el
    // código solo sirve para el email que lo pidió. "UsedFalse" descarta los que ya
    // se usaron. "First" devuelve uno solo aunque (muy raro) hubiera dos iguales.
    Optional<PasswordReset> findFirstByUserEmailAndCodeAndUsedFalse(String email, String code);
}
