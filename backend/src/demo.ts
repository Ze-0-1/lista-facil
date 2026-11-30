import { hash, argon2id } from 'argon2';
import { config } from './config.js';
import { PrismaService } from './prisma.module.js';

async function seed() {
  const senha = process.env.DEMO_PASSWORD;
  if (!config.local || !senha || senha.length < 12 || senha.length > 128) {
    throw new Error('Use um ambiente local e configure DEMO_PASSWORD entre 12 e 128 caracteres.');
  }

  const prisma = new PrismaService();
  try {
    const senhaHash = await hash(senha, { type: argon2id });
    await prisma.$transaction(async (db) => {
      const usuario = await db.usuario.upsert({
        where: { email: 'membro@example.test' },
        update: { senhaHash },
        create: { email: 'membro@example.test', nome: 'Natalia Vieira', senhaHash },
      });
      await db.usuario.upsert({
        where: { email: 'externo@example.test' },
        update: { senhaHash },
        create: { email: 'externo@example.test', nome: 'Pessoa sem acesso', senhaHash },
      });

      const projeto = await db.projeto.upsert({
        where: { id: '11111111-1111-4111-8111-111111111111' },
        update: {},
        create: { id: '11111111-1111-4111-8111-111111111111', nome: 'Portal do cliente' },
      });
      await db.participacao.upsert({
        where: { usuarioId_projetoId: { usuarioId: usuario.id, projetoId: projeto.id } },
        update: { papel: 'dono' },
        create: { usuarioId: usuario.id, projetoId: projeto.id, papel: 'dono' },
      });
      await db.tarefa.upsert({
        where: { id: '22222222-2222-4222-8222-222222222222' },
        update: {},
        create: {
          id: '22222222-2222-4222-8222-222222222222',
          projetoId: projeto.id,
          responsavelId: usuario.id,
          titulo: 'Preparar os slides',
          prioridade: 'media',
        },
      });
    });
    console.log('Contas e projeto de demonstração disponíveis.');
  } finally {
    await prisma.$disconnect();
  }
}

void seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Falha ao preparar demonstração.');
  process.exitCode = 1;
});
