-- Revisión interna de cada reto y hoja que se entrega al cliente.
ALTER TABLE retos_entrantes
    ADD COLUMN revision JSONB,
    ADD COLUMN archivado_at TIMESTAMPTZ,
    -- Copia de la revisión en el momento de entregarla: los cambios posteriores no se ven hasta volver a entregar.
    ADD COLUMN hoja JSONB,
    ADD COLUMN hoja_token TEXT UNIQUE,
    ADD COLUMN hoja_entregada_at TIMESTAMPTZ;
