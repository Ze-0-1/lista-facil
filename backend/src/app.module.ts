import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth/auth.controller.js';
import { AuthGuard, Publico } from './auth/auth.guard.js';
import { config } from './config.js';
import { PrismaModule, PrismaService } from './prisma.module.js';
import { TasksController } from './tasks/tasks.controller.js';
import { TasksService } from './tasks/tasks.service.js';

@Controller()
@ApiTags('Operação')
class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Publico()
  @Get('health')
  @ApiResponse({ status: 200, description: 'API e PostgreSQL acessíveis' })
  @ApiResponse({ status: 503, description: 'PostgreSQL indisponível' })
  async health() {
    try {
      await this.prisma.usuario.findFirst({ select: { id: true } });
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Banco indisponível.');
    }
  }
}

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: config.jwtSecret,
      signOptions: {
        algorithm: 'HS256',
        expiresIn: config.tokenDuration,
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 8 }]),
  ],
  controllers: [AuthController, HealthController, TasksController],
  providers: [TasksService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
