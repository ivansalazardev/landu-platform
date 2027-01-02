-- Contenido de archivos que hay que borrar del almacén: lo que un cliente ha quitado, y lo que se está subiendo hasta que
-- queda apuntado en `idea_archivos`. Si el borrado falla o el servicio se corta, se vuelve a intentar.
CREATE TABLE archivos_por_borrar (
    id UUID PRIMARY KEY,
    at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE archivos_por_borrar ENABLE ROW LEVEL SECURITY;
