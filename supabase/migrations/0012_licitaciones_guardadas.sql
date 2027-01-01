-- Las licitaciones que guarda un proveedor, para no perder el plazo. Son de la empresa: las ven todos sus responsables.
CREATE TABLE licitaciones_guardadas (
    empresa_id UUID NOT NULL REFERENCES empresas (id),
    -- La de su ficha, que no cambia. Sin referencia: las elegidas a mano se enseñan antes de la primera carga.
    ruta TEXT NOT NULL,
    guardada_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Último aviso de que se acaba el plazo.
    avisada_at TIMESTAMPTZ,
    PRIMARY KEY (empresa_id, ruta)
);
ALTER TABLE licitaciones_guardadas ENABLE ROW LEVEL SECURITY;
