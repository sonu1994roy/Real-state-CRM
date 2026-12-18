export interface EmailTemplatePayload {
  subject: string;
  html: string;
  text: string;
}

function wrapLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#F7F5F0;color:#18181B;font-family:'Plus Jakarta Sans',Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:8px;overflow:hidden;">
      <tr>
        <td style="padding:20px 24px;border-bottom:1px solid #E7E5E4;background:#EFECE6;">
          <span style="font-size:18px;font-weight:600;color:#9A3412;letter-spacing:-0.01em;">PropCRM</span>
          <span style="display:block;font-size:12px;color:#57534E;margin-top:2px;">Real Estate Business Management Platform</span>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <h1 style="margin:0 0 12px;font-size:20px;line-height:26px;color:#18181B;">${title}</h1>
          ${bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 24px;border-top:1px solid #E7E5E4;font-size:12px;color:#78716C;">
          Automated security &amp; workspace notification from PropCRM. Do not share verification tokens.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderWelcomeInviteEmail(input: {
  name: string;
  email: string;
  roleLabel: string;
  tenantName: string;
  temporaryPassword?: string;
  loginUrl: string;
}): EmailTemplatePayload {
  const credLine = input.temporaryPassword
    ? `<p style="margin:12px 0;padding:12px;background:#F7F5F0;border:1px solid #E7E5E4;border-radius:6px;font-size:13px;"><strong>Sign-in Email:</strong> ${input.email}<br/><strong>Temporary Password:</strong> <code>${input.temporaryPassword}</code></p>`
    : '';
  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:14px;line-height:20px;color:#57534E;">
      Hello ${input.name}, your <strong>${input.roleLabel}</strong> workspace account has been provisioned for <strong>${input.tenantName}</strong>.
    </p>
    ${credLine}
    <p style="margin:16px 0;">
      <a href="${input.loginUrl}" style="display:inline-block;background:#B45309;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600;">
        Open PropCRM Sign In
      </a>
    </p>
    <p style="margin:0;font-size:12px;color:#78716C;">Change your temporary password right after first sign-in under Security Settings.</p>
  `;
  return {
    subject: `Your PropCRM ${input.roleLabel} access for ${input.tenantName}`,
    html: wrapLayout('Workspace Access Provisioned', bodyHtml),
    text: `Hello ${input.name}, your ${input.roleLabel} account for ${input.tenantName} is ready. Sign in at ${input.loginUrl}${input.temporaryPassword ? ` with email ${input.email} and temporary password ${input.temporaryPassword}` : ''}.`,
  };
}

export function renderPasswordResetEmail(input: {
  name: string;
  resetUrl: string;
  resetToken: string;
  expiresMinutes: number;
}): EmailTemplatePayload {
  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:14px;line-height:20px;color:#57534E;">
      Hello ${input.name}, we received a request to reset your PropCRM password. This link expires in ${input.expiresMinutes} minutes.
    </p>
    <p style="margin:16px 0;">
      <a href="${input.resetUrl}" style="display:inline-block;background:#B45309;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600;">
        Reset Password
      </a>
    </p>
    <p style="margin:12px 0;padding:12px;background:#F7F5F0;border:1px solid #E7E5E4;border-radius:6px;font-size:12px;font-family:monospace;word-break:break-all;">
      Token: ${input.resetToken}
    </p>
    <p style="margin:0;font-size:12px;color:#78716C;">If you did not request this change, you can safely ignore this email.</p>
  `;
  return {
    subject: 'PropCRM password reset instructions',
    html: wrapLayout('Reset Your Password', bodyHtml),
    text: `Hello ${input.name}, reset your PropCRM password within ${input.expiresMinutes} minutes using link ${input.resetUrl} or token ${input.resetToken}.`,
  };
}

export function renderPasswordChangedEmail(input: {
  name: string;
  changedAtIso: string;
}): EmailTemplatePayload {
  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:14px;line-height:20px;color:#57534E;">
      Hello ${input.name}, your PropCRM account password was updated on <strong>${input.changedAtIso}</strong>.
    </p>
    <p style="margin:0;font-size:13px;color:#57534E;">
      All previous active sessions have been signed out automatically. Contact your Super Admin immediately if this was not you.
    </p>
  `;
  return {
    subject: 'Security alert: Your PropCRM password was updated',
    html: wrapLayout('Password Updated', bodyHtml),
    text: `Hello ${input.name}, your PropCRM password was updated on ${input.changedAtIso}. Previous active sessions were signed out.`,
  };
}

export function renderAccountStatusEmail(input: {
  name: string;
  blocked: boolean;
  reason?: string;
}): EmailTemplatePayload {
  const title = input.blocked ? 'Account Access Suspended' : 'Account Access Restored';
  const bodyHtml = input.blocked
    ? `
      <p style="margin:0 0 12px;font-size:14px;line-height:20px;color:#57534E;">
        Hello ${input.name}, your PropCRM access has been temporarily suspended by an administrator and active sessions have been revoked.
      </p>
      ${input.reason ? `<p style="margin:12px 0;padding:12px;background:#FEF2F2;border:1px solid #FECACA;border-radius:6px;font-size:13px;color:#991B1B;"><strong>Reason:</strong> ${input.reason}</p>` : ''}
    `
    : `
      <p style="margin:0 0 12px;font-size:14px;line-height:20px;color:#57534E;">
        Hello ${input.name}, your PropCRM account access has been restored by an administrator. You may now sign in again.
      </p>
    `;
  return {
    subject: input.blocked
      ? 'PropCRM security notice: Account access suspended'
      : 'PropCRM notice: Account access restored',
    html: wrapLayout(title, bodyHtml),
    text: input.blocked
      ? `Hello ${input.name}, your PropCRM account access was suspended.${input.reason ? ` Reason: ${input.reason}` : ''}`
      : `Hello ${input.name}, your PropCRM account access has been restored.`,
  };
}
