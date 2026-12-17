# MGW Prod: frontend (React + Vite)

Frontend conectado al backend de Spring Boot (`http://localhost:8080`). Sesión, beats, comentarios, toplines y colaboraciones, desafíos, entregas a los desafíos, ranking y el plan Premium salen de MySQL; los votos y Contacto siguen simulados. Explicación completa en `docs/CONEXION-FRONT-BACK.md`.

## Cómo correrlo (back + base + front)

```bash
# 1. Base de datos (una sola vez, sobre una base vacía mgw_prod)
mysql -u root -p mgw_prod < docs/db/schema.sql
mysql -u root -p mgw_prod < docs/db/seed-demo.sql

# 2. Backend (desde la raíz del repo)
./mvnw spring-boot:run   # queda en http://localhost:8080

# 3. Frontend (otra terminal)
cd frontend
npm install
npm run dev              # abre en http://localhost:5173
```

Si el backend no está corriendo, las pantallas avisan con un mensaje de error de conexión (no quedan en blanco).

## Comandos

- `npm run lint`: revisa el código (oxlint, con reglas de accesibilidad)
- `npm run build`: genera la versión final en `dist/`

## Usuarios de prueba (cargados por `seed-demo.sql`)

| Nombre | Email | Contraseña | Rol |
|---|---|---|---|
| DJ Nova | artista@mgw.com | mgw12345 | ARTIST |
| Kira Beats | kira@mgw.com | mgw12345 | ARTIST |
| Sello Sur | discografica@mgw.com | mgw12345 | LABEL (en la base: DISCOGRAFICA) |

También podés crear una cuenta en `/registro`: queda guardada en la base. El admin (`admin@mgw.com` / `admin1234`) solo existe cargado desde `schema.sql`.

## Qué se guarda y qué no

- Se guarda en MySQL: cuentas, beats publicados y comentarios.
- Sigue simulado (en memoria, se pierde con F5): los votos de los desafíos y Contacto. El pago de Premium es simulado: el back cambia el plan, pero los datos de tarjeta no se mandan ni se guardan nunca.
- F5 cierra la sesión (el token vive solo en memoria).

Premium y Colaboraciones son solo para cuentas de artista.

## Pruebas de punta a punta

Los resultados, las correcciones y cómo repetir la prueba están en `docs/qa/2026-11-05-qa-frontend.md`.

## Dónde está cada cosa

- `src/pages/`: una página por pantalla (cada uno trabaja en las suyas)
- `src/components/layout/`: header, footer, PageHeader, onda decorativa
- `src/components/ui/`: Button, FormField, Alert, StatusBadge, ConfirmDelete, EmptyState, PrivacyConsent
- `src/context/`: `AppContext`, con la sesión (usuario + token) y los datos compartidos (se usa con `useApp()`)
- `src/data/`: `api.js` (todos los `fetch` al backend), datos que siguen simulados y `fakeRequest`
- `src/utils/`: validaciones, formatos y ayudas de formularios

El plan completo está en `docs/superpowers/plans/2026-10-29-frontend-react.md`.
