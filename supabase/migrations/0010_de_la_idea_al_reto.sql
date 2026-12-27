-- La idea se madura, se acepta y después se decide cómo se resuelve. Conversación, archivos y a quién le llega un reto.
-- Contiene datos personales: sin políticas RLS, solo accede el propietario de las tablas (el servicio).
ALTER TABLE ideas DROP CONSTRAINT ideas_estado_check;
ALTER TABLE ideas
    ADD CONSTRAINT ideas_estado_check
        CHECK (estado IN ('recibida', 'aceptada', 'enviada', 'interna', 'resuelta', 'descartada', 'retirada')),
    -- Lo que se pidió al buscar fuera.
    ADD COLUMN busqueda JSONB;

CREATE TABLE idea_mensajes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idea_id UUID NOT NULL REFERENCES ideas (id),
    autor_id UUID REFERENCES personas (id),
    persona TEXT NOT NULL,
    texto TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL DEFAULT now(),
    orden BIGINT GENERATED ALWAYS AS IDENTITY
);
CREATE INDEX idea_mensajes_idea ON idea_mensajes (idea_id, orden);

-- El contenido está en la carpeta de archivos del servicio, con el identificador como nombre.
CREATE TABLE idea_archivos (
    id UUID PRIMARY KEY,
    idea_id UUID NOT NULL REFERENCES ideas (id),
    autor_id UUID REFERENCES personas (id),
    persona TEXT NOT NULL,
    nombre TEXT NOT NULL,
    bytes BIGINT NOT NULL CHECK (bytes > 0),
    at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Con qué nombre lo ven los proveedores. Vacío: no lo ven. Lo decide Landu después de abrirlo.
    compartido TEXT,
    orden BIGINT GENERATED ALWAYS AS IDENTITY
);
CREATE INDEX idea_archivos_idea ON idea_archivos (idea_id, orden);

ALTER TABLE empresas
    -- De un proveedor: qué ofrece, dónde está y su experiencia. Decide qué retos ve.
    ADD COLUMN perfil JSONB,
    -- Cuándo cambió de provincia: probando una tras otra sabría dónde está un cliente.
    ADD COLUMN provincia_at TIMESTAMPTZ;
ALTER TABLE retos
    -- Qué tiene que cumplir un proveedor para que le llegue. Los de antes, nada. El valor por defecto
    -- deja que la versión anterior siga creando retos si hay que volver a ella.
    ADD COLUMN criterios JSONB NOT NULL DEFAULT '{"solucion":"cualquiera","ambito":"internacional","provincias":[],"trabajo":"cualquiera","tipo":"cualquiera","experiencia":"cualquiera","inicio":"cualquiera"}';
-- Los de antes no llevaban requisitos.
UPDATE retos SET ficha = ficha || '{"requisitos":""}' WHERE NOT ficha ? 'requisitos';

ALTER TABLE idea_mensajes ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_archivos ENABLE ROW LEVEL SECURITY;
