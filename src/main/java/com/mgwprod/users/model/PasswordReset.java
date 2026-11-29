package com.mgwprod.users.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

// Un pedido de "olvidé mi contraseña". Funciona parecido a Session: una fila con un
// valor secreto (acá un código de 6 dígitos), el usuario dueño y una fecha de
// vencimiento. La diferencia es que el código sirve UNA sola vez (campo used).
@Entity
@Table(name = "password_resets")
@Getter
@Setter
@NoArgsConstructor
public class PasswordReset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Un usuario puede pedir varios códigos (si pide otro, el anterior sigue en la
    // tabla pero vence solo a los 15 minutos).
    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // 6 dígitos que en una app real llegarían por mail. Acá el "envío" se simula
    // imprimiéndolo en la consola del backend (ver PasswordResetService).
    @Column(nullable = false)
    private String code;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    // true cuando ya se usó para cambiar la contraseña: así nadie puede reusarlo.
    @Column(nullable = false)
    private boolean used;
}
