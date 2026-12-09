DO $$
DECLARE
    sala_reclamos_id integer;
    motivo_id integer;
BEGIN
    SELECT id_sala
    INTO sala_reclamos_id
    FROM sgvti.salas
    WHERE lower(trim(snombre)) LIKE '%reclamo%'
    ORDER BY benabled DESC, id_sala
    LIMIT 1;

    IF sala_reclamos_id IS NULL THEN
        RAISE EXCEPTION 'No se encontró una sala cuyo nombre contenga "Reclamo".';
    END IF;

    SELECT id_tipo_atencion
    INTO motivo_id
    FROM sgvti.tipos_atencion
    WHERE lower(trim(snombre)) = 'calidad de testigos'
      AND (sala_id IS NULL OR sala_id = sala_reclamos_id)
    ORDER BY (sala_id = sala_reclamos_id) DESC, id_tipo_atencion
    LIMIT 1;

    IF motivo_id IS NULL THEN
        INSERT INTO sgvti.tipos_atencion
            (snombre, sdescripcion, benabled, nusuario_creacion, dfecha_creacion, sala_id)
        VALUES
            ('Calidad de Testigos', 'Atención prioritaria para Calidad de Testigos',
             TRUE, 1, CURRENT_TIMESTAMP, sala_reclamos_id)
        RETURNING id_tipo_atencion INTO motivo_id;
    ELSE
        UPDATE sgvti.tipos_atencion
        SET sala_id = sala_reclamos_id,
            benabled = TRUE,
            nusuario_actualizacion = 1,
            dfecha_actualizacion = CURRENT_TIMESTAMP
        WHERE id_tipo_atencion = motivo_id;
    END IF;
END $$;

-- Estado de catálogo usado cuando un turno se transfiere a otra sala.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM sgvti.estados_turno
        WHERE lower(trim(snombre)) = 'transferido'
    ) THEN
        INSERT INTO sgvti.estados_turno
            (snombre, sdescripcion, benabled, nusuario_creacion, dfecha_creacion)
        VALUES
            ('Transferido', 'Turno transferido a otra sala',
             TRUE, 1, CURRENT_TIMESTAMP);
    END IF;
END $$;
