-- ============================================================================
-- PARA ESTUDIAR: seed-demo.sql (datos de demo para la presentación)
-- ----------------------------------------------------------------------------
-- QUÉ ES: un script que carga en MySQL los mismos datos que el front mostraba
--   desde mockData.js (usuarios, beats, comentarios, desafíos y ranking), pero
--   ahora guardados en la base de verdad.
-- PARA QUÉ: schema.sql solo crea las tablas y el admin. Sin este script la demo
--   arrancaría vacía. Con él, cualquiera del grupo carga la base y ve lo mismo.
-- CUÁNDO SE CORRE: una vez, DESPUÉS de schema.sql y sobre una base recién creada:
--     mysql -u root -p mgw_prod < docs/db/schema.sql
--     mysql -u root -p mgw_prod < docs/db/seed-demo.sql
-- LOGIN DE DEMO: artista@mgw.com, kira@mgw.com, discografica@mgw.com
--   (todas con contraseña mgw12345). Admin: admin@mgw.com / admin1234.
-- CONCEPTOS:
--   - IDs explícitos: el admin es el 1 (lo crea schema.sql), los demás van del 2
--     en adelante. Así las FKs de beats/comentarios apuntan a usuarios conocidos.
--   - password_hash: NO se guarda "mgw12345", sino el hash generado con el
--     PasswordHasher del proyecto (formato salt:hash). El login vuelve a hashear
--     lo que escribe el usuario y compara.
--   - DATE_SUB/DATE_ADD con NOW(): las fechas quedan relativas al día en que se
--     carga la base, así un desafío "abierto" sigue abierto el día de la demo.
-- PREGUNTA PROBABLE: "¿Por qué el ranking muestra datos si nadie votó?"
--   → Porque este script carga directo los resultados (challenge_results) de un
--     desafío ya cerrado. En la app real esos resultados los genera el cierre
--     del desafío (PUT /api/challenges/{id}/close) a partir de los votos.
-- ============================================================================

-- Usuarios (contraseña de todos: mgw12345).
INSERT INTO users (id, email, password_hash, display_name, role, city, created_at) VALUES
(2, 'artista@mgw.com',      'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'DJ Nova',      'ARTIST',       'CABA',      DATE_SUB(NOW(), INTERVAL 90 DAY)),
(3, 'kira@mgw.com',         'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'Kira Beats',   'ARTIST',       'Rosario',   DATE_SUB(NOW(), INTERVAL 85 DAY)),
(4, 'discografica@mgw.com', 'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'Sello Sur',    'DISCOGRAFICA', 'CABA',      DATE_SUB(NOW(), INTERVAL 80 DAY)),
(5, 'tomi@mgw.com',         'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'Tomi Loop',    'ARTIST',       'La Plata',  DATE_SUB(NOW(), INTERVAL 75 DAY)),
(6, 'luna@mgw.com',         'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'Luna Sur',     'ARTIST',       'Neuquén',   DATE_SUB(NOW(), INTERVAL 70 DAY)),
(7, 'beto@mgw.com',         'lyytaxC7kLel96swT6ddQA==:WF+4HpODZOKsvVHaC15yM/NWFcxVaxXjbcz+3rrEAmw=', 'Beto Sampler', 'ARTIST',       'Córdoba',   DATE_SUB(NOW(), INTERVAL 65 DAY));

-- Beats (los mismos 8 de mockData.js).
INSERT INTO beats (id, producer_id, title, genre, bpm, music_key, audio_url, description, created_at) VALUES
(1, 2, 'Noche en Palermo',   'Trap',      140, 'Dm',  'https://soundcloud.com/djnova/noche-en-palermo',     'Trap oscuro con 808 largos y una melodía de piano en menor. Pensado para una voz melódica.', DATE_SUB(NOW(), INTERVAL 47 DAY)),
(2, 3, 'Cumbia Lunar',       'Cumbia',     98, 'Am',  'https://soundcloud.com/kirabeats/cumbia-lunar',      'Cumbia con sintes espaciales y güira bien al frente.', DATE_SUB(NOW(), INTERVAL 49 DAY)),
(3, 5, 'Río de Plata',       'Boom bap',   90, 'Gm',  'https://soundcloud.com/tomiloop/rio-de-plata',       'Boom bap con sample de bandoneón y batería con swing.', DATE_SUB(NOW(), INTERVAL 51 DAY)),
(4, 3, 'Madrugada Fría',     'Trap',      150, 'Cm',  'https://soundcloud.com/kirabeats/madrugada-fria',    'Trap rápido, hi-hats en tresillo y pads fríos.', DATE_SUB(NOW(), INTERVAL 54 DAY)),
(5, 2, 'Tarde de Domingo',   'Lo-fi',      82, 'Am',  'https://soundcloud.com/djnova/tarde-de-domingo',     'Lo-fi tranquilo con guitarra criolla y vinilo de fondo.', DATE_SUB(NOW(), INTERVAL 56 DAY)),
(6, 5, 'Baile en el Barrio', 'Cumbia',    102, 'Em',  'https://soundcloud.com/tomiloop/baile-en-el-barrio', 'Cumbia villera clásica con teclado y bajo saltado.', DATE_SUB(NOW(), INTERVAL 60 DAY)),
(7, 6, 'Perreo Austral',     'Reggaetón',  94, 'F#m', 'https://soundcloud.com/lunasur/perreo-austral',      'Dembow con percusión patagónica y voces cortadas.', DATE_SUB(NOW(), INTERVAL 64 DAY)),
(8, 7, 'Neón Suave',         'R&B',        72, 'Ebm', 'https://soundcloud.com/betosampler/neon-suave',      'R&B lento con Rhodes y bajo sintetizado.', DATE_SUB(NOW(), INTERVAL 69 DAY));

-- Comentarios (los de mockData.js; author_id = quien escribe).
INSERT INTO beat_comments (beat_id, author_id, text, created_at) VALUES
(1, 3, 'El bajo está enorme, me encantó la intro.', DATE_SUB(NOW(), INTERVAL 45 DAY)),
(1, 5, 'Le sumaría un poco más de aire al hi-hat.', DATE_SUB(NOW(), INTERVAL 44 DAY)),
(1, 6, 'Ideal para una topline melódica.',          DATE_SUB(NOW(), INTERVAL 43 DAY)),
(2, 2, 'Los sintes le quedan perfectos.',           DATE_SUB(NOW(), INTERVAL 48 DAY)),
(4, 5, 'Ese tresillo de hi-hat es una locura.',     DATE_SUB(NOW(), INTERVAL 53 DAY));

-- Desafíos: los crea la discográfica (4) y el artista invitado del jurado es Kira (3).
-- Los dos primeros siguen abiertos (deadline en el futuro); el tercero ya cerró.
INSERT INTO challenges (id, created_by, title, genre, bpm, music_key, theme, deadline, guest_artist_id, prize_first, prize_second, prize_third, created_at) VALUES
(1, 4, 'Mejor beat de trap',   'Trap',     145, NULL, 'libre',              DATE_ADD(NOW(), INTERVAL 7 DAY),  3, 'Sesión de estudio', NULL, NULL, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(2, 4, 'Cumbia futurista',     'Cumbia',   100, NULL, 'sin samples',        DATE_ADD(NOW(), INTERVAL 21 DAY), 3, 'Mezcla y master',   NULL, NULL, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(3, 4, 'Boom bap con samples', 'Boom bap',  88, NULL, 'sample obligatorio', DATE_SUB(NOW(), INTERVAL 30 DAY), 3, 'Pack de plugins',   NULL, NULL, DATE_SUB(NOW(), INTERVAL 60 DAY));

-- Entregas del desafío cerrado (3) y su podio. El ranking general suma estos puntos.
INSERT INTO submissions (id, challenge_id, producer_id, audio_url, submitted_at) VALUES
(1, 3, 2, 'https://soundcloud.com/djnova/boom-bap-desafio',    DATE_SUB(NOW(), INTERVAL 40 DAY)),
(2, 3, 3, 'https://soundcloud.com/kirabeats/boom-bap-desafio', DATE_SUB(NOW(), INTERVAL 39 DAY)),
(3, 3, 5, 'https://soundcloud.com/tomiloop/boom-bap-desafio',  DATE_SUB(NOW(), INTERVAL 38 DAY));

INSERT INTO challenge_results (challenge_id, submission_id, rank_position, points_awarded, badge, prize_text) VALUES
(3, 1, 1, 500, NULL, 'Pack de plugins'),
(3, 2, 2, 300, NULL, NULL),
(3, 3, 3, 150, NULL, NULL);
