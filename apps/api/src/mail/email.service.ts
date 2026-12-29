import { Injectable, Logger } from '@nestjs/common';
import * as net from 'node:net';
import * as tls from 'node:tls';
import {
  renderAccountStatusEmail,
  renderPasswordChangedEmail,
  renderPasswordResetEmail,
  renderWelcomeInviteEmail,
} from './email.templates';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SentEmailRecord extends SendEmailInput {
  id: string;
  transport: string;
  sentAt: string;
}

async function sendSmtpRaw(input: {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const connectOpts = { host: input.host, port: input.port };
    const socket = input.secure ? tls.connect(connectOpts) : net.connect(connectOpts);
    socket.setTimeout(10_000);

    let buffer = '';
    const queue: Array<{ expectedPrefix: string; cmd: string | null }> = [];

    const runStep = (cmd: string | null, expectedPrefix: string) => {
      queue.push({ expectedPrefix, cmd });
      if (queue.length === 1 && cmd !== null) {
        socket.write(`${cmd}\r\n`);
      }
    };

    const boundary = `propcrm_${Date.now().toString(16)}`;
    const mimeBody = [
      `From: ${input.from}`,
      `To: ${input.to}`,
      `Subject: ${input.subject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="utf-8"',
      '',
      input.text,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="utf-8"',
      '',
      input.html,
      '',
      `--${boundary}--`,
      '.',
    ].join('\r\n');

    queue.push({ expectedPrefix: '220', cmd: null });
    runStep(`EHLO propcrm.local`, '250');
    if (input.user && input.pass) {
      runStep('AUTH LOGIN', '334');
      runStep(Buffer.from(input.user).toString('base64'), '334');
      runStep(Buffer.from(input.pass).toString('base64'), '235');
    }
    const cleanFrom = input.from.match(/<([^>]+)>/)?.[1] ?? input.from;
    runStep(`MAIL FROM:<${cleanFrom}>`, '250');
    runStep(`RCPT TO:<${input.to}>`, '250');
    runStep('DATA', '354');
    runStep(mimeBody, '250');
    runStep('QUIT', '221');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\r\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line || /^\d{3}-/.test(line)) continue;
        const head = queue.shift();
        if (!head) continue;
        if (!line.startsWith(head.expectedPrefix)) {
          socket.destroy();
          reject(new Error(`SMTP rejected step (${head.expectedPrefix}): ${line}`));
          return;
        }
        const nextItem = queue[0];
        if (nextItem && nextItem.cmd !== null) {
          socket.write(`${nextItem.cmd}\r\n`);
        } else if (!nextItem) {
          socket.end();
          resolve();
        }
      }
    });

    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('SMTP connection timed out'));
    });
    socket.on('error', (err) => reject(err));
  });
}

/**
 * Pluggable email delivery utility supporting SMTP, Resend API, Webhook, and dev/test outbox.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly outbox: SentEmailRecord[] = [];

  getDevOutbox(): SentEmailRecord[] {
    return [...this.outbox];
  }

  clearDevOutbox(): void {
    this.outbox.length = 0;
  }

  private resolveTransport(): 'resend' | 'webhook' | 'smtp' | 'log' {
    const explicit = process.env.EMAIL_TRANSPORT?.toLowerCase();
    if (explicit === 'resend' || explicit === 'webhook' || explicit === 'smtp' || explicit === 'log') {
      return explicit;
    }
    if (process.env.RESEND_API_KEY) return 'resend';
    if (process.env.EMAIL_WEBHOOK_URL) return 'webhook';
    if (process.env.SMTP_HOST) return 'smtp';
    return 'log';
  }

  hasLiveTransport(): boolean {
    const transport = this.resolveTransport();
    return Boolean(
      (transport === 'resend' && process.env.RESEND_API_KEY) ||
      (transport === 'webhook' && process.env.EMAIL_WEBHOOK_URL) ||
      (transport === 'smtp' && process.env.SMTP_HOST),
    );
  }

  async sendEmail(input: SendEmailInput, requireLiveTransport = false): Promise<SentEmailRecord> {
    if (requireLiveTransport && !this.hasLiveTransport()) throw new Error('Live email transport is not configured');
    const transport = this.resolveTransport();
    const from = process.env.EMAIL_FROM || 'PropCRM Security <no-reply@propcrm.local>';
    const record: SentEmailRecord = {
      ...input,
      id: `eml_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      transport,
      sentAt: new Date().toISOString(),
    };

    try {
      if (transport === 'resend' && process.env.RESEND_API_KEY) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ from, to: [input.to], subject: input.subject, html: input.html, text: input.text }),
        });
        if (!res.ok) {
          throw new Error(`Resend API responded ${res.status}`);
        }
      } else if (transport === 'webhook' && process.env.EMAIL_WEBHOOK_URL) {
        const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.EMAIL_WEBHOOK_KEY
              ? { Authorization: `Bearer ${process.env.EMAIL_WEBHOOK_KEY}` }
              : {}),
          },
          body: JSON.stringify({ from, ...input }),
        });
        if (!res.ok) {
          throw new Error(`Email webhook responded ${res.status}`);
        }
      } else if (transport === 'smtp' && process.env.SMTP_HOST) {
        await sendSmtpRaw({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT ?? 465),
          secure: process.env.SMTP_SECURE !== 'false',
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
          from,
          ...input,
        });
      } else {
        this.logger.log(`[DEV MAIL] to=${input.to} subject="${input.subject}"`);
      }
    } catch (err) {
      if (requireLiveTransport) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Email delivery failed (${transport}) for ${input.to}: ${msg}`);
      if (process.env.EMAIL_STRICT === 'true') {
        throw err;
      }
    }

    if (!requireLiveTransport) {
      this.outbox.unshift(record);
      if (this.outbox.length > 50) this.outbox.pop();
    }
    return record;
  }

  async sendWelcomeInvite(input: {
    name: string;
    email: string;
    roleLabel: string;
    tenantName: string;
    temporaryPassword?: string;
    loginUrl: string;
  }): Promise<SentEmailRecord> {
    const tpl = renderWelcomeInviteEmail(input);
    return this.sendEmail({ to: input.email, ...tpl });
  }

  async sendPasswordReset(input: {
    name: string;
    email: string;
    resetToken: string;
    resetUrl: string;
    expiresMinutes?: number;
  }): Promise<SentEmailRecord> {
    const tpl = renderPasswordResetEmail({
      name: input.name,
      resetUrl: input.resetUrl,
      resetToken: input.resetToken,
      expiresMinutes: input.expiresMinutes ?? 30,
    });
    return this.sendEmail({ to: input.email, ...tpl });
  }

  async sendPasswordChanged(input: { name: string; email: string }): Promise<SentEmailRecord> {
    const tpl = renderPasswordChangedEmail({
      name: input.name,
      changedAtIso: new Date().toISOString(),
    });
    return this.sendEmail({ to: input.email, ...tpl });
  }

  async sendAccountStatusNotice(input: {
    name: string;
    email: string;
    blocked: boolean;
    reason?: string;
  }): Promise<SentEmailRecord> {
    const tpl = renderAccountStatusEmail({
      name: input.name,
      blocked: input.blocked,
      reason: input.reason,
    });
    return this.sendEmail({ to: input.email, ...tpl });
  }
}
