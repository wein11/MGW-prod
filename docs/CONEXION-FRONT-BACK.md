# Conexión front ↔ back — qué hicimos y cómo funciona

Documento para estudiar y defender la conexión del frontend (React) con el backend
(Spring Boot) en la presentación final.

## 1. Qué quedó conectado y qué no

| Funcionalidad | ¿Pega contra el back? | Endpoint |
|---|---|---|
| Registro | Sí | `POST /api/auth/register` |
| Iniciar sesión | Sí (devuelve token) | `POST /api/auth/login` |
| Listado y detalle de beats | Sí | `GET /api/beats` |
| Publicar beat | Sí (con token) | `POST /api/beats` |
| Editar beat (solo el dueño) | Sí (con token) | `PUT /api/beats/{id}` |
| Borrar beat (solo el dueño) | Sí (con token) | `DELETE /api/beats/{id}` |
| Ver comentarios de un beat | Sí | `GET /api/beats/{id}/comments` |
| Comentar | Sí (con token) | `POST /api/beats/{id}/comments` |
| Desafíos (lista) | Sí | `GET /api/challenges` |
| Crear desafío (solo discográfica) | Sí (con token) | `POST /api/challenges` |
| Ver entregas de un desafío | Sí | `GET /api/challenges/{id}/submissions` |
| Anotarse en un desafío (solo artistas, una entrega por persona) | Sí (con token). Si el beat es nuevo, antes se publica con `POST /api/beats` | `POST /api/challenges/{id}/submissions` |
| Recuperar contraseña | Sí (código simulado en la consola) | `POST /api/auth/forgot-password` + `POST /api/auth/reset-password?code=` |
| Ranking | Sí, solo lectura | `GET /api/ranking` + `GET /api/users/{id}` |
| Pasar a Premium (solo artistas) | Sí (con token). La tarjeta no se manda: el cobro lo simula el back | `POST /api/subscriptions/upgrade` + `GET /api/subscriptions/me` al iniciar sesión |
| Ver toplines de un beat y su estado | Sí | `GET /api/toplines` + `GET /api/collaborations` (el front los junta con `toTopline`) |
| Subir topline (artista, no en un beat propio) | Sí (con token). El back crea la colaboración en PENDING | `POST /api/toplines` |
| Editar el link / borrar mi topline | Sí (con token) | `PUT /api/toplines/{id}` · `DELETE /api/toplines/{id}` |
| Aceptar / rechazar / quitar una propuesta (dueño del beat) | Sí (con token) | `PUT /api/collaborations/{id}?status=` · `DELETE /api/collaborations/{id}` |
| Votar, Contacto | **No**, siguen simulados | — |

Lo simulado se ve y funciona igual, pero no se guarda en la base: con F5 vuelve a como estaba.

## 2. Los archivos que cambiaron

**Backend**
- `users/config/WebConfig.java` → `addCorsMappings`: habilita CORS para el front.
- `catalog/model/Beat.java` → campo `description` y relación `producer` (solo lectura).
- `catalog/model/BeatComment.java` → relación `author` (solo lectura).
- `docs/db/schema.sql` → columna `description` en `beats`.
- `docs/db/seed-demo.sql` (nuevo) → datos de demo: usuarios, beats, comentarios, desafíos y ranking.

**Frontend**
- `src/data/api.js` (nuevo) → el único lugar con `fetch`: `apiRequest()` + traductores.
- `src/context/AppContext.jsx` → carga los datos con `useEffect`, guarda el `token`, `login`/`register` reales.
- Páginas: `LoginPage`, `RegisterPage`, `PublishBeatForm`, `CommentsSection` (escriben); `BeatsPage`, `BeatDetailPage`, `ChallengesPage`, `RankingPage`, `HomePage`, `LiveBar` (leen y muestran "Cargando…"/error).
- `src/data/mockData.js` → se sacó lo que ahora viene de la base.

## 3. El viaje de un request (ejemplo: publicar un beat)

1. **Pantalla** — `PublishBeatForm` valida el formulario y llama a
   `apiRequest('/api/beats', { method: 'POST', token, body: {...} })`.
2. **api.js** — arma el `fetch` a `http://localhost:8080/api/beats` con los headers
   `Content-Type: application/json` y `Authorization: Bearer <token>`, y el body con `JSON.stringify`.
3. **Navegador (CORS)** — como el front está en el puerto 5173 y el back en el 8080, primero manda
   un `OPTIONS` ("preflight") preguntando si puede. El back responde que sí gracias a `addCorsMappings`.
4. **Interceptor** — `SessionAuthInterceptor` lee el token, lo busca en la tabla `sessions` y deja
   el `userId` en el request.
5. **Controller** — `BeatController.createBeat` chequea: sin `userId` → 401; campos vacíos → 400;
   no es artista o llegó al límite → 403.
6. **Service → Repository → MySQL** — `BeatService.create` pone el `producerId` con el usuario del
   token y `beatRepository.save` hace el `INSERT`.
7. **Respuesta** — vuelve `201 Created` con el beat en JSON.
8. **Front** — si `ok`, llama a `reloadBeats()`: hace `GET /api/beats`, traduce cada beat con `toBeat()`
   y lo guarda con `setBeats`. React re-dibuja el listado y el beat nuevo aparece primero.

Leer funciona igual pero más corto: `useEffect` → `fetch GET` → JSON → traductor → `useState` → re-render.

## 4. Conceptos clave

**CORS.** El navegador bloquea respuestas de un "origen" distinto (otro puerto cuenta como otro
origen) salvo que el servidor lo permita con headers `Access-Control-Allow-*`. Lo configuramos en el
back para un solo origen (`http://localhost:5173`), no para cualquiera (`*`).

**Token de sesión.** Al hacer login el back crea una fila en `sessions` con un token aleatorio y lo
devuelve. El front lo guarda en `useState` y lo manda en cada request que necesita saber quién es
(`Authorization: Bearer ...`). Además lo copia a `localStorage` (memoria del navegador que
sobrevive al F5), así al recargar se sigue logueado; "Salir" la borra. La contraseña nunca se
guarda en el front.

**useEffect + fetch.** `useEffect(() => { ... }, [])` corre una vez cuando se monta la app. Ahí se
piden los datos; mientras llegan, `loading` es `true` y las pantallas muestran "Cargando…". Si el back
no responde, `fetch` tira un error, `apiRequest` lo atrapa y devuelve `ok: false`, y se muestra un
mensaje de error en vez de romper la página.

**Traductores (`toBeat`, `toComment`, `toChallenge`).** El back devuelve los nombres de sus entidades
(`producer.displayName`, `createdAt`, `deadline`); las pantallas ya usaban otros (`ownerName`,
`publishedAt`, `closesAt`). Traducir en un solo lugar evitó reescribir todas las páginas.

**Relación de solo lectura (`@ManyToOne` con `insertable = false, updatable = false`).** El beat ya
guardaba `producerId`. Para devolver el nombre del productor sin requests extra, sumamos una relación
a `User` sobre la misma columna, pero marcada como solo lectura: se sigue escribiendo `producerId`
(así no cambió el alta ni los tests), y el objeto `producer` solo se usa para leer. Con
`@JsonIgnoreProperties({"email"})` no se expone el email en el listado de beats ni en los
comentarios. Ojo: `GET /api/users/{id}` (módulo users, ya existía antes) sí devuelve el email, y el
ranking lo usa para buscar el nombre; si el profe lo pregunta, es una mejora pendiente del back.

**Roles.** El back usa `ARTIST` / `DISCOGRAFICA` / `ADMIN`; el front usaba `ARTIST` / `LABEL`. Se
traducen en `api.js` (`toFrontRole` / `toBackRole`). Los admins no se pueden registrar: vienen
cargados en `schema.sql` y el back rechaza `ADMIN` en el registro (403).

## 5. Decisiones que te pueden preguntar

- **¿Por qué el ranking hace un request por productor?** `GET /api/ranking` devuelve solo
  `{ producerId, totalPoints }`. Para no modificar el módulo de desafíos (de otro integrante), el
  front busca el nombre con `GET /api/users/{id}`. Son pocas filas. La mejora sería que el back
  devuelva el nombre directamente.
- **¿Y los comentarios del listado?** El listado muestra cuántos comentarios tiene cada beat, así que
  al arrancar se piden los comentarios de cada beat. Con pocos beats está bien; con muchos convendría
  que el back devuelva el conteo.
- **¿Cómo muestra el título de una entrega si el back no lo guarda?** La tabla `submissions` guarda
  solo quién entregó (`producer_id`) y el link (`audio_url`). El back devuelve el nombre del productor
  gracias a la relación `Submission.producer` (`@ManyToOne` de solo lectura, igual que `Beat.producer`).
  El título y el BPM los completa el front buscando el beat publicado con el mismo link y el mismo
  productor (`withBeatData` en AppContext). Por eso "cargar uno nuevo" primero publica el beat.
  No hizo falta cambiar la base.
- **¿Y si alguien se anota dos veces desde Postman?** El back responde **409**: antes de guardar,
  `SubmissionService.alreadySubmitted` consulta `existsByChallengeIdAndProducerId`. El front también lo
  evita (muestra "Ya estás anotado"), pero la regla de verdad está en el back.
- **¿Por qué el front pide toplines y colaboraciones por separado?** En el back el estado de un
  topline (pendiente, aceptado, rechazado) vive en otra tabla, `collaborations`, que apunta al topline
  con `topline_id`. El front pide las dos listas y las junta en `toTopline` (api.js). Para aceptar o
  rechazar se usa el id de la **colaboración**, no el del topline.
- **¿Se puede subir un topline a un beat propio?** No: el back responde **403**
  (`ToplineService.isOwnBeat`). El front además oculta el formulario al dueño.
- **¿Por qué no hay "en votación"?** El back no guarda un estado del desafío: el front lo calcula con
  el `deadline` (abierto si todavía no venció, cerrado si ya pasó). La votación sigue simulada.
- **¿Por qué en Network se ven los requests dos veces?** En desarrollo `<StrictMode>` (main.jsx)
  monta los componentes dos veces a propósito para detectar errores; en el build final van una vez.
- **¿Por qué después de publicar se vuelve a pedir toda la lista?** Para mostrar el beat tal cual
  quedó en la base (con su id real, fecha y productor), en vez de inventarlo en el front.

## 6. Preguntas probables del profe (con respuesta corta)

1. **¿Qué es CORS y por qué lo necesitaron?** Ver sección 4: front y back en puertos distintos.
2. **¿Cómo sabe el back quién publica el beat?** Por el token del header `Authorization`; el
   interceptor lo busca en `sessions` y obtiene el `userId`. El front nunca manda el `producerId`.
3. **¿Qué pasa si el back está apagado?** `fetch` falla, `apiRequest` devuelve `ok: false, status: 0` y
   las pantallas avisan: Inicio, Beats, detalle, Desafíos y Ranking muestran "No se pudo conectar con
   el servidor"; Login, Registro, Publicar y Comentar muestran su propio mensaje de error.
4. **¿Dónde se guarda la sesión en el front? ¿Qué pasa con F5?** En `useState` del `AppContext`
   y una copia en `localStorage` (clave `mgw-session`: usuario, token y vencimiento). F5 reinicia
   React, pero `useState(() => loadStoredSession())` arranca con la copia: se sigue logueado.
   Si el token ya venció (24 h) no se recupera. "Salir" borra la copia.
   - **¿Es seguro?** Para el TPO sí; el tradeoff es que cualquier script de la página puede leer
     `localStorage`. En producción se usaría una cookie `httpOnly` (Spring Security, no visto).
5. **¿Por qué `async/await`?** `fetch` devuelve una Promise; `await` espera la respuesta sin bloquear
   la página, y el código queda en orden de lectura.
6. **¿Qué devuelve el login?** La entidad `Session` en JSON: `token`, `expiresAt` y el `user` (sin la
   contraseña, que tiene `@JsonIgnore`).
7. **¿Qué códigos HTTP manejan?** 200/201 éxito; 204 borrado sin cuerpo; 400 datos inválidos; 401
   sin sesión o credenciales malas; 403 sin permiso (rol, límite, beat ajeno o topline en beat propio); 404 no existe; 409
   email repetido en el registro o entrega repetida en un desafío.
8. **¿Por qué `useEffect` con `[]`?** Para pedir los datos una sola vez al montar la app; sin el
   array se ejecutaría en cada render y haría requests infinitos.
9. **¿Qué cambió en la base?** La columna `description` en `beats` (`ALTER TABLE beats ADD COLUMN
   description TEXT;` si ya tenían la base creada) y el script `seed-demo.sql` con los datos de demo.
10. **¿Qué quedó sin conectar y por qué?** Toplines, votos y Contacto.
    Se priorizó el recorrido principal (sesión, lectura y escritura) para la presentación.

## 7. Correcciones del profesor (29/11)

**Discográfica crea desafíos.** El back ya lo permitía (`canCreateChallenge`: DISCOGRAFICA o ADMIN).
Se agregó `CreateChallengeForm` arriba de `/desafios`, visible solo con cuenta de discográfica.
El **artista invitado pasó a ser opcional**: `guest_artist_id` acepta NULL, el controller solo
valida que exista y sea artista *si vino*, y `isGuestArtist` devuelve `false` cuando no hay
invitado (antes tiraba NullPointerException). La lista de artistas para elegir sale de los
beats ya cargados (cada beat trae su productor), sin endpoint nuevo. La fecha de cierre es un
`<input type="date">` con `min` = mañana.

**Recuperar contraseña** (link "¿Olvidaste tu contraseña?" en el login → `/recuperar`):
1. Email → `POST /api/auth/forgot-password`. El back genera un código de 6 dígitos
   (`SecureRandom`), lo guarda en la tabla `password_resets` con vencimiento a 15 minutos y
   **simula el mail imprimiéndolo en la consola del back**: `[MAIL SIMULADO] Código ...: 026097`.
   Responde 200 aunque el email no exista, para no revelar qué emails tienen cuenta.
2. Código + contraseña nueva → `POST /api/auth/reset-password?code=026097` con `{email, password}`.
   Si el código es de ese email, no venció y no se usó: guarda el **hash** nuevo y marca el
   código como usado (no se puede reusar). Si no: 400.
- Entidad `PasswordReset` + `PasswordResetRepository` (query derivada
  `findFirstByUserEmailAndCodeAndUsedFalse`) + `PasswordResetService`. Mismo patrón que `Session`.
- En la demo: pedir el código en la pantalla y copiarlo de la terminal donde corre el back.

**Vencimiento de la tarjeta.** Pasó de texto libre "MM/AA" a `<input type="month">`: el navegador
muestra un calendario de mes y año, no deja escribir cualquier cosa y `min` = mes actual
deshabilita los meses vencidos; `max` = diciembre de dentro de 20 años (`MAX_CARD_YEARS`), porque
una tarjeta real vence a 3-5 años de emitida y sin tope se podía poner "vence en 2150". `isValidExpiry` queda de respaldo (valida "AAAA-MM" y que no
esté vencida) por si un navegador no muestra el calendario (Safari y Firefox de escritorio lo
muestran como texto: **presentar en Chrome**).

Preguntas probables:
- **¿Por qué el código se ve en la consola y no llega por mail?** No tenemos servidor de mail;
  el flujo es el real (código, vencimiento, un solo uso), solo el envío está simulado.
- **¿Por qué responde 200 si el email no existe?** Para no filtrar qué emails están registrados,
  igual que el 401 genérico del login.
- **¿Qué pasa si el desafío no tiene artista invitado?** Nadie puede elegir el "opportunity pick"
  y en el puntaje el voto del invitado simplemente no aparece.

**Si ya tenías la base creada**, correr una vez (no borra nada):

```sql
ALTER TABLE challenges MODIFY guest_artist_id BIGINT NULL;
-- y el CREATE TABLE password_resets de docs/db/schema.sql
```

## 8. Cómo levantarlo para la demo

```bash
# Base (una vez, sobre una base vacía)
mysql -u root -p mgw_prod < docs/db/schema.sql
mysql -u root -p mgw_prod < docs/db/seed-demo.sql
# Back
./mvnw spring-boot:run
# Front (otra terminal)
cd frontend && npm install && npm run dev
```

Usuarios: `artista@mgw.com`, `kira@mgw.com`, `discografica@mgw.com` (contraseña `mgw12345`).

Recorrido sugerido: Beats (lista desde la base) → Entrar como DJ Nova → publicar un beat → comentar
en "Noche en Palermo" → **F5** y mostrar que sigue todo ahí → Ranking.
