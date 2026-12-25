import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { EmailService } from '../mail/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { buyerScope } from './uae-buyers.service';
import { UaeTenantService, uaeTransaction } from './uae-tenant.service';

function whatsappConfiguration(locale: string) {
  const number = process.env.UAE_WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.UAE_WHATSAPP_TOKEN;
  const version = process.env.UAE_WHATSAPP_GRAPH_VERSION;
  const template =
    locale === 'ar' ? process.env.UAE_WHATSAPP_TEMPLATE_AR : process.env.UAE_WHATSAPP_TEMPLATE_EN;
  const language = locale === 'ar' ? 'ar' : (process.env.UAE_WHATSAPP_LANGUAGE_EN ?? 'en');
  if (
    !number ||
    !/^\d+$/u.test(number) ||
    !token ||
    !version ||
    !/^v\d+\.\d+$/u.test(version) ||
    !template
  ) {
    throw new ConflictException(
      'WhatsApp viewing confirmations need an approved template and business account',
    );
  }
  return { number, token, version, template, language };
}

@Injectable()
export class UaeMessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenant: UaeTenantService,
    private readonly mail: EmailService,
  ) {}

  async confirmViewing(actor: AuthenticatedActor, visitId: string) {
    const tenantId = await this.tenant.staffTenantId(actor);
    const booked = await uaeTransaction(this.prisma, async (tx) => {
      const visit = await tx.siteVisit.findFirst({
        where: {
          id: visitId,
          tenantId,
          lead: {
            ...(buyerScope(tenantId, actor).lead as Prisma.LeadWhereInput),
            uaeBuyerRequest: { isNot: null },
          },
        },
        include: {
          lead: {
            select: {
              email: true,
              phone: true,
              stage: true,
              contact: { select: { deletedAt: true } },
              uaeBuyerRequest: { select: { contactChannel: true, locale: true } },
            },
          },
        },
      });
      const contact = visit?.lead.uaeBuyerRequest;
      if (!visit || !contact) throw new NotFoundException('Viewing request not found');
      if (
        visit.status !== 'scheduled' ||
        visit.lead.stage === 'lost' ||
        visit.lead.contact.deletedAt ||
        new Date(visit.scheduledAt) <= new Date()
      ) {
        throw new ConflictException('Confirm an upcoming viewing before sending a message');
      }
      const { locale, contactChannel } = contact;
      if (contactChannel !== 'whatsapp' && contactChannel !== 'email') {
        throw new ConflictException('The buyer requested a phone call');
      }
      const where = { visitId_scheduledAt: { visitId, scheduledAt: visit.scheduledAt } };
      const existing = await tx.uaeViewingNotice.findUnique({ where });
      if (existing) return { existing };

      const whatsapp = contactChannel === 'whatsapp' ? whatsappConfiguration(locale) : undefined;
      if (
        contactChannel === 'email' &&
        (!visit.lead.email || !process.env.EMAIL_FROM || !this.mail.hasLiveTransport())
      ) {
        throw new ConflictException(
          'Viewing emails need a verified sender and configured mail transport',
        );
      }
      const notice = await tx.uaeViewingNotice.create({
        data: { visitId, scheduledAt: visit.scheduledAt, channel: contactChannel },
      });
      return { notice, visit, locale, whatsapp };
    });
    if (booked.existing) return { status: booked.existing.status };

    const { notice, visit, locale, whatsapp } = booked;
    const date = new Intl.DateTimeFormat(locale + '-AE', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Dubai',
    }).format(new Date(visit.scheduledAt));
    const appointment = locale === 'ar' ? date + ' بتوقيت دبي' : date + ' Dubai time';
    let providerRef: string;
    try {
      if (whatsapp) {
        const response = await fetch(
          'https://graph.facebook.com/' + whatsapp.version + '/' + whatsapp.number + '/messages',
          {
            method: 'POST',
            signal: AbortSignal.timeout(8000),
            headers: {
              Authorization: 'Bearer ' + whatsapp.token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: visit.lead.phone.slice(1),
              type: 'template',
              template: {
                name: whatsapp.template,
                language: { code: whatsapp.language },
                components: [{ type: 'body', parameters: [{ type: 'text', text: appointment }] }],
              },
            }),
          },
        );
        if (!response.ok) throw new Error('WhatsApp provider did not confirm the request');
        const sent = (await response.json()) as { messages?: { id?: string }[] };
        const id = sent.messages?.[0]?.id;
        if (!id) throw new Error('WhatsApp provider did not return a reference');
        providerRef = id;
      } else {
        const subject =
          locale === 'ar' ? 'تأكيد موعد المعاينة' : 'Dubai property viewing confirmed';
        const message =
          locale === 'ar'
            ? 'تم تأكيد موعد المعاينة مع كاسل آند نيست في ' + appointment + '.'
            : 'Your Castle & Nest property viewing is confirmed for ' + appointment + '.';
        const sent = await this.mail.sendEmail(
          {
            to: visit.lead.email,
            subject,
            text: message,
            html: '<p>' + message + '</p>',
          },
          true,
        );
        providerRef = sent.id;
      }
    } catch {
      await this.prisma.uaeViewingNotice.update({
        where: { id: notice.id },
        data: { status: 'unconfirmed' },
      });
      throw new ConflictException(
        'The provider did not confirm acceptance. Check the provider before resending.',
      );
    }
    await this.prisma.$transaction([
      this.prisma.uaeViewingNotice.update({
        where: { id: notice.id },
        data: { status: 'accepted', providerRef },
      }),
      this.prisma.leadActivity.create({
        data: {
          tenantId,
          leadId: visit.leadId,
          type: 'system',
          title: 'Viewing notification accepted by provider',
          description: notice.channel,
          actor: actor.name,
        },
      }),
    ]);
    return { status: 'accepted' };
  }
}
