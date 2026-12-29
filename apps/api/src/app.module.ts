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
import { AiAdminController, AiPublicController } from './ai/ai.controller';
import { AiPlatformService } from './ai/ai.service';
import {
  PropertyMediaAdminController,
  PropertyMediaPublicController,
} from './properties/media.controller';
import {
  PropertiesCrudController,
  StorageSettingsController,
} from './properties/storage-and-listings.controller';
import {
  PropertyRequirementsController,
  PublicRequirementsController,
  RfpAdminController,
  RfpPublicController,
} from './rfp/rfp.controller';
import { RfpService } from './rfp/rfp.service';
import { UaeAgentService } from './uae/uae-agent.service';
import { UaeBuyersService } from './uae/uae-buyers.service';
import { UaeConnectorsService } from './uae/uae-connectors.service';
import { UaeDiscoveryInterpreter } from './uae/uae-discovery';
import { UaeInventoryService } from './uae/uae-inventory.service';
import { UaeInvestorsService } from './uae/uae-investors.service';
import { UaeMessagingService } from './uae/uae-messaging.service';
import { UaeTenantService } from './uae/uae-tenant.service';
import { UaePublicController, UaeWorkspaceController } from './uae/uae.controller';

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
    UaePublicController,
    UaeWorkspaceController,
    RfpPublicController,
    PublicRequirementsController,
    RfpAdminController,
    PropertyRequirementsController,
    AiPublicController,
    AiAdminController,
    PropertyMediaPublicController,
    PropertyMediaAdminController,
    StorageSettingsController,
    PropertiesCrudController,
  ],
  providers: [
    UaeTenantService,
    UaeDiscoveryInterpreter,
    UaeInventoryService,
    UaeBuyersService,
    UaeInvestorsService,
    UaeMessagingService,
    UaeAgentService,
    UaeConnectorsService,
    RfpService,
    AiPlatformService,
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
        'public/uae/discovery',
        'public/uae/enquiries',
        'public/uae/whatsapp/webhook',
        'public/ai/discover',
        'public/rfps/:slug/proposals',
      );
  }
}
