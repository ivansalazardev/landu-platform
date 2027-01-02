-- La confirmación a quien envía un reto desde la web. El correo y el nombre se leen del reto: aquí no se copian.
ALTER TABLE avisos ADD COLUMN entrante_id UUID UNIQUE REFERENCES retos_entrantes (id) ON DELETE CASCADE;
