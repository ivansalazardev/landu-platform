-- Desde cuándo cuentan los plazos de la política de privacidad que no se podían saber.
ALTER TABLE retos_entrantes
    -- Cuándo llegó o la última vez que Landu lo revisó o entregó su hoja. Archivarlo no cuenta.
    ADD COLUMN contacto_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE retos_entrantes SET contacto_at = greatest(recibido_at, hoja_entregada_at);
ALTER TABLE retos
    -- Cuándo se eligió una propuesta o se cerró sin elegir. Vacía mientras siga abierto.
    ADD COLUMN cerrado_at TIMESTAMPTZ;
-- De los ya cerrados no se sabe: cuentan desde hoy, que es lo que no borra nada antes de tiempo.
UPDATE retos SET cerrado_at = now() WHERE estado IN ('elegido', 'cerrado');
