-- Licitaciones de tecnología de las fuentes oficiales. No lleva personas de contacto ni adjudicatarios.
CREATE TABLE licitaciones (
    -- La dirección que la identifica en la fuente.
    id TEXT PRIMARY KEY,
    -- Dirección de su ficha en Landu. Se fija la primera vez: aunque cambie el título, la ficha sigue ahí.
    ruta TEXT NOT NULL UNIQUE,
    estado TEXT NOT NULL,
    cierra TIMESTAMPTZ,
    actualizado TIMESTAMPTZ NOT NULL,
    -- La fuente la ha retirado: deja de enseñarse.
    baja BOOLEAN NOT NULL DEFAULT FALSE,
    datos JSONB NOT NULL
);
CREATE INDEX licitaciones_abiertas ON licitaciones (cierra) WHERE estado = 'PUB' AND NOT baja;

-- Hasta dónde se ha leído cada fuente. Solo avanza si se ha leído todo lo anterior.
CREATE TABLE licitaciones_cargas (
    fuente TEXT PRIMARY KEY,
    leido_hasta TIMESTAMPTZ NOT NULL,
    terminada_at TIMESTAMPTZ NOT NULL
);

ALTER TABLE licitaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE licitaciones_cargas ENABLE ROW LEVEL SECURITY;
