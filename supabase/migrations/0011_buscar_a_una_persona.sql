-- La tercera forma de resolver un reto: una persona concreta, con una prueba corta. Casi todo va en los datos que ya
-- había (la ficha, el perfil y la propuesta); solo es nuevo lo que pregunta la IA a cada candidato.
ALTER TABLE candidaturas
    -- NULL: todavía no se le ha repreguntado. Se hace una vez, y las preguntas ya no cambian.
    ADD COLUMN repreguntas JSONB;

-- Lo de antes no era para buscar a una persona.
UPDATE retos SET ficha = ficha || '{"persona":null}' WHERE NOT ficha ? 'persona';
UPDATE ideas SET busqueda = busqueda || '{"persona":null}' WHERE busqueda IS NOT NULL AND NOT busqueda ? 'persona';
UPDATE propuestas SET datos = datos || '{"candidato":null}' WHERE NOT datos ? 'candidato';
UPDATE empresas SET perfil = perfil || '{"habilidades":[],"casos":[]}'
    WHERE perfil IS NOT NULL AND NOT perfil ? 'habilidades';
