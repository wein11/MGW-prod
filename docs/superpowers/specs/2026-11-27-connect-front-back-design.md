# Conectar el front React con el back Spring Boot — diseño

Fecha: 2026-11-27 · Rama: `feat/connect-front-back` (sale de `main`)

## Por qué

El profesor pidió que en la presentación final el frontend esté conectado al backend.
Santiago lo presenta y lo tiene que poder estudiar y defender, así que cada archivo tocado
lleva su bloque `PARA ESTUDIAR` (mismo formato que el resto del front) y al final se arma un
mensaje explicando qué se hizo. Pendiente: Santiago le confirma al profe si alcanza con este
recorte o hay que conectar todo.

## Alcance (opción 1: recorrido de demo)

Conectado al back:
- Registro y login reales (`POST /api/auth/register`, `POST /api/auth/login`), con token.
- Listado y detalle de beats (`GET /api/beats`, `GET /api/beats/{id}`).
- Publicar beat (`POST /api/beats`, con token).
- Comentarios de un beat: leer y escribir (`GET/POST /api/beats/{beatId}/comments`).
- Desafíos y ranking en **solo lectura** (`GET /api/challenges`, `GET /api/ranking`).

Queda simulado (se aclara en la defensa): toplines/colaboraciones, votar, Premium, Contacto,
editar/borrar beat (ManageBeat).

No-objetivos: Spring Security, persistir la sesión entre F5, librerías nuevas (axios, TanStack
Query), tocar código de `challenges`, `collab` o `billing` en el back.

## Enfoques considerados (los nombres que el front muestra)

El back guarda ids (`producerId`, `authorId`); el front muestra nombres.
1. **Mixta — elegida.** En `catalog` (módulo de Santiago/Mateo) `Beat` y `BeatComment` suman
   una relación `@ManyToOne` de solo lectura hacia `User`, así el JSON trae el nombre sin
   requests extra. En ranking (módulo de Paolo) el back no se toca: el front pide
   `GET /api/users/{id}` por cada productor que aparece.
2. Todo en el back: tocaba el módulo y los tests de Paolo antes de su defensa.
3. Todo en el front: N+1 requests en cada pantalla, difícil de defender.

## Diseño

### Back (solo `users/config` y `catalog`)
- **CORS** global en `WebConfig.java` (ya existe): `addCorsMappings` para `/api/**`, origen
  `http://localhost:5173`, métodos GET/POST/PUT/DELETE, header `Authorization`.
- **Beat:** columna nueva `description` (TEXT, opcional) + relación de solo lectura
  `producer` (`@ManyToOne`, `insertable=false, updatable=false` sobre `producer_id`).
  `producerId` sigue siendo lo que se escribe, así no cambia el alta ni los tests existentes.
- **BeatComment:** misma relación de solo lectura `author` sobre `author_id`.
- Para no exponer emails en endpoints públicos, la relación ignora `email` en el JSON
  (`@JsonIgnoreProperties`, de la misma librería que el `@JsonIgnore` que ya usa `User`).
- `schema.sql`: `description` en `CREATE TABLE beats` + `ALTER TABLE` comentado para quien
  ya tiene la base creada.
- `docs/db/seed-demo.sql` nuevo: usuarios de demo (artista@/kira@/discografica@mgw.com,
  pass `mgw12345`), los beats y comentarios de `mockData.js`, un desafío y resultados para que
  el ranking no esté vacío. Así la demo arranca con datos.

### Front
- `src/data/api.js` nuevo: `API_URL = 'http://localhost:8080'` y una función
  `apiRequest(path, options, token)` con `fetch` + `async/await`, que agrega
  `Authorization: Bearer` si hay token y devuelve `{ ok, status, data }`. También las
  funciones que traducen el JSON del back a la forma que ya usan las páginas
  (`toBeat`, `toComment`, `toChallenge`) — así las páginas casi no cambian.
- `AppContext.jsx`: `token` en `useState`; `login`/`register` pasan a ser `async` y llaman a
  la API; `beats`, `comments`, `challenges`, `ranking` se cargan con `useEffect` + `fetch`.
  Roles: back `DISCOGRAFICA` ↔ front `LABEL`; `ADMIN` entra como usuario logueado sin
  acciones de artista ni de sello.
- Páginas tocadas: Login, Register, PublishBeatForm, CommentsSection, Challenges, Ranking
  (y BeatsPage/BeatDetail/Home solo si hace falta un estado "cargando"/"error").
- Portada: el back no guarda imagen; el front elige una de `assets/covers` según el género.
- Estado del desafío: el front lo calcula con `deadline` (abierto / cerrado).

### Decisiones mías (revisables)
- Token solo en memoria (`useState`): F5 cierra la sesión, igual que hoy.
- Cada fetch muestra "Cargando…" y un mensaje si el back no responde.
- `mockData.js` queda solo para lo que sigue simulado.

## Terminado cuando
- Back (`./mvnw spring-boot:run`) + front (`npm run dev`) con la base cargada con
  `schema.sql` + `seed-demo.sql`: login con artista@mgw.com, publicar un beat, verlo en el
  listado, comentarlo, y recargar mostrando que sigue ahí (viene de la base).
- Sin errores de CORS en la consola de Chrome.
- `./mvnw test` verde; `npm run lint` y `npm run build` verdes.
- Cada archivo tocado con su bloque `PARA ESTUDIAR`; mensaje final de "qué hicimos".
- Commits a nombre de Santiago, sin atribución a Claude.
