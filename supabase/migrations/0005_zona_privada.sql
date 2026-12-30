-- Zona privada de clientes y proveedores: proyectos, entregas, incidencias, mensajes y valoraciones.
-- Contiene datos personales: sin políticas RLS, solo accede el propietario de las tablas (el servicio).
-- Las decisiones de un proyecto no se borran: quedan con su fecha y con quién las tomó.
CREATE TABLE empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parte TEXT NOT NULL CHECK (parte IN ('cliente', 'proveedor')),
    nombre TEXT NOT NULL,
    creada_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enlaces de un solo uso para entrar. Solo se guarda su huella.
CREATE TABLE accesos (
    enlace_hash BYTEA PRIMARY KEY,
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    persona TEXT NOT NULL,
    caduca_at TIMESTAMPTZ NOT NULL,
    usado_at TIMESTAMPTZ
);
CREATE INDEX accesos_empresa ON accesos (empresa_id);
CREATE TABLE sesiones (
    sesion_hash BYTEA PRIMARY KEY,
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    persona TEXT NOT NULL,
    caduca_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE proyectos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INTEGER NOT NULL DEFAULT 0,
    titulo TEXT NOT NULL,
    resumen TEXT NOT NULL,
    condiciones TEXT NOT NULL,
    cliente_id UUID NOT NULL REFERENCES empresas (id),
    proveedor_id UUID NOT NULL REFERENCES empresas (id),
    creado_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    firma_cliente JSONB,
    firma_proveedor JSONB
);
CREATE INDEX proyectos_cliente ON proyectos (cliente_id);
CREATE INDEX proyectos_proveedor ON proyectos (proveedor_id);

CREATE TABLE entregas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proyecto_id UUID NOT NULL REFERENCES proyectos (id),
    orden INTEGER NOT NULL,
    titulo TEXT NOT NULL,
    importe_cent BIGINT NOT NULL CHECK (importe_cent >= 0),
    vence DATE NOT NULL,
    criterios JSONB NOT NULL,
    estado TEXT NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'en_curso', 'enviada', 'cambios', 'aprobada')),
    UNIQUE (proyecto_id, orden)
);
CREATE TABLE envios (
    entrega_id UUID NOT NULL REFERENCES entregas (id),
    vuelta INTEGER NOT NULL,
    evidencias JSONB NOT NULL,
    enviado_at TIMESTAMPTZ NOT NULL,
    revisar_antes TIMESTAMPTZ NOT NULL,
    revisado_at TIMESTAMPTZ,
    revisado_por TEXT,
    motivo TEXT,
    PRIMARY KEY (entrega_id, vuelta)
);

CREATE TABLE incidencias (
    id UUID PRIMARY KEY,
    proyecto_id UUID NOT NULL REFERENCES proyectos (id),
    entrega_id UUID REFERENCES entregas (id),
    de TEXT NOT NULL CHECK (de IN ('cliente', 'proveedor')),
    tipo TEXT NOT NULL CHECK (tipo IN ('fallo', 'incompleto', 'retraso', 'sin_respuesta', 'pago', 'otro')),
    urgente BOOLEAN NOT NULL,
    estado TEXT NOT NULL
        CHECK (estado IN ('abierta', 'respondida', 'mediacion', 'propuesta', 'resuelta', 'sin_acuerdo')),
    abierta_at TIMESTAMPTZ NOT NULL,
    responder_antes TIMESTAMPTZ NOT NULL,
    respondida_at TIMESTAMPTZ,
    mediada_at TIMESTAMPTZ,
    cerrada_at TIMESTAMPTZ,
    medida TEXT,
    acepta_cliente BOOLEAN NOT NULL,
    acepta_proveedor BOOLEAN NOT NULL,
    responsable TEXT CHECK (responsable IN ('cliente', 'proveedor'))
);
CREATE INDEX incidencias_proyecto ON incidencias (proyecto_id);

CREATE TABLE mensajes (
    orden BIGINT GENERATED ALWAYS AS IDENTITY,
    id UUID PRIMARY KEY,
    proyecto_id UUID NOT NULL REFERENCES proyectos (id),
    incidencia_id UUID REFERENCES incidencias (id),
    de TEXT NOT NULL CHECK (de IN ('cliente', 'proveedor', 'landu')),
    persona TEXT NOT NULL,
    texto TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL
);
CREATE INDEX mensajes_proyecto ON mensajes (proyecto_id, orden);

CREATE TABLE valoraciones (
    proyecto_id UUID NOT NULL REFERENCES proyectos (id),
    de TEXT NOT NULL CHECK (de IN ('cliente', 'proveedor')),
    puntos JSONB NOT NULL,
    repetiria BOOLEAN NOT NULL,
    comentario TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (proyecto_id, de)
);

-- «De confianza»: lo marca una empresa sobre otra con la que ya ha trabajado.
CREATE TABLE confianzas (
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    otra_id UUID NOT NULL REFERENCES empresas (id),
    desde TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (empresa_id, otra_id)
);

ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE accesos ENABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE proyectos ENABLE ROW LEVEL SECURITY;
ALTER TABLE entregas ENABLE ROW LEVEL SECURITY;
ALTER TABLE envios ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE mensajes ENABLE ROW LEVEL SECURITY;
ALTER TABLE valoraciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE confianzas ENABLE ROW LEVEL SECURITY;
