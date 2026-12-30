-- La tercera forma de resolver un reto: una persona concreta, con una prueba corta. Casi todo va en los datos que ya
-- había (el perfil y la propuesta). Lo que falte de antes se completa al leer.
ALTER TABLE retos
    -- Fuera de la ficha: la versión anterior la reescribe entera y, si hay que volver a ella, se perdería la prueba.
    ADD COLUMN persona JSONB;
ALTER TABLE candidaturas
    -- NULL: todavía no se le ha repreguntado. Se hace una vez, y las preguntas ya no cambian.
    ADD COLUMN repreguntas JSONB;
