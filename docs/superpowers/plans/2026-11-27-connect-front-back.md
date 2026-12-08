# Conectar front React con back Spring — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El recorrido de demo (login/registro, beats, publicar, comentarios, desafíos y ranking en lectura) del front React lee y escribe contra la API Spring Boot en vez de `mockData.js`.

**Architecture:** El back suma CORS global y, en `catalog`, `description` + relaciones `@ManyToOne` de solo lectura a `User` para devolver nombres. El front centraliza `fetch` en `src/data/api.js` (request + traductores back→front) y `AppContext.jsx` carga datos con `useEffect` y guarda el token en `useState`.

**Tech Stack:** Java 21 + Spring Boot (webmvc, data-jpa) + MySQL / H2 en tests · React 19 + Vite + react-router-dom.

**Spec:** `docs/superpowers/specs/2026-11-27-connect-front-back-design.md`

## Global Constraints

- Solo lo visto en clase: `fetch` + `async/await`, `useState`/`useEffect`/Context. Sin axios, TanStack Query, Spring Security, DTOs, Bean Validation ni librerías nuevas.
- Back: tocar solo `users/config/WebConfig.java`, paquete `catalog`, `docs/db/`. No tocar `challenges`, `collab`, `billing`.
- Cada archivo tocado o creado lleva/actualiza su bloque `PARA ESTUDIAR` (formato de `frontend/src/data/fakeRequest.js`: QUÉ ES / PARA QUÉ / CONCEPTOS / PREGUNTA PROBABLE). En Java, comentarios explicativos al estilo de `Beat.java`.
- Comentarios en español; nunca citar "la clase N" o la cátedra como motivo — solo el porqué técnico.
- Código, nombres y commits en inglés. Commits a nombre de Santiago, **sin** trailer `Co-Authored-By` ni mención a Claude.
- `API_URL = 'http://localhost:8080'`; origen CORS permitido: `http://localhost:5173`.
- Roles: back `DISCOGRAFICA` ↔ front `LABEL`; `ARTIST` igual; `ADMIN` se mantiene `ADMIN` en el front (sin acciones de artista ni de sello). Admins solo vía `schema.sql`, nunca por registro.
- Token solo en `useState` (F5 cierra sesión).

## Review Focus

1. Back apagado → cada pantalla conectada muestra un mensaje de error legible, no pantalla en blanco ni excepción en consola. (Task 4: verificación manual con back detenido.)
2. Login con credenciales malas (401) → el mismo error "email o contraseña incorrectos" que hoy. (Task 5.)
3. Registro con email existente (409) → el mensaje de "ya existe una cuenta" que hoy muestra RegisterPage. (Task 5.)
4. Publicar beat siendo `LABEL`/`ADMIN` (403) o al límite de producciones (403) → mensaje de error, no beat fantasma en la lista. (Task 6.)
5. JSON de `/api/beats` y `/api/beats/{id}/comments` no expone `email` ni `passwordHash` del productor/autor. (Task 2: test de controller/serialización.)

---

### Task 1: CORS global

**Files:**
- Modify: `src/main/java/com/mgwprod/users/config/WebConfig.java`
- Test: `src/test/java/com/mgwprod/users/config/WebConfigCorsTest.java` (nuevo)

**Interfaces:**
- Produces: preflight `OPTIONS /api/**` desde `http://localhost:5173` responde 200 con `Access-Control-Allow-Origin: http://localhost:5173`.

- [ ] **Step 1: Test que falla** — `@SpringBootTest @AutoConfigureMockMvc`, `corsPreflightAllowsViteOrigin()`: `options("/api/beats").header("Origin","http://localhost:5173").header("Access-Control-Request-Method","POST")` → status 200 y header `Access-Control-Allow-Origin` = `http://localhost:5173`. Segundo test `corsRejectsOtherOrigin()`: origen `http://evil.com` → 403.
- [ ] **Step 2:** `./mvnw -q test -Dtest=WebConfigCorsTest` → FAIL.
- [ ] **Step 3:** En `WebConfig` agregar `addCorsMappings(CorsRegistry registry)`: `/api/**`, `allowedOrigins("http://localhost:5173")`, `allowedMethods("GET","POST","PUT","DELETE")`, `allowedHeaders("Authorization","Content-Type")`. Comentario: qué es CORS, por qué el navegador bloquea 5173→8080, por qué un solo origen.
- [ ] **Step 4:** `./mvnw -q test` → todo verde.
- [ ] **Step 5:** Commit `feat(back): allow CORS from Vite dev server`.

### Task 2: Beat con `description` y nombres de productor/autor

**Files:**
- Modify: `src/main/java/com/mgwprod/catalog/model/Beat.java`, `src/main/java/com/mgwprod/catalog/model/BeatComment.java`, `docs/db/schema.sql:31-41`
- Modify (si fallan por FK): `src/test/java/com/mgwprod/catalog/repository/BeatRepositoryTest.java`, `BeatCommentRepositoryTest.java`
- Test: `src/test/java/com/mgwprod/catalog/repository/BeatRepositoryTest.java` (tests nuevos)

**Interfaces:**
- Produces (JSON): `Beat` → `{ id, producerId, title, genre, bpm, key, audioUrl, description, createdAt, producer: { id, displayName, role, city, createdAt } }`. `BeatComment` → `{ id, authorId, text, createdAt, author: { id, displayName, ... } }`. `producer`/`author` nunca incluyen `email` ni `password*`.
- `producerId`/`authorId` siguen siendo los campos que se escriben (el service no cambia).

- [ ] **Step 1: Tests que fallan** en `BeatRepositoryTest`:
  - `savedBeatKeepsDescription()`: guarda beat con `setDescription("Trap oscuro")`, lo relee con `findById` → `getDescription()` = `"Trap oscuro"`.
  - `beatLoadsProducerFromProducerId()`: persiste un `User` (displayName `"DJ Nova"`, role `ARTIST`, email/passwordHash cualquiera), guarda beat con `producerId = user.getId()`, `flush()` + `clear()` del `TestEntityManager`, relee → `getProducer().getDisplayName()` = `"DJ Nova"`.
  - `producerJsonHidesEmail()`: serializar el beat releído con `ObjectMapper` (inyectado o `new ObjectMapper().findAndRegisterModules()`) → el string no contiene `"email"`.
- [ ] **Step 2:** `./mvnw -q test -Dtest=BeatRepositoryTest` → FAIL (no compila).
- [ ] **Step 3:** En `Beat`: `@Column(columnDefinition = "TEXT") private String description;` y `@ManyToOne @JoinColumn(name = "producer_id", insertable = false, updatable = false) @JsonIgnoreProperties({"email"}) private User producer;`. Igual en `BeatComment` con `author` sobre `author_id`. Comentario en cada uno: por qué solo lectura (se sigue escribiendo el id; el objeto es para mostrar el nombre) y por qué se oculta el email (endpoint público).
- [ ] **Step 4:** `./mvnw -q test` → si los tests de repositorio viejos fallan por la FK nueva (H2 genera la constraint), crear un `User` real en su setup y usar su id. Todo verde.
- [ ] **Step 5:** `schema.sql`: `description TEXT` en `CREATE TABLE beats` + comentario con `ALTER TABLE beats ADD COLUMN description TEXT;` para bases ya creadas.
- [ ] **Step 6:** Commit `feat(catalog): add beat description and expose producer/author names`.

### Task 3: Datos de demo

**Files:**
- Create: `docs/db/seed-demo.sql`

**Interfaces:**
- Produces: usuarios `artista@mgw.com` (DJ Nova, ARTIST, CABA), `kira@mgw.com` (Kira Beats, ARTIST, Rosario), `discografica@mgw.com` (Sello Sur, DISCOGRAFICA, CABA), pass `mgw12345`; los 6 beats y los comentarios de `mockData.js` (mismos títulos, géneros, bpm, key, audioUrl, description, autores mapeados a esos usuarios; autores que no existen como usuario → usar Kira Beats o DJ Nova); 1 desafío abierto (deadline a +14 días, guest_artist = Kira, created_by = Sello Sur) y 1 desafío cerrado con 2 submissions y 2 `challenge_results` (500 y 300 puntos) para que `/api/ranking` devuelva 2 filas.

- [ ] **Step 1:** Generar el hash de `mgw12345` con `PasswordHasher` del proyecto (test temporal o `jshell` con el classpath de `target/classes`; no commitear el helper). Mismo formato `salt:hash` que el admin.
- [ ] **Step 2:** Escribir `seed-demo.sql` con IDs explícitos (users 2-4, el admin es 1), `NOW()`/`DATE_ADD` para fechas, bloque `PARA ESTUDIAR` en comentario SQL (qué es, cuándo correrlo: después de `schema.sql`).
- [ ] **Step 3:** Verificar contra MySQL local: `mysql -uroot -padmin -e "DROP DATABASE IF EXISTS mgw_prod; CREATE DATABASE mgw_prod;"` → **pedir OK a Santiago antes del DROP** → `mysql ... mgw_prod < docs/db/schema.sql` y `< docs/db/seed-demo.sql`; levantar back y `curl -s localhost:8080/api/beats | head -c 300` muestra beats con `producer.displayName`; `curl -s localhost:8080/api/ranking` → 2 entradas; login con `curl -X POST .../api/auth/login -H 'Content-Type: application/json' -d '{"email":"artista@mgw.com","password":"mgw12345"}'` → 200 con `token`.
- [ ] **Step 4:** Commit `chore(db): add demo seed data`.

### Task 4: `api.js` + AppContext lee de la API

**Files:**
- Create: `frontend/src/data/api.js`
- Modify: `frontend/src/context/AppContext.jsx`, `frontend/src/pages/BeatsPage.jsx`, `frontend/src/pages/BeatDetailPage.jsx`, `frontend/src/pages/HomePage.jsx` (solo estados cargando/error si hace falta)

**Interfaces:**
- Produces en `api.js`:
  - `export const API_URL = 'http://localhost:8080'`
  - `export async function apiRequest(path, { method = 'GET', body, token } = {})` → `{ ok: boolean, status: number, data: any }`; agrega `Content-Type: application/json` si hay body y `Authorization: Bearer <token>` si hay token; si `fetch` tira (back caído) devuelve `{ ok: false, status: 0, data: null }`.
  - `toBeat(b)` → `{ id, title, genre, bpm, key, audioUrl, description, ownerName: b.producer?.displayName, publishedAt: b.createdAt.slice(0,10), cover }` con `cover` elegido por género sobre `assets/covers/cover-1..4.svg`.
  - `toComment(c, beatId)` → `{ id, beatId, authorName: c.author?.displayName, text, createdAt: c.createdAt.slice(0,10) }`.
  - `toChallenge(c)` → `{ id, title, genre, bpmRange: \`${c.bpm} BPM\`, rules: c.theme ?? 'libre', closesAt: c.deadline.slice(0,10), prize: c.prizeFirst, status: deadline futuro ? 'OPEN' : 'CLOSED' }`.
  - `toFrontRole(role)` / `toBackRole(role)`: `DISCOGRAFICA`↔`LABEL`, resto igual.
- Produces en `AppContext` (`value`): `user`, `token`, `beats`, `comments`, `challenges`, `ranking`, `loading`, `loadError`, `reloadBeats()`, `loadComments(beatId)`; se mantienen `toplines/setToplines`, `submissions/setSubmissions`, `upgradeToPremium` simulados.
  - `ranking`: array `{ position, name, points }`; `name` sale de `GET /api/users/{producerId}` (`displayName`), un request por entrada.

- [ ] **Step 1:** Crear `api.js` con su bloque `PARA ESTUDIAR` (preguntas probables: "¿qué es CORS?", "¿por qué traducir el JSON?", "¿qué pasa si el back está apagado?").
- [ ] **Step 2:** `AppContext`: `useEffect(() => {...}, [])` que carga beats, challenges y ranking; `comments` se cargan por beat con `loadComments(beatId)` (llamado desde `BeatDetailPage` en su propio `useEffect` con `[id]`). Actualizar el bloque `PARA ESTUDIAR` (sacar "SIN BACKEND", explicar useEffect + fetch, dependencias `[]`).
- [ ] **Step 3:** `ChallengesPage`, `RankingPage`, `HomePage` toman `challenges`/`ranking` de `useApp()` en vez de importarlos de `mockData` (`JURY_WEIGHTS`, `PRIZE_POINTS`, `RANKING_TOTAL_PRODUCERS` siguen de `mockData`; `RANKING_TOTAL_PRODUCERS` → `ranking.length` si queda inconsistente).
- [ ] **Step 4:** `cd frontend && npm run lint && npm run build` → sin errores.
- [ ] **Step 5:** Verificación en Chrome (back + seed corriendo, `npm run dev`): `/beats` muestra los 6 beats con productor, `/beats/1` muestra comentarios de la base, `/desafios` y `/ranking` con datos; consola sin errores CORS. Con el back apagado: mensaje de error visible en `/beats`.
- [ ] **Step 6:** Commit `feat(front): load beats, comments, challenges and ranking from API`.

### Task 5: Login y registro reales

**Files:**
- Modify: `frontend/src/context/AppContext.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/RegisterPage.jsx`

**Interfaces:**
- Consumes: `apiRequest`, `toFrontRole`, `toBackRole` (Task 4).
- Produces: `login(email, password): Promise<boolean>` — `POST /api/auth/login`; si ok, `setToken(data.token)` y `setUser({ id: data.user.id, name: data.user.displayName, role: toFrontRole(data.user.role), plan: 'FREE' })`. `register({ name, email, password, role, city }): Promise<'ok'|'exists'|'error'>` — `POST /api/auth/register` con `{ email, password, displayName: name, role: toBackRole(role), city }`; si 201, llama a `login(email, password)`. `logout()` limpia `user` y `token`.
- Se borran `accounts`/`findAccount` del context (ya no hay cuentas en memoria); `upgradeToPremium` sigue simulado sobre `user`.

- [ ] **Step 1:** Implementar en `AppContext`; actualizar su `PARA ESTUDIAR` (qué es el token, por qué `Bearer`, por qué en memoria).
- [ ] **Step 2:** `LoginPage`: reemplazar `await fakeRequest(600); if (!login(...))` por `if (!(await login(email, password)))`; mantener el estado "Enviando…". `RegisterPage`: `const result = await register(...)`; `'exists'` → mensaje actual de email duplicado; `'error'` → mensaje genérico. Actualizar sus `PARA ESTUDIAR`.
- [ ] **Step 3:** `npm run lint && npm run build`.
- [ ] **Step 4:** Chrome: login `artista@mgw.com`/`mgw12345` → entra como DJ Nova; contraseña mala → error actual; registro nuevo `LABEL` → entra y en la base queda `DISCOGRAFICA` (`mysql -uroot -padmin mgw_prod -e "select email, role from users"`); registro con `kira@mgw.com` → mensaje de duplicado.
- [ ] **Step 5:** Commit `feat(front): real login and registration against API`.

### Task 6: Publicar beat y comentar

**Files:**
- Modify: `frontend/src/pages/beats/PublishBeatForm.jsx`, `frontend/src/pages/beats/CommentsSection.jsx`

**Interfaces:**
- Consumes: `apiRequest`, `token`, `reloadBeats()`, `loadComments(beatId)` (Task 4/5).
- `POST /api/beats` body `{ title, genre, bpm: Number(bpm), key, audioUrl, description }` con token; 201 → `await reloadBeats()` y navegar como hoy; 403 → "Tu cuenta no puede publicar más beats" (o el rol); otro → error genérico.
- `POST /api/beats/{beatId}/comments` body `{ text }` con token; 201 → `await loadComments(beatId)`; 401 → "Iniciá sesión para comentar".

- [ ] **Step 1:** `PublishBeatForm`: sacar `fakeRequest`, `nextId`, `coverDefault`, `todayIso` si quedan sin uso; agregar campo descripción solo si el form no lo tiene (hoy manda `description: ''`). Actualizar `PARA ESTUDIAR`.
- [ ] **Step 2:** `CommentsSection`: sacar `fakeRequest`/`nextId`; usar el POST. Actualizar `PARA ESTUDIAR`.
- [ ] **Step 3:** `npm run lint && npm run build`.
- [ ] **Step 4:** Chrome: logueado como DJ Nova publicar un beat → aparece en `/beats`; **F5** → sigue apareciendo (viene de la base); comentar en `/beats/1` → aparece; logueado como Sello Sur → no puede publicar (mensaje).
- [ ] **Step 5:** Commit `feat(front): publish beats and comments through API`.

### Task 7: Explicación final + cierre

**Files:**
- Create: `docs/CONEXION-FRONT-BACK.md`
- Modify: `frontend/README.md` (cómo levantar back + seed + front)

- [ ] **Step 1:** `CONEXION-FRONT-BACK.md` en español, para estudiar: qué se conectó y qué sigue simulado; el viaje de un request (pantalla → `AppContext` → `api.js` → `fetch` → CORS → interceptor → controller → service → repository → MySQL → JSON → traductor → `useState` → re-render); qué es CORS y el token; por qué la relación de solo lectura; por qué el ranking pide nombres aparte; 8-10 preguntas probables del profe con respuesta.
- [ ] **Step 2:** `./mvnw -q test` y `cd frontend && npm run lint && npm run build` → verdes.
- [ ] **Step 3:** Commit `docs: explain front-back connection`.
- [ ] **Step 4:** `graphify update projects/mgw-prod` (desde el hub).
