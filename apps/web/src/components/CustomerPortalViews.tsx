'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PublicCustomerAccountDto, PublicPortalBundleDto } from '@propcrm/types';
import {
  Badge,
  Button,
  EmptyState,
  INVENTORY_STATUS_META,
  StatusPill,
  formatArea,
  formatINR,
} from '@propcrm/ui';
import { ApiClientError } from '@propcrm/api-client';
import { publicApiClient, saveWebAuthTokens } from '@/lib/publicApi';
import { usePortalContext } from '@/lib/portalContext';
import { PropertyCard } from './PropertyCard';
import { CheckCircle2, FileText, Trash2 } from 'lucide-react';

export function ShortlistView({ bundle }: { bundle: PublicPortalBundleDto }) {
  const { shortlistIds } = usePortalContext();
  const saved = bundle.listings.filter((l) => shortlistIds.includes(l.id));

  if (saved.length === 0) {
    return (
      <EmptyState
        title="Your shortlist is empty"
        description="Save residences across Buy, Rent, Commercial, or New Projects to compare them side by side."
        actionLabel="Browse Residences"
        onAction={() => {
          window.location.href = '/buy';
        }}
      />
    );
  }

  return (
    <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {saved.map((item) => (
        <PropertyCard key={item.id} listing={item} />
      ))}
    </div>
  );
}

export function CompareView({ bundle }: { bundle: PublicPortalBundleDto }) {
  const { compareIds, toggleCompare, clearCompare } = usePortalContext();
  const items = bundle.listings.filter((l) => compareIds.includes(l.id));

  if (items.length === 0) {
    return (
      <EmptyState
        title="Select up to 3 properties to compare"
        description="Use the scale icon on any residence card to evaluate carpet area, RERA IDs, and ₹ pricing side by side."
        actionLabel="Explore Buy Listings"
        onAction={() => {
          window.location.href = '/buy';
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--pc-text-secondary)]">
          Comparing <strong className="text-[var(--pc-text)]">{items.length}</strong> of 3 slots
        </p>
        <Button size="sm" variant="outline" onClick={clearCompare}>
          Clear Comparison
        </Button>
      </div>

      <div className="overflow-x-auto rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--pc-border)]">
              <th className="w-44 p-4 text-xs font-semibold text-[var(--pc-text-muted)]">
                Attribute
              </th>
              {items.map((item) => (
                <th key={item.id} className="border-l border-[var(--pc-border)] p-4 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/properties/${item.slug}`}
                      className="font-semibold tracking-tight text-xl font-normal text-[var(--pc-text)] hover:text-[var(--pc-primary)]"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.id)}
                      aria-label={`Remove ${item.title} from compare`}
                      className="text-[var(--pc-text-muted)] hover:text-[var(--pc-danger)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-normal text-[var(--pc-text-secondary)]">
                    {item.locality}, {item.city}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--pc-border)]">
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">Guide Price</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4 tabular-nums font-semibold">
                  {formatINR(item.priceMinor, {
                    style: item.isPerMonth ? 'full' : 'compact',
                    perMonth: item.isPerMonth,
                  })}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">Status</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4">
                  <StatusPill meta={INVENTORY_STATUS_META[item.status]} />
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">Carpet / Area</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4 tabular-nums">
                  {formatArea(item.areaSqFt)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">Type</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4">
                  {item.variantLabel}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">RERA ID</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4 font-mono text-xs">
                  {item.reraNumber ?? 'Non-RERA Resale'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-medium text-[var(--pc-text-muted)]">Possession</td>
              {items.map((item) => (
                <td key={item.id} className="border-l border-[var(--pc-border)] p-4">
                  {item.possessionLabel}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomerAuthView({ mode }: { mode: 'login' | 'register' | 'forgot' | 'reset' }) {
  const { setLoggedIn } = usePortalContext();
  const [authTab, setAuthTab] = useState<'otp' | 'password'>('otp');
  const [phone, setPhone] = useState('+91 98201 44510');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [otp, setOtp] = useState('123456');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleVerify = async () => {
    setError(null);
    if (phone.trim().length < 8) {
      setError('Enter a valid mobile number.');
      return;
    }
    try {
      await publicApiClient.loginCustomerOtp(phone.trim(), otp.trim(), name);
      setLoggedIn(true);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OTP verification failed');
    }
  };

  const handlePasswordSubmit = async () => {
    setError(null);
    setInfoMsg(null);
    try {
      if (mode === 'forgot') {
        const res = await publicApiClient.forgotPassword(email);
        setInfoMsg(
          res.demoResetHint
            ? `${res.message} Demo token: ${res.demoResetHint}`
            : res.message,
        );
        return;
      }
      if (mode === 'reset') {
        const res = await publicApiClient.resetPassword(resetToken, password);
        setInfoMsg(res.message);
        return;
      }
      if (mode === 'register') {
        const regRes = await publicApiClient.registerWithPassword({ name, phone, email, password });
        saveWebAuthTokens(regRes);
      } else {
        const res = await publicApiClient.loginWithPassword({ email, password });
        if (res.requires2fa) {
          setInfoMsg(res.message ?? '2FA verification required');
          return;
        }
        saveWebAuthTokens(res);
      }
      setLoggedIn(true);
      setDone(true);
    } catch (e) {
      if (e instanceof ApiClientError && (e.status === 423 || e.code === 'ACCOUNT_BLOCKED')) {
        setError(`Account blocked/locked: ${e.message}`);
      } else {
        setError(e instanceof Error ? e.message : 'Authentication request failed');
      }
    }
  };

  if (done) {
    return (
      <div role="status" className="mx-auto max-w-md rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-6 text-sm text-[var(--pc-success-soft-fg)]">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Signed In to Customer Portal</p>
            <p className="mt-1 text-xs">Your enquiries, visits, shortlist, and builder receipts are synced.</p>
            <Link href="/account" className="mt-3 inline-block font-medium underline">
              Go to Account Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'forgot' || mode === 'reset') {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
        <h1 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
          {mode === 'forgot' ? 'Reset Password' : 'Set New Password'}
        </h1>
        <p className="text-xs text-[var(--pc-text-secondary)]">
          {mode === 'forgot'
            ? 'Enter your email address. For security, we never reveal whether an account exists.'
            : 'Enter the expiring reset token and your new password (min 8 characters).'}
        </p>
        {error ? <p role="alert" className="text-xs text-[var(--pc-danger)]">{error}</p> : null}
        {infoMsg ? (
          <div role="status" className="rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-3 text-xs text-[var(--pc-success-soft-fg)]">
            {infoMsg}
          </div>
        ) : null}
        {mode === 'forgot' ? (
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Account Email
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
            />
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="reset-token" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Reset Token
              </label>
              <input
                id="reset-token"
                type="text"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="reset-new-pw" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                New Password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
              />
            </div>
          </>
        )}
        <Button className="w-full" onClick={() => void handlePasswordSubmit()}>
          {mode === 'forgot' ? 'Send Reset Instructions' : 'Update Password'}
        </Button>
        <div className="flex items-center justify-between text-xs text-[var(--pc-text-secondary)]">
          <Link href="/login" className="underline hover:text-[var(--pc-text)]">Back to Sign In</Link>
          {mode === 'forgot' ? (
            <Link href="/reset-password" className="underline hover:text-[var(--pc-text)]">Have a reset token?</Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-6">
      <h1 className="font-semibold tracking-tight text-3xl text-[var(--pc-text)]">
        {mode === 'login' ? 'Customer Portal Login' : 'Create Client Account'}
      </h1>
      <div className="flex rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setAuthTab('otp')}
          className={`flex-1 rounded-[2px] py-1.5 ${authTab === 'otp' ? 'bg-[var(--pc-surface)] text-[var(--pc-text)] shadow-sm' : 'text-[var(--pc-text-secondary)]'}`}
        >
          Mobile OTP
        </button>
        <button
          type="button"
          onClick={() => setAuthTab('password')}
          className={`flex-1 rounded-[2px] py-1.5 ${authTab === 'password' ? 'bg-[var(--pc-surface)] text-[var(--pc-text)] shadow-sm' : 'text-[var(--pc-text-secondary)]'}`}
        >
          Email &amp; Password
        </button>
      </div>

      {error ? <p role="alert" className="text-xs text-[var(--pc-danger)]">{error}</p> : null}
      {infoMsg ? <p role="status" className="text-xs text-[var(--pc-info)]">{infoMsg}</p> : null}

      {authTab === 'password' ? (
        <div className="space-y-3">
          {mode === 'register' ? (
            <>
              <div>
                <label htmlFor="auth-pw-name" className="block text-xs font-medium text-[var(--pc-text-secondary)]">Full Name</label>
                <input
                  id="auth-pw-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-pw-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">Mobile Number</label>
                <input
                  id="auth-pw-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
                />
              </div>
            </>
          ) : null}
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--pc-text-secondary)]">Email Address</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--pc-text-secondary)]">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
            />
          </div>
          <Button className="w-full" onClick={() => void handlePasswordSubmit()}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </Button>
          <div className="flex items-center justify-between text-xs text-[var(--pc-text-secondary)]">
            <Link href="/forgot-password" className="underline hover:text-[var(--pc-text)]">
              Forgot Password?
            </Link>
            <Link href={mode === 'login' ? '/register' : '/login'} className="underline hover:text-[var(--pc-text)]">
              {mode === 'login' ? 'Create an account' : 'Already registered?'}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="text-xs text-[var(--pc-text-secondary)]">
            Passwordless Phone OTP authentication. Demo mock OTP: <strong className="font-mono">123456</strong>.
          </p>

          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nandini Kulkarni"
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-phone" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
              Mobile Number
            </label>
            <input
              id="auth-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
            />
          </div>

          {otpSent ? (
            <div>
              <label htmlFor="auth-otp" className="block text-xs font-medium text-[var(--pc-text-secondary)]">
                6-Digit OTP (Mock: 123456)
              </label>
              <input
                id="auth-otp"
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 font-mono text-sm"
              />
              <Button className="mt-4 w-full" onClick={() => void handleVerify()}>
                Verify &amp; Continue
              </Button>
            </div>
          ) : (
            <Button className="w-full" onClick={() => setOtpSent(true)}>
              Send One-Time Passcode
            </Button>
          )}
        </>
      )}
    </div>
  );
}

const ACCOUNT_NAV = [
  { href: '/account', label: 'Overview' },
  { href: '/account/enquiries', label: 'My Enquiries' },
  { href: '/account/visits', label: 'My Visits' },
  { href: '/account/shortlist', label: 'Shortlist' },
  { href: '/account/searches', label: 'Saved Searches' },
  { href: '/account/documents', label: 'Documents' },
  { href: '/account/payments', label: 'Payments' },
  { href: '/account/profile', label: 'Profile & Consent' },
];

export function CustomerAccountView({
  section,
  bundle,
}: {
  section:
    | 'overview'
    | 'enquiries'
    | 'visits'
    | 'shortlist'
    | 'searches'
    | 'documents'
    | 'payments'
    | 'profile';
  bundle: PublicPortalBundleDto;
}) {
  const { setLoggedIn } = usePortalContext();
  const [account, setAccount] = useState<PublicCustomerAccountDto | null>(null);
  const [searchLabel, setSearchLabel] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    void publicApiClient.getCustomerAccount().then(setAccount);
  }, []);

  if (!account) {
    return <p className="text-sm text-[var(--pc-text-secondary)]">Loading account workspace...</p>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
          <p className="font-semibold text-[var(--pc-text)]">{account.session.name}</p>
          <p className="text-xs text-[var(--pc-text-muted)]">{account.session.phone}</p>
          <nav aria-label="Account sections" className="mt-4 flex flex-col gap-1">
            {ACCOUNT_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[4px] px-3 py-2 text-xs font-medium text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Button
            size="sm"
            variant="outline"
            className="mt-4 w-full"
            onClick={() =>
              void publicApiClient.logoutCustomer().then((next) => {
                setAccount(next);
                setLoggedIn(false);
                setStatusMsg('Signed out cleanly.');
              })
            }
          >
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="space-y-6 lg:col-span-9">
        {statusMsg ? (
          <p role="status" className="rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] px-4 py-2 text-xs text-[var(--pc-success-soft-fg)]">
            {statusMsg}
          </p>
        ) : null}

        {section === 'overview' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
              <p className="text-xs text-[var(--pc-text-muted)]">Enquiries</p>
              <p className="mt-1 tabular-nums text-2xl font-semibold">{account.enquiries.length}</p>
            </div>
            <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
              <p className="text-xs text-[var(--pc-text-muted)]">Scheduled Visits</p>
              <p className="mt-1 tabular-nums text-2xl font-semibold">{account.visits.length}</p>
            </div>
            <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
              <p className="text-xs text-[var(--pc-text-muted)]">Shortlisted</p>
              <p className="mt-1 tabular-nums text-2xl font-semibold">{account.shortlistedIds.length}</p>
            </div>
            <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4">
              <p className="text-xs text-[var(--pc-text-muted)]">Shared Documents</p>
              <p className="mt-1 tabular-nums text-2xl font-semibold">{account.documents.length}</p>
            </div>
          </div>
        ) : null}

        {section === 'enquiries' ? (
          <div className="space-y-3 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">My Enquiries</h2>
            {account.enquiries.map((enq) => (
              <div key={enq.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pc-border)] pt-3 text-sm">
                <div>
                  <p className="font-semibold">{enq.propertyTitle}</p>
                  <p className="text-xs text-[var(--pc-text-muted)]">
                    Ref: {enq.id} • Advisor: {enq.advisorName} • {enq.submittedAt}
                  </p>
                </div>
                <Badge tone="primary">{enq.status}</Badge>
              </div>
            ))}
          </div>
        ) : null}

        {section === 'visits' ? (
          <div className="space-y-3 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">My Site Visits</h2>
            {account.visits.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pc-border)] pt-3 text-sm">
                <div>
                  <p className="font-semibold">{v.propertyTitle}</p>
                  <p className="tabular-nums text-xs text-[var(--pc-text-muted)]">
                    {v.scheduledAt} • {v.slot} • Advisor: {v.agentName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={v.status === 'Cancelled' ? 'danger' : 'success'}>{v.status}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void publicApiClient
                        .updateCustomerVisitStatus(v.id, 'Rescheduled', '2026-12-24')
                        .then((next) => {
                          setAccount(next);
                          setStatusMsg(`Visit ${v.id} rescheduled to 2026-12-24.`);
                        })
                    }
                  >
                    Reschedule
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void publicApiClient
                        .updateCustomerVisitStatus(v.id, 'Cancelled')
                        .then((next) => {
                          setAccount(next);
                          setStatusMsg(`Visit ${v.id} cancelled.`);
                        })
                    }
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {section === 'shortlist' ? <ShortlistView bundle={bundle} /> : null}

        {section === 'searches' ? (
          <div className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">Saved Searches &amp; Alerts</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!searchLabel.trim()) return;
                void publicApiClient
                  .addCustomerSavedSearch({
                    label: searchLabel.trim(),
                    city: 'Mumbai',
                    transaction: 'Buy',
                    maxBudgetMinor: 7500000000,
                    frequency: 'Weekly',
                  })
                  .then((next) => {
                    setAccount(next);
                    setSearchLabel('');
                    setStatusMsg('Saved search alert created.');
                  });
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                aria-label="New saved search label"
                value={searchLabel}
                onChange={(e) => setSearchLabel(e.target.value)}
                placeholder="e.g. Bandra West 3 BHK up to ₹7.5 Cr"
                className="h-9 flex-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
              />
              <Button type="submit" size="sm">
                Save Search
              </Button>
            </form>
            {account.savedSearches.map((sr) => (
              <div key={sr.id} className="flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-sm">
                <div>
                  <p className="font-medium">{sr.label}</p>
                  <p className="tabular-nums text-xs text-[var(--pc-text-muted)]">
                    {sr.city} • {sr.transaction} • Max {formatINR(sr.maxBudgetMinor, { style: 'compact' })} ({sr.frequency})
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void publicApiClient.removeCustomerSavedSearch(sr.id).then(setAccount)
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        ) : null}

        {section === 'documents' ? (
          <div className="space-y-3 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">Shared Agreements &amp; Receipts</h2>
            {account.documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between border-t border-[var(--pc-border)] pt-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[var(--pc-primary)]" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{doc.title}</p>
                    <p className="text-xs text-[var(--pc-text-muted)]">
                      {doc.category} • {doc.sharedAt} • {doc.fileSize}
                    </p>
                  </div>
                </div>
                <a
                  href={`data:text/plain;charset=utf-8,${encodeURIComponent(doc.title)}`}
                  download={`${doc.id}.txt`}
                  className="text-xs font-medium text-[var(--pc-primary)] underline"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        ) : null}

        {section === 'payments' ? (
          <div className="space-y-3 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">Builder Payment Schedule &amp; Receipts</h2>
            {account.payments.map((pay) => (
              <div key={pay.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pc-border)] pt-3 text-sm">
                <div>
                  <p className="font-medium">{pay.milestone}</p>
                  <p className="text-xs text-[var(--pc-text-muted)]">
                    Due: {pay.dueDate} {pay.receiptNumber ? `• Receipt ${pay.receiptNumber}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums font-semibold">{formatINR(pay.amountMinor)}</span>
                  <Badge tone={pay.status === 'Paid' ? 'success' : 'warning'}>{pay.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {section === 'profile' ? (
          <div className="space-y-4 rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-5">
            <h2 className="font-semibold tracking-tight text-2xl">Profile &amp; DPDP Consent Controls</h2>
            <label className="flex items-center justify-between rounded-[4px] border border-[var(--pc-border)] p-3 text-sm">
              <span>Receive WhatsApp Tour &amp; Cost Sheet Updates</span>
              <input
                type="checkbox"
                checked={account.session.consentWhatsApp}
                onChange={(e) =>
                  void publicApiClient
                    .updateCustomerConsent({
                      ...account.session,
                      consentWhatsApp: e.target.checked,
                    })
                    .then((next) => {
                      setAccount(next);
                      setStatusMsg('Consent preferences saved.');
                    })
                }
                className="h-4 w-4 accent-[var(--pc-primary)]"
              />
            </label>
          </div>
        ) : null}
      </div>
    </div>
  );
}
