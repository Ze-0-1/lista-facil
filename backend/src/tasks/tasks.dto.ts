import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, MaxLength, ValidateIf } from 'class-validator';
import { Papel, Prioridade, Situacao } from '../generated/prisma/enums.js';

export class NovaTarefaDto {
  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Preparar os slides' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: 'Informe um título.' })
  @Length(1, 100, { message: 'Informe um título de 1 a 100 caracteres.' })
  titulo!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString({ message: 'Informe uma descrição em texto.' })
  @MaxLength(500, { message: 'A descrição deve ter até 500 caracteres.' })
  descricao?: string;

  @ApiProperty({ enum: Prioridade })
  @IsEnum(Prioridade, { message: 'Use baixa, media ou alta.' })
  prioridade!: Prioridade;

  @ApiPropertyOptional({ format: 'date', type: String, nullable: true })
  @IsOptional()
  @Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/, { message: 'Use o formato AAAA-MM-DD.' })
  @IsISO8601({ strict: true }, { message: 'Informe uma data válida.' })
  prazo?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4', { message: 'Selecione um responsável válido.' })
  responsavelId?: string | null;
}

export class AtualizarTarefaDto extends PartialType(NovaTarefaDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({ enum: Situacao })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(Situacao, { message: 'Use pendente, em_andamento ou concluida.' })
  situacao?: Situacao;
}

export class NovoProjetoDto {
  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Trabalho da faculdade' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 100, { message: 'Informe um nome de 1 a 100 caracteres.' })
  nome!: string;
}

export class NovoMembroDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsUUID('4', { message: 'Informe o código da conta do membro.' })
  usuarioId!: string;
}

export class ProjetoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  nome!: string;

  @ApiProperty({ enum: Papel })
  papel!: Papel;
}

export class MembroDto extends ProjetoDto {}

export class TarefaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  titulo!: string;

  @ApiProperty()
  descricao!: string;

  @ApiProperty({ enum: Situacao })
  situacao!: Situacao;

  @ApiProperty({ enum: Prioridade })
  prioridade!: Prioridade;

  @ApiProperty({ format: 'date', type: String, nullable: true })
  prazo!: string | null;

  @ApiProperty({ type: String, nullable: true })
  responsavel!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  responsavelId!: string | null;
}
