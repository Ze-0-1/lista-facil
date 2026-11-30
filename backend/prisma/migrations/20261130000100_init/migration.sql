-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('dono', 'membro');

-- CreateEnum
CREATE TYPE "Situacao" AS ENUM ('pendente', 'em_andamento', 'concluida');

-- CreateEnum
CREATE TYPE "Prioridade" AS ENUM ('baixa', 'media', 'alta');

-- CreateTable
CREATE TABLE "tbl_001_usuários" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "senha_hash" TEXT NOT NULL,

    CONSTRAINT "tbl_001_usuários_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_002_projetos" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(100) NOT NULL,

    CONSTRAINT "tbl_002_projetos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_003_participacoes" (
    "usuario_id" UUID NOT NULL,
    "projeto_id" UUID NOT NULL,
    "papel" "Papel" NOT NULL DEFAULT 'membro',

    CONSTRAINT "tbl_003_participacoes_pkey" PRIMARY KEY ("usuario_id","projeto_id")
);

-- CreateTable
CREATE TABLE "tbl_004_tarefas" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(100) NOT NULL,
    "descricao" VARCHAR(500) NOT NULL DEFAULT '',
    "situacao" "Situacao" NOT NULL DEFAULT 'pendente',
    "prioridade" "Prioridade" NOT NULL DEFAULT 'media',
    "prazo" DATE,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "projeto_id" UUID NOT NULL,
    "responsavel_id" UUID,

    CONSTRAINT "tbl_004_tarefas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_001_usuários_email_key" ON "tbl_001_usuários"("email");

-- CreateIndex
CREATE INDEX "tbl_003_participacoes_projeto_id_idx" ON "tbl_003_participacoes"("projeto_id");

-- CreateIndex
CREATE INDEX "tbl_004_tarefas_projeto_id_criada_em_id_idx" ON "tbl_004_tarefas"("projeto_id", "criada_em", "id");

-- AddForeignKey
ALTER TABLE "tbl_003_participacoes" ADD CONSTRAINT "tbl_003_participacoes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "tbl_001_usuários"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_003_participacoes" ADD CONSTRAINT "tbl_003_participacoes_projeto_id_fkey" FOREIGN KEY ("projeto_id") REFERENCES "tbl_002_projetos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_004_tarefas" ADD CONSTRAINT "tbl_004_tarefas_projeto_id_fkey" FOREIGN KEY ("projeto_id") REFERENCES "tbl_002_projetos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_004_tarefas" ADD CONSTRAINT "tbl_004_tarefas_responsavel_id_fkey" FOREIGN KEY ("responsavel_id") REFERENCES "tbl_001_usuários"("id") ON DELETE SET NULL ON UPDATE CASCADE;
