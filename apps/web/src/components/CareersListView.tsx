'use client';

import { useState } from 'react';
import type { PublicCareerRoleDto } from '@propcrm/types';
import { Button } from '@propcrm/ui';
import { CheckCircle2 } from 'lucide-react';

export function CareersListView({ roles }: { roles: PublicCareerRoleDto[] }) {
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateNote, setCandidateNote] = useState('');
  const [submittedRoleTitle, setSubmittedRoleTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeRole = roles.find((r) => r.id === selectedRoleId);

  return (
    <div className="space-y-6">
      {submittedRoleTitle ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[4px] border border-[var(--pc-success)] bg-[var(--pc-success-soft)] p-5 text-sm text-[var(--pc-success-soft-fg)]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Application Received — {submittedRoleTitle}</p>
            <p className="mt-1 text-xs">
              Talent Advisory will review your profile and reach out within 3 business days.
            </p>
          </div>
        </div>
      ) : null}

      <div className="divide-y divide-[var(--pc-border)] rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)]">
        {roles.map((role) => (
          <div key={role.id} className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-[var(--pc-primary)]">
                  {role.department} • {role.city} • {role.type}
                </p>
                <h2 className="mt-1 font-semibold tracking-tight text-2xl text-[var(--pc-text)]">{role.title}</h2>
                <p className="mt-1 text-sm text-[var(--pc-text-secondary)]">{role.summary}</p>
              </div>
              <Button
                variant={selectedRoleId === role.id ? 'secondary' : 'primary'}
                onClick={() => {
                  setError(null);
                  setSubmittedRoleTitle(null);
                  setSelectedRoleId((prev) => (prev === role.id ? null : role.id));
                }}
              >
                {selectedRoleId === role.id ? 'Close Form' : 'Apply for Role'}
              </Button>
            </div>

            {selectedRoleId === role.id && activeRole ? (
              <form
                className="mt-5 space-y-3 border-t border-[var(--pc-border)] pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (candidateName.trim().length < 2 || !candidateEmail.includes('@')) {
                    setError('Please enter your full name and a valid email address.');
                    return;
                  }
                  setSubmittedRoleTitle(activeRole.title);
                  setSelectedRoleId(null);
                  setCandidateName('');
                  setCandidateEmail('');
                  setCandidateNote('');
                }}
              >
                {error ? (
                  <p role="alert" className="text-xs text-[var(--pc-danger)]">
                    {error}
                  </p>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`career-name-${role.id}`}
                      className="block text-xs font-medium text-[var(--pc-text-secondary)]"
                    >
                      Candidate Name
                    </label>
                    <input
                      id={`career-name-${role.id}`}
                      type="text"
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`career-email-${role.id}`}
                      className="block text-xs font-medium text-[var(--pc-text-secondary)]"
                    >
                      Email Address
                    </label>
                    <input
                      id={`career-email-${role.id}`}
                      type="email"
                      value={candidateEmail}
                      onChange={(e) => setCandidateEmail(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor={`career-note-${role.id}`}
                    className="block text-xs font-medium text-[var(--pc-text-secondary)]"
                  >
                    Portfolio / RERA Experience Note
                  </label>
                  <textarea
                    id={`career-note-${role.id}`}
                    rows={2}
                    value={candidateNote}
                    onChange={(e) => setCandidateNote(e.target.value)}
                    className="mt-1 w-full rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2 text-sm"
                  />
                </div>
                <Button type="submit">Submit Application</Button>
              </form>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
