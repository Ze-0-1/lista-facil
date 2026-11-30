import 'reflect-metadata';
import {
  ArgumentsHost, BadRequestException, Catch, HttpException, InternalServerErrorException,
  Logger, ValidationPipe,
} from '@nestjs/common';
import { BaseExceptionFilter, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { authCookie } from './auth/session.js';
import { config } from './config.js';

@Catch()
class ApiExceptionFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) {
      super.catch(exception, host);
      return;
    }
    Logger.error('Erro interno ao atender uma requisição.', 'API');
    super.catch(new InternalServerErrorException('Não foi possível concluir a solicitação.'), host);
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.enableShutdownHooks();
  app.use(cookieParser());
  if (process.env.PUBLIC_DIR) {
    app.use((_req: Request, res: Response, next: NextFunction) => {
      res.set({
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'",
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
      });
      next();
    });
    app.useStaticAssets(process.env.PUBLIC_DIR);
  }
  app.useGlobalFilters(new ApiExceptionFilter(app.getHttpAdapter()));
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
    exceptionFactory: (errors) => new BadRequestException({
      statusCode: 400,
      message: 'Confira os campos informados.',
      campos: Object.fromEntries(errors.map(({ property, constraints }) => [
        property,
        Object.values(constraints ?? { invalid: 'Campo inválido.' }),
      ])),
    }),
  }));

  if (config.local) {
    const openApi = new DocumentBuilder()
      .setTitle('Lista Fácil')
      .setVersion('0.1')
      .setDescription('API de projetos, tarefas e autenticação.')
      .addCookieAuth(authCookie)
      .build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, openApi), {
      jsonDocumentUrl: 'api/openapi.json',
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
