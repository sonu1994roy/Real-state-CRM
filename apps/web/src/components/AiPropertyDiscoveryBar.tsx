'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, formatMoney } from '@propcrm/ui';
import { ArrowUpRight, Search } from 'lucide-react';
import { aiDiscoverPublicProperties } from '@/lib/publicApi';

const SAMPLE_PROMPTS = [
  'Find a 2-bedroom apartment in Dubai Marina under AED 2.5 million',
  'Downtown Dubai 3 bedroom Burj view ready residence',
  'Off-plan townhouse in Dubai Hills Estate under AED 4M',
];

export function AiPropertyDiscoveryBar() {
  const [query, setQuery] = useState(SAMPLE_PROMPTS[0]!);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof aiDiscoverPublicProperties>> | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (text = query) => {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await aiDiscoverPublicProperties({ query: text });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query AI concierge right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="AI Property Discovery Assistant"
      className="border-b border-[var(--pc-border)] bg-[var(--pc-surface)] py-8"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--pc-text)]">
              Smart Property Search
            </h2>
            <span className="text-xs font-medium text-[var(--pc-text-secondary)]">
              Natural-language search across live verified stock
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch();
            }}
            className="mt-3 flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="text"
              aria-label="Describe your ideal home or investment"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 2BR apartment in Dubai Marina under AED 2.5M..."
              className="h-10 min-w-0 flex-1 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-3.5 text-sm text-[var(--pc-text)] focus:border-[var(--pc-primary)] focus:outline-none"
            />
            <Button
              type="submit"
              size="lg"
              disabled={loading}
              leftIcon={<Search className="h-4 w-4" />}
            >
              {loading ? 'Searching...' : 'Find Properties'}
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  void runSearch(sample);
                }}
                className="rounded-full border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 py-1 text-xs text-[var(--pc-text-secondary)] transition-colors hover:border-[var(--pc-primary)] hover:text-[var(--pc-text)] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {error && (
            <p role="alert" className="mt-3 text-xs text-[var(--pc-danger)]">
              {error}
            </p>
          )}

          {result && (
            <div className="mt-5 space-y-3 border-t border-[var(--pc-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--pc-text-secondary)]">
                <span className="font-medium text-[var(--pc-text)]">{result.summary}</span>
                <span className="font-mono text-[11px]">
                  Interpreted: {JSON.stringify(result.interpretedFilters)}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {result.matches.slice(0, 3).map((m) => (
                  <Link
                    key={m.id}
                    href={`/properties/${m.slug}`}
                    className="group rounded-[4px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-4 transition-colors hover:border-[var(--pc-primary)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold tracking-tight text-lg text-[var(--pc-text)] group-hover:text-[var(--pc-primary)]">
                        {m.title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-[var(--pc-success-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--pc-success-soft-fg)]">
                        {m.matchScore}% match
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--pc-text-secondary)]">
                      {m.locality}, {m.city} ·{' '}
                      <strong className="tabular-nums text-[var(--pc-text)]">
                        {formatMoney(m.priceMinor, m.currency, { style: 'compact' })}
                      </strong>
                    </p>
                    <p className="mt-2 text-[11px] text-[var(--pc-text-muted)]">
                      {m.reasons.join(' · ')}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--pc-primary)]">
                      <span>
                        {m.has360 || m.has3d ? 'Includes 360° & 3D Tour' : 'Verified Specs'}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
