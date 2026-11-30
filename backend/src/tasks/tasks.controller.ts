import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiHeader, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UsuarioAtual } from '../auth/auth.guard.js';
import { csrfHeader } from '../auth/session.js';
import { AtualizarTarefaDto, MembroDto, NovaTarefaDto, NovoMembroDto, NovoProjetoDto, ProjetoDto, TarefaDto } from './tasks.dto.js';
import { TasksService } from './tasks.service.js';

@ApiTags('Projetos e tarefas')
@ApiCookieAuth()
@ApiResponse({ status: 401, description: 'Autenticação ausente ou inválida' })
@Controller('api')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('projetos')
  @ApiResponse({ status: 200, type: [ProjetoDto] })
  projetos(@UsuarioAtual() usuarioId: string) {
    return this.tasks.projetos(usuarioId);
  }

  @Post('projetos')
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 201, type: ProjetoDto })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  criarProjeto(@UsuarioAtual() usuarioId: string, @Body() body: NovoProjetoDto) {
    return this.tasks.criarProjeto(usuarioId, body.nome);
  }

  @Get('projetos/:projetoId/membros')
  @ApiResponse({ status: 200, type: [MembroDto] })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Projeto não encontrado' })
  membros(@UsuarioAtual() usuarioId: string, @Param('projetoId', ParseUUIDPipe) projetoId: string) {
    return this.tasks.membros(usuarioId, projetoId);
  }

  @Post('projetos/:projetoId/membros')
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 201, type: MembroDto })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF ou operação restrita ao dono' })
  @ApiResponse({ status: 404, description: 'Projeto ou conta não encontrada' })
  @ApiResponse({ status: 409, description: 'A conta já é membro' })
  adicionarMembro(
    @UsuarioAtual() donoId: string,
    @Param('projetoId', ParseUUIDPipe) projetoId: string,
    @Body() body: NovoMembroDto,
  ) {
    return this.tasks.adicionarMembro(donoId, projetoId, body.usuarioId);
  }

  @Get('projetos/:projetoId/tarefas')
  @ApiParam({ name: 'projetoId', schema: { type: 'string', format: 'uuid' } })
  @ApiResponse({ status: 200, type: [TarefaDto] })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 404, description: 'Projeto não encontrado' })
  listar(@UsuarioAtual() usuarioId: string, @Param('projetoId', ParseUUIDPipe) projetoId: string) {
    return this.tasks.listar(usuarioId, projetoId);
  }

  @Post('projetos/:projetoId/tarefas')
  @ApiParam({ name: 'projetoId', schema: { type: 'string', format: 'uuid' } })
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 201, type: TarefaDto })
  @ApiResponse({ status: 400, description: 'Identificador ou campos inválidos' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  @ApiResponse({ status: 404, description: 'Projeto não encontrado' })
  criar(
    @UsuarioAtual() usuarioId: string,
    @Param('projetoId', ParseUUIDPipe) projetoId: string,
    @Body() body: NovaTarefaDto,
  ) {
    return this.tasks.criar(usuarioId, projetoId, body);
  }

  @Patch('tarefas/:id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 200, type: TarefaDto })
  @ApiResponse({ status: 400, description: 'Identificador, campos ou responsável inválidos' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  @ApiResponse({ status: 404, description: 'Tarefa não encontrada' })
  atualizar(
    @UsuarioAtual() usuarioId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AtualizarTarefaDto,
  ) {
    return this.tasks.atualizar(usuarioId, id, body);
  }

  @Delete('tarefas/:id')
  @HttpCode(204)
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 204, description: 'Tarefa excluída' })
  @ApiResponse({ status: 400, description: 'Identificador inválido' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF ou operação restrita ao dono' })
  @ApiResponse({ status: 404, description: 'Tarefa não encontrada' })
  excluir(@UsuarioAtual() usuarioId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.excluir(usuarioId, id);
  }
}
