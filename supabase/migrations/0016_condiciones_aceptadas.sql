-- Quién ha aceptado las condiciones de uso por cada empresa, cuándo y qué versión. No se edita ni se borra.
CREATE TABLE condiciones_aceptadas (
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    -- El día de esa versión, el mismo que se lee en la página.
    version DATE NOT NULL,
    -- Vacía si Landu dio el acceso sin correo. El nombre se copia: es el que tenía al aceptar.
    persona_id UUID REFERENCES personas (id),
    persona TEXT NOT NULL,
    aceptadas_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (empresa_id, version)
);
ALTER TABLE condiciones_aceptadas ENABLE ROW LEVEL SECURITY;
