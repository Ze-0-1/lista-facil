import { randomBytes, randomUUID } from 'node:crypto';
import {
  Body, ConflictException, Controller, Get, HttpCode, OnModuleInit, Post, Req, Res, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ApiCookieAuth, ApiHeader, ApiProperty, ApiResponse, ApiTags, OmitType,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { argon2id, hash, verify } from 'argon2';
import type { Response } from 'express';
import { config } from '../config.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.module.js';
import { Publico, UsuarioAtual } from './auth.guard.js';
import { authCookie, cookieOptions, csrfCookie, csrfHeader, issueCsrf, type SessionRequest } from './session.js';

export class LoginDto {
  @ApiProperty({ example: 'membro@example.test' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ format: 'password', writeOnly: true, minLength: 1, maxLength: 128 })
  @IsString()
  @Length(1, 128)
  senha!: string;
}

class CadastroDto extends OmitType(LoginDto, ['senha'] as const) {
  @ApiProperty({ minLength: 1, maxLength: 100 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(1, 100, { message: 'Informe um nome de 1 a 100 caracteres.' })
  nome!: string;

  @ApiProperty({ format: 'password', writeOnly: true, minLength: 12, maxLength: 128 })
  @IsString()
  @Length(12, 128, { message: 'Use uma senha de 12 a 128 caracteres.' })
  senha!: string;
}

class UsuarioDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Pessoa de demonstração' })
  nome!: string;

  @ApiProperty({ format: 'date-time' })
  expiraEm!: string;
}

class CsrfDto {
  @ApiProperty()
  csrfToken!: string;
}

@ApiTags('Autenticação')
@Controller('api')
export class AuthController implements OnModuleInit {
  private dummyHash!: string;

  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async onModuleInit() {
    this.dummyHash = await hash(randomBytes(32), { type: argon2id });
  }

  @Publico()
  @Get('csrf')
  @ApiResponse({ status: 200, type: CsrfDto })
  csrf(@Req() req: SessionRequest, @Res({ passthrough: true }) response: Response): CsrfDto {
    const csrfToken = issueCsrf(req);
    response.cookie(csrfCookie, csrfToken, cookieOptions);
    return { csrfToken };
  }

  @Publico()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @Post('auth/login')
  @HttpCode(200)
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 200, type: UsuarioDto, headers: { 'Set-Cookie': { description: 'Cookie JWT HttpOnly' } } })
  @ApiResponse({ status: 400, description: 'Campos de login inválidos' })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  @ApiResponse({ status: 429, description: 'Limite de tentativas excedido' })
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) response: Response): Promise<UsuarioDto> {
    const user = await this.prisma.usuario.findUnique({
      where: { email: body.email },
      select: { id: true, nome: true, senhaHash: true },
    });
    const valid = await verify(user?.senhaHash ?? this.dummyHash, body.senha).catch(() => false);
    if (!user || !valid) throw new UnauthorizedException('E-mail ou senha inválidos.');

    return this.iniciarSessao(user, response);
  }

  @Publico()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('auth/cadastro')
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 201, type: UsuarioDto })
  @ApiResponse({ status: 400, description: 'Campos inválidos' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  @ApiResponse({ status: 409, description: 'E-mail indisponível' })
  @ApiResponse({ status: 429, description: 'Limite de tentativas excedido' })
  async cadastro(@Body() body: CadastroDto, @Res({ passthrough: true }) response: Response): Promise<UsuarioDto> {
    const senhaHash = await hash(body.senha, { type: argon2id });
    try {
      const user = await this.prisma.usuario.create({
        data: { email: body.email, nome: body.nome, senhaHash },
        select: { id: true, nome: true },
      });
      return this.iniciarSessao(user, response);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('E-mail indisponível para cadastro.');
      }
      throw error;
    }
  }

  private async iniciarSessao(user: Pick<UsuarioDto, 'id' | 'nome'>, response: Response): Promise<UsuarioDto> {
    const token = await this.jwt.signAsync({}, { subject: user.id, jwtid: randomUUID() });
    const { exp } = this.jwt.decode<{ exp: number }>(token);
    response.cookie(authCookie, token, { ...cookieOptions, maxAge: config.tokenDuration * 1000 });
    response.clearCookie(csrfCookie, cookieOptions);
    return { id: user.id, nome: user.nome, expiraEm: new Date(exp * 1000).toISOString() };
  }

  @Get('auth/me')
  @ApiCookieAuth()
  @ApiResponse({ status: 200, type: UsuarioDto })
  @ApiResponse({ status: 401, description: 'Autenticação ausente ou inválida' })
  async me(@UsuarioAtual() id: string, @Req() request: SessionRequest): Promise<UsuarioDto> {
    const user = await this.prisma.usuario.findUnique({
      where: { id }, select: { id: true, nome: true },
    });
    if (!user) throw new UnauthorizedException('Entre para continuar.');
    return { ...user, expiraEm: new Date(request.session!.exp * 1000).toISOString() };
  }

  @Publico()
  @Post('auth/logout')
  @HttpCode(204)
  @ApiHeader({ name: csrfHeader, required: true })
  @ApiResponse({ status: 204, description: 'Cookies removidos' })
  @ApiResponse({ status: 403, description: 'Falha de CSRF' })
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(authCookie, cookieOptions);
    response.clearCookie(csrfCookie, cookieOptions);
  }
}
