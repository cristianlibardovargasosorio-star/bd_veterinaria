CREATE TABLE IF NOT EXISTS recuperaciones_contrasena (
    id_usuario BIGINT PRIMARY KEY REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    version_clave CHAR(32) NOT NULL,
    solicitado_en TIMESTAMPTZ NOT NULL
);
