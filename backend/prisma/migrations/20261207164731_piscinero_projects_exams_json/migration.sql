-- 1. Convertir last_proyect a JSONB { name, mark: null } (sin subconsulta)
ALTER TABLE "Piscine_user"
  ALTER COLUMN "last_proyect" TYPE JSONB
  USING CASE
    WHEN "last_proyect" IS NULL OR btrim("last_proyect"::text) = '' THEN NULL
    ELSE jsonb_build_object('name', "last_proyect"::text, 'mark', NULL)
  END;

-- 2. Convertir proyects_list a JSONB array de { name, mark: null } sin subconsulta en USING
ALTER TABLE "Piscine_user"
  ADD COLUMN "proyects_list_tmp" JSONB;

UPDATE "Piscine_user"
SET "proyects_list_tmp" = COALESCE(
  (
    SELECT jsonb_agg(
      jsonb_build_object('name', elem, 'mark', NULL)
      ORDER BY ord
    )
    FROM unnest("proyects_list") WITH ORDINALITY AS t(elem, ord)
  ),
  '[]'::jsonb
);

ALTER TABLE "Piscine_user"
  DROP COLUMN "proyects_list";

ALTER TABLE "Piscine_user"
  RENAME COLUMN "proyects_list_tmp" TO "proyects_list";

-- 3. Sustituir exam_pts por exams (JSONB)
ALTER TABLE "Piscine_user"
  ADD COLUMN "exams" JSONB;

ALTER TABLE "Piscine_user"
  DROP COLUMN "exam_pts";