-- Registro sin intervención de Landu. Contiene datos personales: sin políticas RLS, solo accede el servicio.
-- Hasta que alguien abre el enlace que le llega a su correo no hay empresa ni persona: cualquiera puede escribir un
-- correo que no es suyo. Cada petición es una fila: la de un tercero no cambia lo que ha escrito su dueño.
CREATE TABLE registros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parte TEXT NOT NULL CHECK (parte IN ('cliente', 'proveedor')),
    empresa TEXT NOT NULL,
    persona TEXT NOT NULL,
    correo TEXT NOT NULL CHECK (correo = lower(correo)),
    creado_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Se ponen al enviar el correo.
    enlace_hash BYTEA UNIQUE,
    caduca_at TIMESTAMPTZ,
    confirmado_at TIMESTAMPTZ
);
CREATE INDEX registros_correo ON registros (correo);
CREATE INDEX registros_creado ON registros (creado_at);
ALTER TABLE registros ENABLE ROW LEVEL SECURITY;

ALTER TABLE avisos ADD COLUMN registro_id UUID UNIQUE REFERENCES registros (id) ON DELETE CASCADE;
-- Se ha registrado sola y nadie de Landu la ha mirado: si es proveedor, no ve retos; si es cliente, no invita a nadie.
ALTER TABLE empresas ADD COLUMN por_revisar BOOLEAN NOT NULL DEFAULT FALSE;
