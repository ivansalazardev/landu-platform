-- Si cada persona ha visto ya la bienvenida y si ha quitado la guía de primeros pasos del inicio.
ALTER TABLE personas
    ADD COLUMN bienvenida_at TIMESTAMPTZ,
    ADD COLUMN guia_quitada_at TIMESTAMPTZ;

-- Quien ya ha entrado alguna vez no es nuevo.
UPDATE personas SET bienvenida_at = now() WHERE entro_at IS NOT NULL;
