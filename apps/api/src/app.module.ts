import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { RateLimitMiddleware } from './common/rate-limit.middleware';
import { CrmController } from './crm/crm.controller';
import { PlatformController } from './platform.controller';
import { PrismaModule } from './prisma/prisma.module';
import { PublicController } from './public/public.controller';
import { RentalsController } from './rentals/rentals.controller';
import { SalesController } from './sales/sales.controller';
import { SubmissionsController } from './submissions/submissions.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/api/.env'],
    }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    PlatformController,
    PublicController,
    SubmissionsController,
    CrmController,
    SalesController,
    RentalsController,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(RateLimitMiddleware)
      .forRoutes('auth/login', 'auth/otp/send', 'auth/forgot-password', 'public/enquiries', 'public/submissions');
  }
}
