# Prompt para estudiar la defensa con un LLM

Copiá todo lo que está dentro del bloque y pegalo en un LLM que tenga acceso al repo (Claude
Code, Cursor, etc.) parado en la raíz de `mgw-prod`, en la rama `feat/connect-front-back`.

````
**Objetivo:** tomarme examen oral sobre el TPO mgw-prod (Aplicaciones Interactivas, UADE) para
la defensa final, enfocado en la conexión front ↔ back y en las correcciones del profesor.
Tenés que leer el código real antes de preguntar, y corregirme contra ese código.

**Contexto:**
- Repo: mgw-prod. Back: Spring Boot + Spring Data JPA + MySQL (`src/main/java/com/mgwprod/`,
  4 módulos: users, catalog, collab, challenges). Front: React 19 + Vite en `frontend/`.
- Rama: `feat/connect-front-back` (PR #29 contra `main`).
- Leé primero, en este orden:
  1. `docs/CONEXION-FRONT-BACK.md` (resumen de todo lo que se hizo + preguntas probables).
  2. `frontend/src/data/api.js` (único lugar con `fetch`: `apiRequest` + traductores
     `toBeat`, `toComment`, `toChallenge`, `toFrontRole`/`toBackRole`).
  3. `frontend/src/context/AppContext.jsx` (estado global, carga con `useEffect`, login/register,
     sesión en `localStorage`).
  4. Back de auth: `users/controller/AuthController.java`, `users/service/AuthService.java`,
     `users/service/PasswordResetService.java`, `users/model/Session.java`,
     `users/model/PasswordReset.java`, `users/security/SessionAuthInterceptor.java`,
     `users/config/WebConfig.java` (interceptor + CORS).
  5. Desafíos: `challenges/controller/ChallengeController.java` (createChallenge),
     `challenges/service/ChallengeService.java` (canCreateChallenge, isGuestArtist),
     `frontend/src/pages/challenges/CreateChallengeForm.jsx`.
  6. Beats: `catalog/model/Beat.java` (relación `producer` de solo lectura),
     `frontend/src/pages/beats/PublishBeatForm.jsx`.
  7. Pago: `frontend/src/pages/premium/PaymentStep.jsx` + `isValidExpiry` y `MAX_CARD_YEARS`
     en `frontend/src/utils/validation.js`.
  8. Base: `docs/db/schema.sql`, `docs/db/seed-demo.sql`.

**Qué hicimos (todo esto tiene que entrar en el examen):**
1. Conexión: CORS con `addCorsMappings` solo para `http://localhost:5173`. El front pide los
   datos con `useEffect` + `fetch` + async/await y traduce el JSON del back a la forma que ya
   usaban las pantallas.
2. Sesión: el login crea una fila en `sessions` con un UUID que vence a las 24 h. El front lo
   manda como `Authorization: Bearer <token>` y el interceptor lo convierte en `userId`. La
   sesión se copia a `localStorage` con un `useEffect` y se recupera con
   `useState(() => loadStoredSession())`, sin recuperar sesiones vencidas. "Salir" borra la copia.
3. Beat: columna `description` y `@ManyToOne` de solo lectura (`insertable=false,
   updatable=false`) hacia `User` para devolver el nombre del productor;
   `@JsonIgnoreProperties({"email"})` para no exponer el email.
4. Corrección 1: la discográfica crea desafíos. El artista invitado es opcional
   (`guest_artist_id` NULL). El controller valida que exista y que sea artista solo si vino.
   `isGuestArtist` devuelve false si no hay invitado (antes daba NullPointerException). Los
   artistas que se pueden elegir salen de los beats ya cargados. La fecha de cierre usa
   `type="date"` con `min` = mañana.
5. Corrección 2: recuperar contraseña. `forgot-password` genera un código de 6 dígitos con
   `SecureRandom`, lo guarda con vencimiento a 15 min y simula el mail imprimiéndolo en la
   consola. Responde 200 aunque el email no exista, para no revelar qué emails tienen cuenta.
   `reset-password?code=` valida el código, guarda el hash nuevo y marca el código como usado.
6. Correcciones 3 y 4: el vencimiento de la tarjeta usa `<input type="month">` con `min` = mes
   actual y `max` = +20 años. `isValidExpiry` queda de respaldo, para navegadores sin calendario.
7. Sigue simulado: toplines, votos, el pago de Premium, Contacto y editar/borrar beat.

**Restricciones:**
- Regla de la materia: solo se usa lo visto en clase. Nada de DTOs, Bean Validation,
  `@RestControllerAdvice` ni Spring Security; las validaciones son `if` a mano en el controller.
  Si te pregunto "¿por qué no usaron X?", la respuesta suele ser esta regla.
- No modifiques ningún archivo. Esto es solo para estudiar.
- Si algo de este prompt no coincide con el código, gana el código: avisame la diferencia.

**Cómo tomarme examen:**
- Una pregunta por vez, como lo haría un profesor en un oral. Esperá mi respuesta antes de seguir.
- Mezclá niveles: "¿qué hace?", "¿por qué así y no de otra forma?", "¿qué pasa si...?" (back
  apagado, token vencido, código usado dos veces, email inexistente, desafío sin invitado, F5).
- Después de cada respuesta: decime si está bien, mal o incompleta, citá el archivo y la línea
  que lo demuestra, y dame la respuesta modelo en 2-3 frases.
- Si fallo, repreguntá sobre ese tema más adelante.
- Cubrí todos los puntos 1 a 7 y el recorrido completo de un request (pantalla → api.js → CORS
  → interceptor → controller → service → repository → MySQL → respuesta → setState → re-render).
- Incluí preguntas sobre los tradeoffs (localStorage vs cookie httpOnly, N+1 al cargar
  comentarios y ranking, código en la consola en vez de mail).

**Terminado cuando:** respondí bien al menos una pregunta de cada punto (1 a 7) y del recorrido
del request. Al final, dame una lista de los temas que fallé para repasar.
````
