CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    city VARCHAR(255),
    created_at DATETIME NOT NULL
);

CREATE TABLE artist_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    genres VARCHAR(255),
    bio TEXT,
    bpm_min INT,
    bpm_max INT,
    experience_level VARCHAR(255),
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Códigos de "olvidé mi contraseña" (un uso, vencen a los 15 minutos).
-- Si ya tenías la base creada, alcanza con correr solo este CREATE TABLE.
CREATE TABLE password_resets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE beats (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    producer_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    genre VARCHAR(100) NOT NULL,
    bpm INT NOT NULL,
    music_key VARCHAR(20),
    audio_url VARCHAR(500) NOT NULL,
    description TEXT,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (producer_id) REFERENCES users(id)
);
-- Si ya tenías la base creada antes de que existiera la columna description,
-- no hace falta borrarla: alcanza con correr esta línea una sola vez:
-- ALTER TABLE beats ADD COLUMN description TEXT;

CREATE TABLE beat_comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    beat_id BIGINT NOT NULL,
    author_id BIGINT NOT NULL,
    text VARCHAR(1000) NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (beat_id) REFERENCES beats(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE toplines (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    artist_id BIGINT NOT NULL,
    beat_id BIGINT NOT NULL,
    audio_url VARCHAR(500) NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (artist_id) REFERENCES users(id),
    FOREIGN KEY (beat_id) REFERENCES beats(id) ON DELETE CASCADE
);

CREATE TABLE collaborations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    topline_id BIGINT NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL,
    decided_at DATETIME,
    FOREIGN KEY (topline_id) REFERENCES toplines(id) ON DELETE CASCADE
);

CREATE TABLE comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    topline_id BIGINT NOT NULL,
    author_id BIGINT NOT NULL,
    text VARCHAR(1000) NOT NULL,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (topline_id) REFERENCES toplines(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE challenges (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    created_by BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    genre VARCHAR(100) NOT NULL,
    bpm INT NOT NULL,
    music_key VARCHAR(20),
    theme VARCHAR(255),
    deadline DATETIME NOT NULL,
    guest_artist_id BIGINT,
    prize_first VARCHAR(255),
    prize_second VARCHAR(255),
    prize_third VARCHAR(255),
    opportunity_pick_submission_id BIGINT,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (guest_artist_id) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);
-- El artista invitado es opcional (guest_artist_id puede ser NULL). Si ya tenías la
-- base creada cuando la columna era NOT NULL, alcanza con correr esto una sola vez:
-- ALTER TABLE challenges MODIFY guest_artist_id BIGINT NULL;

CREATE TABLE submissions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    challenge_id BIGINT NOT NULL,
    producer_id BIGINT NOT NULL,
    audio_url VARCHAR(500) NOT NULL,
    submitted_at DATETIME NOT NULL,
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
    FOREIGN KEY (producer_id) REFERENCES users(id)
);

CREATE TABLE votes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    submission_id BIGINT NOT NULL,
    voter_id BIGINT NOT NULL,
    score INT NOT NULL,
    comment VARCHAR(1000),
    UNIQUE (submission_id, voter_id),
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (voter_id) REFERENCES users(id)
);

-- rank es palabra reservada en MySQL, por eso la columna se llama rank_position.
CREATE TABLE challenge_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    challenge_id BIGINT NOT NULL,
    submission_id BIGINT NOT NULL UNIQUE,
    rank_position INT NOT NULL,
    points_awarded INT NOT NULL,
    badge VARCHAR(255),
    prize_text VARCHAR(255),
    FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
);

CREATE TABLE subscriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    plan VARCHAR(20) NOT NULL,
    productions_count INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Único usuario admin. No se puede registrar un admin por la API, así que viene cargado acá.
-- Login: admin@mgw.com / admin1234
INSERT INTO users (email, password_hash, display_name, role, created_at)
VALUES ('admin@mgw.com', 'o5rW7U+M0v9WF1FY4KcPfQ==:vaXo23w6qzq8KmKME5b2koDyzygiC1FRxcVIGMAiUtg=', 'Admin', 'ADMIN', NOW());
