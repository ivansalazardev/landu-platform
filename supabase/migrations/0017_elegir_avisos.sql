-- Qué correos no quiere recibir cada persona. Lo que tiene plazo o necesita una decisión no lleva tipo y sale siempre.
ALTER TABLE personas ADD COLUMN sin_avisos TEXT[] NOT NULL DEFAULT '{}'
    CHECK (sin_avisos <@ ARRAY['retos', 'mensajes', 'ideas', 'licitaciones']);
-- `avisar_retos` deja de usarse y se retirará más adelante.
UPDATE personas SET sin_avisos = '{retos}' WHERE NOT avisar_retos;
-- Con tipo, el correo dice dónde dejar de recibirlo.
ALTER TABLE avisos ADD COLUMN tipo TEXT;
