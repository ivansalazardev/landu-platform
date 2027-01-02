-- Quién pide un plan de proyecto desde la web. Lo borra la tarea de plazos: a los 30 días o, con permiso para
-- novedades, a los 12 meses de darlo.
CREATE TABLE planes_pedidos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    envio_id UUID NOT NULL UNIQUE,
    correo TEXT NOT NULL,
    plan TEXT NOT NULL,
    pedido_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- El enlace del correo, sin poder recuperarlo. Con él se abre el plan y se da o se retira el permiso.
    enlace_hash BYTEA UNIQUE,
    -- Cuándo dio permiso y qué texto aceptó. Al darse de baja se vacían los dos.
    novedades_at TIMESTAMPTZ,
    novedades_texto TEXT,
    CHECK ((novedades_at IS NULL) = (novedades_texto IS NULL))
);
ALTER TABLE planes_pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE avisos ADD COLUMN plan_id UUID UNIQUE REFERENCES planes_pedidos (id) ON DELETE CASCADE;
