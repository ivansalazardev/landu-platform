-- Ideas de los empleados, papeles dentro de cada empresa y conexión con Claude y ChatGPT.
-- Contiene datos personales: sin políticas RLS, solo accede el propietario de las tablas (el servicio).
ALTER TABLE empresas
    -- Quien pida entrar con un correo de este dominio pasa a ser del equipo. Vacío: solo entra quien esté dado de alta.
    ADD COLUMN dominio TEXT UNIQUE CHECK (dominio = lower(dominio));
ALTER TABLE personas
    -- `equipo`: solo propone ideas y ve las suyas.
    ADD COLUMN papel TEXT NOT NULL DEFAULT 'responsable' CHECK (papel IN ('responsable', 'equipo')),
    -- No se borra: sus ideas y decisiones siguen registradas.
    ADD COLUMN baja_at TIMESTAMPTZ,
    -- Quién le abrió la puerta. Landu sabe a quién da acceso; una invitación o un dominio no demuestran nada hasta que
    -- la persona abre el enlace que le llega a su correo.
    ADD COLUMN origen TEXT NOT NULL DEFAULT 'landu' CHECK (origen IN ('landu', 'empresa', 'dominio')),
    ADD COLUMN entro_at TIMESTAMPTZ;
ALTER TABLE personas
    ADD COLUMN firme BOOLEAN NOT NULL
        GENERATED ALWAYS AS (baja_at IS NULL AND (origen = 'landu' OR entro_at IS NOT NULL)) STORED;
-- Un correo es de una sola empresa, pero invitarlo no lo reserva: otra también puede hacerlo hasta que decida entrar.
DROP INDEX personas_correo;
CREATE UNIQUE INDEX personas_correo ON personas (lower(correo)) WHERE firme;
CREATE UNIQUE INDEX personas_empresa_correo ON personas (empresa_id, lower(correo));
-- Vacía si Landu dio el acceso sin correo.
ALTER TABLE accesos ADD COLUMN persona_id UUID REFERENCES personas (id);
ALTER TABLE sesiones ADD COLUMN persona_id UUID REFERENCES personas (id);
-- Lo abierto antes no dice de quién es, así que no se podría cerrar al quitar a alguien: se vuelve a pedir el enlace.
DELETE FROM sesiones;
DELETE FROM accesos WHERE usado_at IS NULL;
-- Los empleados tienen sus propias preguntas al asistente: no dejan sin ellas a los responsables.
ALTER TABLE asistente_usos ADD COLUMN preguntas_equipo INTEGER NOT NULL DEFAULT 0;

CREATE TABLE ideas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INTEGER NOT NULL DEFAULT 0,
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    -- Repetir un envío no la duplica. Es de cada empresa: el identificador de otra no sirve para averiguar nada.
    envio_id UUID NOT NULL,
    autor_id UUID REFERENCES personas (id),
    autor TEXT NOT NULL,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    alcance TEXT NOT NULL,
    origen TEXT NOT NULL CHECK (origen IN ('zona', 'asistente', 'conexion')),
    estado TEXT NOT NULL DEFAULT 'recibida'
        CHECK (estado IN ('recibida', 'enviada', 'interna', 'resuelta', 'descartada', 'retirada')),
    -- Quién decidió qué, cuándo y por qué.
    pasos JSONB NOT NULL DEFAULT '[]',
    creada_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Lo que recibió Landu al aprobarla.
    entrante_id UUID UNIQUE REFERENCES retos_entrantes (id),
    UNIQUE (empresa_id, envio_id)
);
CREATE INDEX ideas_empresa ON ideas (empresa_id, creada_at);
CREATE INDEX ideas_autor ON ideas (autor_id, creada_at);

-- La cuenta de una persona en Claude o ChatGPT. De los secretos solo se guarda la huella.
CREATE TABLE conexiones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    persona_id UUID NOT NULL REFERENCES personas (id),
    cliente_id TEXT NOT NULL,
    nombre TEXT NOT NULL,
    creada_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    usada_at TIMESTAMPTZ,
    quitada_at TIMESTAMPTZ
);
CREATE INDEX conexiones_persona ON conexiones (persona_id) WHERE quitada_at IS NULL;
-- Lo que ha pedido Claude o ChatGPT mientras la persona decide.
CREATE TABLE conexion_solicitudes (
    huella BYTEA PRIMARY KEY,
    datos JSONB NOT NULL,
    caduca_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE conexion_codigos (
    huella BYTEA PRIMARY KEY,
    conexion_id UUID NOT NULL REFERENCES conexiones (id),
    datos JSONB NOT NULL,
    caduca_at TIMESTAMPTZ NOT NULL,
    usado_at TIMESTAMPTZ
);
CREATE TABLE conexion_llaves (
    huella BYTEA PRIMARY KEY,
    conexion_id UUID NOT NULL REFERENCES conexiones (id),
    -- `renovar` solo sirve para pedir otra pareja, y una vez.
    tipo TEXT NOT NULL CHECK (tipo IN ('acceso', 'renovar')),
    caduca_at TIMESTAMPTZ NOT NULL,
    usada_at TIMESTAMPTZ
);
CREATE INDEX conexion_llaves_conexion ON conexion_llaves (conexion_id);

ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE conexiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE conexion_solicitudes ENABLE ROW LEVEL SECURITY;
ALTER TABLE conexion_codigos ENABLE ROW LEVEL SECURITY;
ALTER TABLE conexion_llaves ENABLE ROW LEVEL SECURITY;
