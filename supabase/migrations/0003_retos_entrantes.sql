-- Retos que llegan desde la web pública (apps/site).
-- Contiene datos personales de contacto: sin políticas RLS, solo accede el propietario de la tabla.
CREATE TABLE retos_entrantes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    envio_id UUID NOT NULL UNIQUE,
    recibido_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    problema TEXT NOT NULL CHECK (problema IN ('tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro')),
    datos JSONB NOT NULL,
    aviso_enviado_at TIMESTAMPTZ
);
CREATE INDEX retos_entrantes_sin_aviso ON retos_entrantes (recibido_at) WHERE aviso_enviado_at IS NULL;
ALTER TABLE retos_entrantes ENABLE ROW LEVEL SECURITY;
