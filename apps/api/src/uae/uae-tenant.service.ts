import { ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UaeTenantService {
  constructor(private readonly prisma: PrismaService) {}

  async publicTenantId() {
    const slug = process.env.UAE_TENANT_SLUG;
    if (!slug) throw new ServiceUnavailableException('Dubai catalogue is unavailable');
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, currency: true, modulesJson: true },
    });
    const modules = tenant?.modulesJson as Record<string, boolean> | undefined;
    if (!tenant || tenant.currency !== 'AED' || modules?.['module.uae'] !== true) {
      throw new ServiceUnavailableException('Dubai catalogue is unavailable');
    }
    return tenant.id;
  }

  async staffTenantId(actor: AuthenticatedActor) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: actor.tenantId },
      select: { id: true, modulesJson: true },
    });
    const modules = tenant?.modulesJson as Record<string, boolean> | undefined;
    if (!tenant || modules?.['module.uae'] === false) {
      throw new ForbiddenException('Market intelligence module is not enabled for this tenant');
    }
    return tenant.id;
  }
}

export async function uaeTransaction<T>(
  prisma: PrismaService,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15000,
      });
    } catch (error) {
      if (
        attempt >= 4 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        !['P2034', 'P2002'].includes(error.code)
      ) {
        throw error;
      }
    }
  }
}
