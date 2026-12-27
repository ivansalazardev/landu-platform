-- Cuánto usa cada empresa el asistente, para poner un tope diario y saber lo que cuesta. No guarda lo que se escribe.
CREATE TABLE asistente_usos (
    empresa_id UUID NOT NULL REFERENCES empresas(id),
    dia DATE NOT NULL,
    preguntas INTEGER NOT NULL DEFAULT 0,
    entrada BIGINT NOT NULL DEFAULT 0,
    de_cache BIGINT NOT NULL DEFAULT 0,
    salida BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (empresa_id, dia)
);
ALTER TABLE asistente_usos ENABLE ROW LEVEL SECURITY;
