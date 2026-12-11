-- Só acrescenta colunas opcionais: nenhum dado existente é alterado ou apagado.
ALTER TABLE "Carousel" ADD COLUMN "geracao" JSONB;
ALTER TABLE "Image" ADD COLUMN "tamanho" INTEGER;
-- Preenche o tamanho das imagens já guardadas, para o limite por espaço.
UPDATE "Image" SET "tamanho" = octet_length("data");
