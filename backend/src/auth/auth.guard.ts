import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { config } from '../config.js';
import { authCookie, matchesCsrf, type Session, type SessionRequest } from './session.js';

const publico = Symbol('publico');
export const Publico = () => SetMetadata(publico, true);
export const UsuarioAtual = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<SessionRequest>().session!.sub,
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(publico, [
      context.getHandler(), context.getClass(),
    ]);
    const token: unknown = request.cookies[authCookie];
    if (typeof token === 'string') {
      const session = await this.jwt.verifyAsync<Session>(token, {
        algorithms: ['HS256'], issuer: config.jwtIssuer, audience: config.jwtAudience,
      }).catch(() => undefined);
      if (typeof session?.sub === 'string' && typeof session.jti === 'string' && Number.isInteger(session.exp)) {
        request.session = session;
      }
    }
    if (!isPublic && !request.session) throw new UnauthorizedException('Entre para continuar.');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !matchesCsrf(request)) {
      throw new ForbiddenException('A verificação de segurança expirou. Tente novamente.');
    }
    return true;
  }
}
