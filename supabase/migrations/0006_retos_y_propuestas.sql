-- Retos anónimos, propuestas, personas con correo, avisos, altas de proveedores y cancelación de proyectos.
-- Contiene datos personales: sin políticas RLS, solo accede el propietario de las tablas (el servicio).
ALTER TABLE proyectos ADD COLUMN cancelacion JSONB;

-- Quien entra con su correo. El mismo correo solo puede estar en una empresa: es lo que dice quién es.
CREATE TABLE personas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL,
    -- Avisar de cada reto nuevo abierto a todos. Lo que le toca a la empresa se avisa siempre.
    avisar_retos BOOLEAN NOT NULL DEFAULT TRUE,
    creada_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX personas_correo ON personas (lower(correo));
CREATE INDEX personas_empresa ON personas (empresa_id);

-- Correos por enviar. El enlace para entrar no se guarda: se crea al enviarlo.
CREATE TABLE avisos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Vacía si es para Landu.
    persona_id UUID REFERENCES personas (id),
    da_acceso BOOLEAN NOT NULL,
    asunto TEXT NOT NULL,
    texto TEXT NOT NULL,
    ruta TEXT NOT NULL,
    creado_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    probar_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    intentos INTEGER NOT NULL DEFAULT 0,
    enviado_at TIMESTAMPTZ
);
CREATE INDEX avisos_pendientes ON avisos (probar_at) WHERE enviado_at IS NULL;

-- Proveedores que piden entrar desde la web.
CREATE TABLE solicitudes_alta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    envio_id UUID NOT NULL UNIQUE,
    recibida_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    datos JSONB NOT NULL,
    resuelta_at TIMESTAMPTZ,
    -- Vacía si se resolvió con un no.
    empresa_id UUID REFERENCES empresas (id)
);

CREATE TABLE retos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INTEGER NOT NULL DEFAULT 0,
    -- El reto de la web del que sale, si lo hay.
    entrante_id UUID UNIQUE REFERENCES retos_entrantes (id),
    cliente_id UUID NOT NULL REFERENCES empresas (id),
    -- Lo que se cuenta a los proveedores: no puede delatar de quién es.
    ficha JSONB NOT NULL,
    para_todos BOOLEAN NOT NULL,
    proponer_antes DATE NOT NULL,
    estado TEXT NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'abierto', 'elegido', 'cerrado')),
    elegida_id UUID,
    proyecto_id UUID UNIQUE REFERENCES proyectos (id),
    motivo_cierre TEXT,
    creado_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX retos_cliente ON retos (cliente_id);
CREATE INDEX retos_abiertos ON retos (creado_at) WHERE estado = 'abierto' AND para_todos;

CREATE TABLE candidaturas (
    id UUID PRIMARY KEY,
    reto_id UUID NOT NULL REFERENCES retos (id),
    proveedor_id UUID NOT NULL REFERENCES empresas (id),
    invitada BOOLEAN NOT NULL,
    desde TIMESTAMPTZ NOT NULL,
    rechazo JSONB,
    -- Versiones retiradas al irse: si vuelve, no se pueden elegir.
    retiradas INTEGER NOT NULL DEFAULT 0,
    orden BIGINT GENERATED ALWAYS AS IDENTITY,
    UNIQUE (reto_id, proveedor_id)
);
CREATE INDEX candidaturas_proveedor ON candidaturas (proveedor_id);
ALTER TABLE retos ADD FOREIGN KEY (elegida_id) REFERENCES candidaturas (id);

-- Una fila por versión: lo que se ofreció no se reescribe.
CREATE TABLE propuestas (
    candidatura_id UUID NOT NULL REFERENCES candidaturas (id),
    vuelta INTEGER NOT NULL,
    persona TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL,
    datos JSONB NOT NULL,
    evaluacion JSONB,
    PRIMARY KEY (candidatura_id, vuelta)
);

CREATE TABLE reto_mensajes (
    orden BIGINT GENERATED ALWAYS AS IDENTITY,
    id UUID PRIMARY KEY,
    reto_id UUID NOT NULL REFERENCES retos (id),
    candidatura_id UUID REFERENCES candidaturas (id),
    de TEXT NOT NULL CHECK (de IN ('cliente', 'proveedor', 'landu')),
    persona TEXT NOT NULL,
    texto TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL,
    paso TEXT NOT NULL CHECK (paso IN ('pendiente', 'pasado', 'retenido'))
);
CREATE INDEX reto_mensajes_reto ON reto_mensajes (reto_id, orden);

ALTER TABLE personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE avisos ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitudes_alta ENABLE ROW LEVEL SECURITY;
ALTER TABLE retos ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidaturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE propuestas ENABLE ROW LEVEL SECURITY;
ALTER TABLE reto_mensajes ENABLE ROW LEVEL SECURITY;
