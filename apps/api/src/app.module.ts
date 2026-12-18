import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { RateLimitMiddleware } from './common/rate-limit.middleware';
import { CrmController } from './crm/crm.controller';
import { MailModule } from './mail/mail.module';
import { PlatformController } from './platform.controller';
import { PrismaModule } from './prisma/prisma.module';
import { PublicController } from './public/public.controller';
import { RentalsController } from './rentals/rentals.controller';
import { RolesModule } from './roles/roles.module';
import { SalesController } from './sales/sales.controller';
import { SubmissionsController } from './submissions/submissions.controller';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/api/.env'],
    }),
    PrismaModule,
    MailModule,
    AuthModule,
    UsersModule,
    RolesModule,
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
      .forRoutes(
        'auth/login',
        'auth/register',
        'auth/forgot-password',
        'auth/reset-password',
        'auth/change-password',
        'auth/otp/send',
        'auth/otp/verify',
        'users/:id/reset-password',
        'public/enquiries',
        'public/submissions',
        'public/post-property',
      );
  }
}
