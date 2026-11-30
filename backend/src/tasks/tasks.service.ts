import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.module.js';
import { AtualizarTarefaDto, NovaTarefaDto } from './tasks.dto.js';

const taskFields = {
  id: true,
  titulo: true,
  descricao: true,
  situacao: true,
  prioridade: true,
  prazo: true,
  responsavelId: true,
  responsavel: { select: { nome: true } },
} satisfies Prisma.TarefaSelect;

type SelectedTask = Prisma.TarefaGetPayload<{ select: typeof taskFields }>;

function toTask({ prazo, responsavel, ...task }: SelectedTask) {
  return {
    ...task,
    prazo: prazo?.toISOString().slice(0, 10) ?? null,
    responsavel: responsavel?.nome ?? null,
  };
}

function taskData(body: Partial<NovaTarefaDto>) {
  return {
    titulo: body.titulo,
    descricao: body.descricao === undefined ? undefined : (body.descricao ?? ''),
    prioridade: body.prioridade,
    prazo: body.prazo === undefined ? undefined : body.prazo ? new Date(`${body.prazo}T00:00:00Z`) : null,
    responsavelId: body.responsavelId,
  };
}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async projetos(usuarioId: string) {
    const memberships = await this.prisma.participacao.findMany({
      where: { usuarioId },
      orderBy: [{ projeto: { nome: 'asc' } }, { projetoId: 'asc' }],
      select: { papel: true, projeto: { select: { id: true, nome: true } } },
    });
    return memberships.map(({ projeto, papel }) => ({ ...projeto, papel }));
  }

  async criarProjeto(usuarioId: string, nome: string) {
    const project = await this.prisma.projeto.create({
      data: { nome, participacoes: { create: { usuarioId, papel: 'dono' } } },
      select: { id: true, nome: true },
    });
    return { ...project, papel: 'dono' as const };
  }

  async membros(usuarioId: string, projetoId: string) {
    const projeto = await this.prisma.projeto.findFirst({
      where: { id: projetoId, participacoes: { some: { usuarioId } } },
      select: { participacoes: {
        orderBy: [{ usuario: { nome: 'asc' } }, { usuarioId: 'asc' }],
        select: { papel: true, usuario: { select: { id: true, nome: true } } },
      } },
    });
    if (!projeto) throw new NotFoundException('Projeto não encontrado.');
    return projeto.participacoes.map(({ papel, usuario }) => ({ ...usuario, papel }));
  }

  async adicionarMembro(donoId: string, projetoId: string, usuarioId: string) {
    try {
      return await this.prisma.$transaction(async (db) => {
        const actor = await this.participacao(db, donoId, projetoId);
        if (actor.papel !== 'dono') throw new ForbiddenException('Só o dono pode adicionar membros.');
        const usuario = await db.usuario.findUnique({ where: { id: usuarioId }, select: { id: true, nome: true } });
        if (!usuario) throw new NotFoundException('Conta não encontrada.');
        const { papel } = await db.participacao.create({
          data: { projetoId, usuarioId, papel: 'membro' }, select: { papel: true },
        });
        return { ...usuario, papel };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Essa pessoa já participa do projeto.');
      }
      throw error;
    }
  }

  private async participacao(db: Prisma.TransactionClient, usuarioId: string, projetoId: string) {
    const membership = await db.participacao.findUnique({
      where: { usuarioId_projetoId: { usuarioId, projetoId } },
      select: { papel: true },
    });
    if (!membership) throw new NotFoundException('Projeto não encontrado.');
    return membership;
  }

  private async validarResponsavel(db: Prisma.TransactionClient, projetoId: string, usuarioId?: string | null) {
    if (!usuarioId) return;
    const membership = await db.participacao.findUnique({
      where: { usuarioId_projetoId: { usuarioId, projetoId } },
      select: { usuarioId: true },
    });
    if (!membership) throw new BadRequestException({
      statusCode: 400,
      message: 'Selecione um membro do projeto.',
      campos: { responsavelId: ['A pessoa responsável precisa participar do projeto.'] },
    });
  }

  async listar(usuarioId: string, projetoId: string) {
    const projeto = await this.prisma.projeto.findFirst({
      where: { id: projetoId, participacoes: { some: { usuarioId } } },
      select: {
        tarefas: { select: taskFields, orderBy: [{ criadaEm: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!projeto) throw new NotFoundException('Projeto não encontrado.');
    return projeto.tarefas.map(toTask);
  }

  async criar(usuarioId: string, projetoId: string, body: NovaTarefaDto) {
    const task = await this.prisma.$transaction(async (db) => {
      await this.participacao(db, usuarioId, projetoId);
      await this.validarResponsavel(db, projetoId, body.responsavelId);
      return db.tarefa.create({
        data: {
          projetoId,
          ...taskData(body),
          titulo: body.titulo,
        },
        select: taskFields,
      });
    });
    return toTask(task);
  }

  async atualizar(usuarioId: string, id: string, body: AtualizarTarefaDto) {
    if (!Object.keys(body).some((key) => body[key as keyof AtualizarTarefaDto] !== undefined)) {
      throw new BadRequestException('Informe pelo menos um campo para atualizar.');
    }
    try {
      const task = await this.prisma.$transaction(async (db) => {
        const where = { id, projeto: { participacoes: { some: { usuarioId } } } };
        if (body.responsavelId) {
          const current = await db.tarefa.findFirst({ where, select: { projetoId: true } });
          if (!current) throw new NotFoundException('Tarefa não encontrada.');
          await this.validarResponsavel(db, current.projetoId, body.responsavelId);
        }
        return db.tarefa.update({
          where,
          data: { ...taskData(body), situacao: body.situacao },
          select: taskFields,
        });
      });
      return toTask(task);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Tarefa não encontrada.');
      }
      throw error;
    }
  }

  async excluir(usuarioId: string, id: string) {
    const deleted = await this.prisma.tarefa.deleteMany({
      where: { id, projeto: { participacoes: { some: { usuarioId, papel: 'dono' } } } },
    });
    if (deleted.count) return;
    const task = await this.prisma.tarefa.findFirst({
      where: { id, projeto: { participacoes: { some: { usuarioId } } } },
      select: { id: true },
    });
    if (task) throw new ForbiddenException('Só o dono do projeto pode excluir tarefas.');
    throw new NotFoundException('Tarefa não encontrada.');
  }
}
