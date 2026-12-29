import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function provisionDubaiTenant() {
  const slug = process.env.UAE_TENANT_SLUG?.trim();
  const email = process.env.UAE_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.UAE_ADMIN_PASSWORD;
  const phone = process.env.UAE_ADMIN_PHONE?.trim();
  if (
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    !phone ||
    !/^\+[1-9]\d{7,14}$/.test(phone)
  ) {
    throw new Error(
      'Set UAE_TENANT_SLUG, UAE_ADMIN_EMAIL, UAE_ADMIN_PHONE (international) and UAE_ADMIN_PASSWORD (12–72 bytes)',
    );
  }
  const passwordHash = await hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name: 'The Castle & Nest Properties LLC',
        currency: 'AED',
        businessModel: 'brokerage',
        modulesJson: { 'module.uae': true },
        configJson: { timezone: 'Asia/Dubai' },
      },
    });
    const modules = tenant.modulesJson as Record<string, boolean> | null;
    if (tenant.currency !== 'AED' || modules?.['module.uae'] !== true) {
      throw new Error(
        'Choose a new tenant slug or an existing AED tenant with the Dubai module enabled',
      );
    }
    await tx.user.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email } },
      update: {},
      create: {
        tenantId: tenant.id,
        email,
        phone,
        passwordHash,
        name: 'Dubai Workspace Administrator',
        roleLabel: 'Administrator',
        persona: 'admin',
        dataScope: 'tenant',
        permissions: ['*:*'],
      },
    });
  });
  console.log('Dubai workspace provisioned for ' + slug);
}

void provisionDubaiTenant()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Dubai workspace setup failed');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
