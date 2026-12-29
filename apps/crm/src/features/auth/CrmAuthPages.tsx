import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  FormField,
  Input,
  Modal,
  useToast,
} from '@propcrm/ui';
import { ApiClientError } from '@propcrm/api-client';
import type { DashboardPersona, DataScope } from '@propcrm/types';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiClient, useAppStore } from '../../state/appStore';

function AuthShellFrame({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-[var(--pc-bg)] text-[var(--pc-text)]" data-surface="crm">
      <header className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/welcome" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[var(--pc-primary)] text-sm font-bold text-[var(--pc-primary-fg)]">
              P
            </span>
            <div>
              <p className="text-[15px] leading-5 font-semibold text-[var(--pc-text)]">PropCRM</p>
              <p className="text-[11px] leading-3 text-[var(--pc-text-muted)]">
                Real Estate Operations Cloud
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              to="/welcome"
              className="text-[13px] font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]"
            >
              Overview
            </Link>
            <Link
              to="/login"
              className="inline-flex h-8 items-center rounded-[6px] bg-[var(--pc-primary)] px-3 text-[13px] font-medium text-[var(--pc-primary-fg)] hover:bg-[var(--pc-primary-hover)]"
            >
              Workspace Sign In
            </Link>
          </nav>
        </div>
      </header>

      <main className={`mx-auto px-4 py-10 sm:px-6 ${wide ? 'max-w-6xl' : 'max-w-md'}`}>
        {children}
      </main>
    </div>
  );
}

export function CrmLandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAppStore();

  return (
    <AuthShellFrame wide>
      <div className="space-y-10">
        <section className="grid gap-8 rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6 sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--pc-border)] bg-[var(--pc-bg)] px-3 py-1 text-[12px] font-medium text-[var(--pc-text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--pc-success)]" aria-hidden="true" />
              Builder + Brokerage + Website CMS + Collections
            </div>
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-[var(--pc-text)] sm:text-4xl">
              Unified Control for Real Estate Sales, Inventory &amp; Finance.
            </h1>
            <p className="max-w-2xl text-[15px] leading-6 text-[var(--pc-text-secondary)]">
              Manage Builder tower inventory, Brokerage mandates, SLA-enforced lead pipelines,
              Customer 360 ledgers, rental invoicing, and live portal publishing under scoped
              RBAC permissions.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {isAuthenticated ? (
                <Button size="lg" onClick={() => navigate('/')}>
                  <span>Open CRM Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button size="lg" onClick={() => navigate('/login')}>
                  <span>Sign In to CRM</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              <Button variant="outline" size="lg" onClick={() => navigate('/forgot-password')}>
                Reset / Recover Password
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            {[
              {
                icon: ShieldCheck,
                title: 'RBAC & Data Scope',
                detail: 'Deny-by-default resource:action checks with own, team, project, and tenant isolation.',
              },
              {
                icon: Building2,
                title: 'Builder & Brokerage',
                detail: 'One codebase controlled by per-tenant feature flags for towers, units, and mandates.',
              },
              {
                icon: Users,
                title: 'Customer 360 Ledger',
                detail: 'Dedicated ledgers for tokens, instalments, rental deposits, and recurring rent.',
              },
              {
                icon: Lock,
                title: 'Session & Block Guard',
                detail: 'Refresh token rotation, brute-force lockouts, instant user blocking, and audit trails.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title}>
                  <CardContent className="space-y-2 p-4">
                    <Icon className="h-4 w-4 text-[var(--pc-primary)]" aria-hidden="true" />
                    <p className="text-[14px] font-semibold text-[var(--pc-text)]">{item.title}</p>
                    <p className="text-[12px] leading-4 text-[var(--pc-text-secondary)]">
                      {item.detail}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              role: 'Super Admin',
              scope: 'Tenant Scope',
              desc: 'Provision employees, manage RBAC matrix policies, block/unblock accounts, toggle modules, and inspect audit logs.',
            },
            {
              role: 'Sales Manager & Agents',
              scope: 'Team / Own Scope',
              desc: 'Work SLA-tracked leads, schedule site visits, hold tower units for 48h, and track pipeline conversions.',
            },
            {
              role: 'Accounts & Content Desk',
              scope: 'Finance / CMS Scope',
              desc: 'Generate monthly rent invoices, post UTR/gateway receipts, approve website sections, and publish verified properties.',
            },
          ].map((tile) => (
            <Card key={tile.role}>
              <CardContent className="space-y-2 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-[var(--pc-text)]">{tile.role}</h2>
                  <Badge tone="primary">{tile.scope}</Badge>
                </div>
                <p className="text-[13px] leading-5 text-[var(--pc-text-secondary)]">{tile.desc}</p>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </AuthShellFrame>
  );
}

const DEMO_LOGIN_PRESETS = [
  { label: 'Super Admin', email: 'vikram@apexhorizon.in' },
  { label: 'Sales Manager', email: 'priya@apexhorizon.in' },
  { label: 'Sales Agent', email: 'rohan@apexhorizon.in' },
  { label: 'Accounts Lead', email: 'meera@apexhorizon.in' },
  { label: 'Blocked Account', email: 'farhan@apexhorizon.in' },
];

export function CrmLoginPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { isMockMode, blockedNotice, clearBlockedNotice, setAuthSession } = useAppStore();

  const [email, setEmail] = useState(isMockMode ? 'vikram@apexhorizon.in' : '');
  const [password, setPassword] = useState(isMockMode ? 'PropCrm@2026' : '');
  const [totpCode, setTotpCode] = useState('');
  const [needs2fa, setNeeds2fa] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(blockedNotice);
  const [isBlockedError, setIsBlockedError] = useState(Boolean(blockedNotice));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsBlockedError(false);
    clearBlockedNotice();

    if (!email.trim().includes('@') || password.length < 6) {
      setErrorMsg('Enter a valid work email and password (minimum 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.loginWithPassword({
        email: email.trim(),
        password,
        ...(needs2fa && totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
      });

      if (res.requires2fa) {
        setNeeds2fa(true);
        pushToast({ title: '2FA verification required', description: res.message, tone: 'info' });
        return;
      }

      if (res.accessToken && res.user) {
        setAuthSession({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken ?? '',
          user: {
            id: res.user.id,
            name: res.user.name,
            email: res.user.email,
            roleLabel: res.user.roleLabel,
            persona: (res.user.persona as DashboardPersona) || 'manager',
            dataScope: (res.user.dataScope as DataScope) || 'own',
            teamName: res.user.teamName,
            permissions: res.user.permissions,
          },
        });
        pushToast({ title: `Welcome back, ${res.user.name}`, tone: 'success' });
        navigate('/');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setIsBlockedError(err.status === 423 || err.code === 'ACCOUNT_BLOCKED' || err.code === 'ACCOUNT_LOCKED');
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShellFrame>
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h1 className="text-[22px] leading-[28px] font-semibold text-[var(--pc-text)]">
              Sign In to PropCRM
            </h1>
            <p className="mt-1 text-[13px] text-[var(--pc-text-secondary)]">
              Role-scoped access for sales executives, managers, finance, CMS editors, and admins.
            </p>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className={`rounded-[6px] border p-3 text-[13px] ${
                isBlockedError
                  ? 'border-[var(--pc-danger)] bg-[var(--pc-danger-soft)] text-[var(--pc-danger)]'
                  : 'border-[var(--pc-warning)] bg-[var(--pc-warning-soft)] text-[var(--pc-warning-soft-fg)]'
              }`}
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {isBlockedError ? 'Access Suspended / Locked' : 'Sign-In Failed'}
                  </p>
                  <p className="mt-0.5 text-[12px]">{errorMsg}</p>
                </div>
              </div>
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <FormField label="Work Email" htmlFor="crm-login-email" required>
              <Input
                id="crm-login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.in"
              />
            </FormField>

            <FormField label="Password" htmlFor="crm-login-password" required>
              <Input
                id="crm-login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </FormField>

            {needs2fa ? (
              <FormField
                label="2FA Verification Code"
                htmlFor="crm-login-totp"
                required
                hint="Enter 6-digit authenticator code (demo: 123456)"
              >
                <Input
                  id="crm-login-totp"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  className="font-mono"
                />
              </FormField>
            ) : null}

            <div className="flex items-center justify-between text-[12px]">
              <Link
                to="/forgot-password"
                className="font-medium text-[var(--pc-primary)] hover:underline"
              >
                Forgot password?
              </Link>
              <Link to="/welcome" className="text-[var(--pc-text-secondary)] hover:underline">
                Back to overview
              </Link>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Verifying Credentials...' : 'Sign In to Workspace'}
            </Button>
          </form>

          {isMockMode ? (
            <div className="space-y-2 border-t border-[var(--pc-border)] pt-4">
              <p className="text-[11px] font-semibold text-[var(--pc-text-muted)]">
                Quick-Fill Seeded Accounts (Demo Password: PropCrm@2026)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_LOGIN_PRESETS.map((preset) => (
                  <button
                    key={preset.email}
                    type="button"
                    onClick={() => {
                      setEmail(preset.email);
                      setPassword('PropCrm@2026');
                      setErrorMsg(null);
                    }}
                    className="cursor-pointer rounded-full border border-[var(--pc-border)] bg-[var(--pc-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--pc-text-secondary)] hover:border-[var(--pc-primary)] hover:text-[var(--pc-text)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </AuthShellFrame>
  );
}

export function CrmForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!email.trim().includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.forgotPassword(email.trim());
      setMessage(res.message);
      setDemoHint(res.demoResetHint ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request password reset');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShellFrame>
      <Card>
        <CardContent className="space-y-4 p-6">
          <div>
            <h1 className="text-[22px] leading-[28px] font-semibold text-[var(--pc-text)]">
              Recover Workspace Password
            </h1>
            <p className="mt-1 text-[13px] text-[var(--pc-text-secondary)]">
              Enter your account email. For security, responses never disclose whether an address exists.
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-[13px] font-medium text-[var(--pc-danger)]">
              {error}
            </p>
          ) : null}

          {message ? (
            <div
              role="status"
              className="space-y-2 rounded-[6px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-3 text-[13px] text-[var(--pc-success-soft-fg)]"
            >
              <p className="font-medium">{message}</p>
              {demoHint ? (
                <p className="font-mono text-[12px]">Demo token: {demoHint}</p>
              ) : null}
              <Link
                to={demoHint ? `/reset-password?token=${encodeURIComponent(demoHint)}` : '/reset-password'}
                className="inline-block font-semibold underline"
              >
                Continue to Set New Password
              </Link>
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <FormField label="Work Email" htmlFor="crm-forgot-email" required>
              <Input
                id="crm-forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.in"
              />
            </FormField>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset Instructions'}
            </Button>
          </form>

          <div className="flex items-center justify-between text-[12px]">
            <Link to="/login" className="font-medium text-[var(--pc-primary)] hover:underline">
              Back to Sign In
            </Link>
            <Link to="/reset-password" className="text-[var(--pc-text-secondary)] hover:underline">
              Already have a token?
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShellFrame>
  );
}

export function CrmResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.resetPassword(token.trim(), newPassword);
      setDone(true);
      pushToast({ title: res.message, tone: 'success' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShellFrame>
      <Card>
        <CardContent className="space-y-4 p-6">
          <div>
            <h1 className="text-[22px] leading-[28px] font-semibold text-[var(--pc-text)]">
              Set New Password
            </h1>
            <p className="mt-1 text-[13px] text-[var(--pc-text-secondary)]">
              Resetting your password invalidates all prior refresh sessions automatically.
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-[13px] font-medium text-[var(--pc-danger)]">
              {error}
            </p>
          ) : null}

          {done ? (
            <div className="space-y-3 rounded-[6px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-4 text-[13px] text-[var(--pc-success-soft-fg)]">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Password Updated Successfully
              </div>
              <Button size="lg" className="w-full" onClick={() => navigate('/login')}>
                Continue to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <FormField label="Expiring Reset Token" htmlFor="crm-reset-token" required>
                <Input
                  id="crm-reset-token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="font-mono"
                />
              </FormField>
              <FormField label="New Password (min 8 chars)" htmlFor="crm-reset-pw" required>
                <Input
                  id="crm-reset-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </FormField>
              <FormField label="Confirm New Password" htmlFor="crm-reset-pw2" required>
                <Input
                  id="crm-reset-pw2"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </FormField>
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Updating Password...' : 'Update Password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthShellFrame>
  );
}

export function CrmSecurityModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { authUser, refreshToken, signOut } = useAppStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleUpdatePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      pushToast({ title: 'Current password and 8+ char new password required', tone: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({ title: 'New password confirmation does not match', tone: 'error' });
      return;
    }
    setSaving(true);
    try {
      await apiClient.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
      pushToast({ title: 'Password updated & security notification sent', tone: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to update password',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await apiClient.logoutSession(refreshToken ?? undefined);
    } catch {
      // Clear local session regardless
    }
    signOut(null);
    onClose();
    navigate('/login');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Account Security & Password"
      description={authUser ? `${authUser.name} (${authUser.email})` : 'Update your credentials or sign out'}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="danger" onClick={() => void handleSignOut()}>
            Sign Out
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="lg"
              leftIcon={<KeyRound className="h-4 w-4" />}
              disabled={saving}
              onClick={() => void handleUpdatePassword()}
            >
              Update Password
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <FormField label="Current Password" htmlFor="sec-cur-pw" required>
          <Input
            id="sec-cur-pw"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="New Password (8+ chars)" htmlFor="sec-new-pw" required>
            <Input
              id="sec-new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </FormField>
          <FormField label="Confirm Password" htmlFor="sec-conf-pw" required>
            <Input
              id="sec-conf-pw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </FormField>
        </div>
      </div>
    </Modal>
  );
}
