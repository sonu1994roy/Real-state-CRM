'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, Building2, Search } from 'lucide-react';
import type {
  UaeCatalogueListing,
  UaeContactChannel,
  UaeDiscoveryInput,
  UaeDiscoveryResult,
  UaeEnquiryReceipt,
  UaeLocale,
  UaePropertyType,
  UaeTransaction,
} from '@propcrm/types';
import { uaeApi } from '@/lib/uaeApi';
import { UAE_FEATURED_COMMUNITIES, uaeCopy, uaeLocalePaths } from '@/lib/uaeCopy';
import { previewDiscovery } from '@/lib/uaePreview';
import styles from './UaeLanding.module.css';

function formatPrice(value: number, locale: UaeLocale) {
  return new Intl.NumberFormat(locale + '-AE', {
    style: 'currency',
    currency: 'AED',
    maximumFractionDigits: 0,
  }).format(value);
}

function PropertyCard({
  listing,
  locale,
  demo,
  onSelect,
}: {
  listing: UaeCatalogueListing;
  locale: UaeLocale;
  demo: boolean;
  onSelect: () => void;
}) {
  const copy = uaeCopy[locale];
  const arabic = locale === 'ar';
  return (
    <article className={styles.card}>
      <div className={styles.cardImage}>
        {listing.imageUrl ? (
          <img src={listing.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <Building2 aria-hidden size={40} />
        )}
      </div>
      <div className={styles.cardBody}>
        <p className={styles.community} lang={arabic && !listing.communityAr ? 'en' : locale}>
          {(arabic && listing.communityAr) || listing.community} · {copy[listing.propertyType]}
        </p>
        <h3 lang={arabic && !listing.titleAr ? 'en' : locale}>
          {(arabic && listing.titleAr) || listing.title}
        </h3>
        <p className={styles.price}>
          <bdi>{formatPrice(listing.priceAed, locale)}</bdi>
          {listing.transaction === 'rent' && <small> {copy.year}</small>}
        </p>
        <p>
          {listing.bedrooms ? listing.bedrooms + ' ' + copy.bedrooms : copy.studio}
          {' · '}
          {listing.bathrooms} {copy.bathrooms} {' · '}
          {listing.areaSqFt.toLocaleString(locale)} {copy.area}
        </p>
        <p className={styles.description} lang={arabic && !listing.descriptionAr ? 'en' : locale}>
          {(arabic && listing.descriptionAr) || listing.description}
        </p>
        {listing.madmounUrl && listing.madmounQrUrl && (
          <a className={styles.permit} href={listing.madmounUrl} target="_blank" rel="noreferrer">
            <img
              src={listing.madmounQrUrl}
              alt={copy.madmoun}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            <span>
              {copy.permit} <bdi>{listing.permitNumber}</bdi>
            </span>
          </a>
        )}
        {!demo && (
          <a className={styles.cardLink} href="#enquiry" onClick={onSelect}>
            {copy.enquire}
          </a>
        )}
      </div>
    </article>
  );
}

function EnquiryForm({
  locale,
  selected,
  filters,
  clearSelection,
}: {
  locale: UaeLocale;
  selected: UaeCatalogueListing | null;
  filters: UaeDiscoveryResult['filters'];
  clearSelection: () => void;
}) {
  const copy = uaeCopy[locale];
  const [channel, setChannel] = useState<UaeContactChannel>('phone');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [receipt, setReceipt] = useState<UaeEnquiryReceipt>();
  const requestId = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || receipt) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(false);
    try {
      requestId.current ??= crypto.randomUUID();
      const time = form.get('viewing')?.toString();
      const email = form.get('email')?.toString().trim();
      const response = await uaeApi.enquire({
        requestId: requestId.current,
        name: String(form.get('name')).trim(),
        phone: String(form.get('phone')).trim(),
        ...(email && { email }),
        contactChannel: channel,
        locale,
        consentAccepted: form.has('consent'),
        requirements: filters,
        listingId: selected?.id,
        ...(time && { viewingAt: new Date(time + ':00+04:00').toISOString() }),
      });
      setReceipt(response);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {selected && (
        <div className={styles.selection}>
          <strong>{(locale === 'ar' && selected.titleAr) || selected.title}</strong>
          <button type="button" onClick={clearSelection}>
            {copy.otherProperty}
          </button>
        </div>
      )}
      {receipt ? (
        <p role="status">
          {copy.received}{' '}
          <strong>
            <bdi>{receipt.reference}</bdi>
          </strong>
        </p>
      ) : (
        <form className={styles.enquiryForm} onSubmit={submit}>
          <label>
            {copy.name}
            <input name="name" autoComplete="name" required minLength={2} maxLength={100} />
          </label>
          <label>
            {copy.phone}
            <input name="phone" autoComplete="tel" dir="ltr" type="tel" required maxLength={25} />
          </label>
          <label>
            {copy.contact}
            <select
              name="channel"
              value={channel}
              onChange={(event) => setChannel(event.target.value as UaeContactChannel)}
            >
              <option value="phone">{copy.phoneChannel}</option>
              <option value="email">{copy.emailChannel}</option>
              <option value="whatsapp">{copy.whatsappChannel}</option>
            </select>
          </label>
          {channel === 'email' && (
            <label>
              {copy.email}
              <input
                name="email"
                dir="ltr"
                autoComplete="email"
                type="email"
                required
                maxLength={254}
              />
            </label>
          )}
          {selected && (
            <label>
              {copy.viewing}
              <input name="viewing" type="datetime-local" />
              <small>{copy.viewingNote}</small>
            </label>
          )}
          <label className={styles.checkbox}>
            <input name="consent" type="checkbox" required />
            {copy.consent}
          </label>
          <details className={styles.full}>
            <summary>{copy.privacy}</summary>
            <p>{copy.privacyText}</p>
          </details>
          {error && (
            <p className={styles.full} role="alert">
              {copy.formError}
            </p>
          )}
          <button className={styles.primary} disabled={busy} type="submit">
            {busy ? copy.sending : copy.submit}
          </button>
        </form>
      )}
    </div>
  );
}

export function UaeLanding({ locale, demo }: { locale: UaeLocale; demo: boolean }) {
  const copy = uaeCopy[locale];
  const otherLocale = locale === 'ar' ? 'en' : 'ar';
  const previewSuffix = demo && process.env.NODE_ENV === 'development' ? '?preview=1' : '';
  const [result, setResult] = useState<UaeDiscoveryResult>();
  const [selected, setSelected] = useState<UaeCatalogueListing | null>(null);
  const [communityInput, setCommunityInput] = useState('');
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [uninterpreted, setUninterpreted] = useState(false);

  useEffect(() => {
    let active = true;
    loadProperties({}, demo).then(
      (data) => {
        if (active) {
          setResult(data);
          setBusy(false);
        }
      },
      () => {
        if (active) {
          setFailed(true);
          setBusy(false);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [demo]);

  async function search(input: UaeDiscoveryInput) {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const data = await loadProperties(input, demo);
      setResult(data);
      setUninterpreted(Boolean(input.query && !Object.keys(data.filters).length && !data.total));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const query = String(form.get('query')).trim();
    const community = String(form.get('community')).trim();
    const transaction = String(form.get('transaction')) as UaeTransaction | '';
    const propertyType = String(form.get('propertyType')) as UaePropertyType | '';
    const bedrooms = String(form.get('bedrooms'));
    const budget = String(form.get('budget'));
    void search({
      ...(query && { query }),
      ...(community && { community }),
      ...(transaction && { transaction }),
      ...(propertyType && { propertyType }),
      ...(bedrooms !== '' && { bedrooms: Number(bedrooms) }),
      ...(budget !== '' && { maxPriceAed: Number(budget) }),
    });
  }

  return (
    <div className={styles.site} lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <header className={styles.header}>
        <a href={uaeLocalePaths[locale] + previewSuffix} className={styles.brand}>
          {copy.brand}
        </a>
        <nav>
          <a href="#properties">{copy.catalogue}</a>
          <a href="#enquiry">{copy.advisory}</a>
          <a href={uaeLocalePaths[otherLocale] + previewSuffix} hrefLang={otherLocale} lang={otherLocale}>
            {copy.language}
          </a>
        </nav>
      </header>
      <main>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <h1>{copy.title}</h1>
            <p>{copy.introduction}</p>
            <a href="#properties" className={styles.primary}>
              {copy.catalogue}
              <ArrowDown size={16} aria-hidden />
            </a>
          </div>
        </section>
        <section className={styles.listings} id="properties">
          <h2>{copy.catalogueTitle}</h2>
          {demo && <p className={styles.preview}>{copy.demo}</p>}
          <div className={styles.communityChips} role="group" aria-label={copy.popularCommunities}>
            <span className={styles.communityChipsLabel}>{copy.popularCommunities}:</span>
            {UAE_FEATURED_COMMUNITIES.map((entry) => {
              const active =
                communityInput.trim().toLowerCase() === entry.query.toLowerCase();
              return (
                <button
                  key={entry.query}
                  type="button"
                  disabled={busy}
                  aria-pressed={active}
                  className={active ? `${styles.chip} ${styles.chipActive}` : styles.chip}
                  onClick={() => {
                    const next = active ? '' : entry.query;
                    setCommunityInput(next);
                    void search(next ? { community: next } : {});
                  }}
                >
                  {entry.labels[locale]}
                </button>
              );
            })}
          </div>
          <form
            className={styles.search}
            onSubmit={submitSearch}
            onReset={() => {
              setCommunityInput('');
              void search({});
            }}
          >
            <label className={styles.full}>
              {copy.query}
              <input name="query" maxLength={400} placeholder={copy.queryHint} />
            </label>
            <label>
              {copy.transaction}
              <select name="transaction">
                <option value="">{copy.any}</option>
                <option value="buy">{copy.buy}</option>
                <option value="rent">{copy.rent}</option>
              </select>
            </label>
            <label>
              {copy.propertyType}
              <select name="propertyType">
                <option value="">{copy.any}</option>
                <option value="ready">{copy.ready}</option>
                <option value="off_plan">{copy.off_plan}</option>
              </select>
            </label>
            <label>
              {copy.community}
              <input
                name="community"
                maxLength={100}
                value={communityInput}
                onChange={(event) => setCommunityInput(event.target.value)}
              />
            </label>
            <label>
              {copy.bedrooms}
              <input name="bedrooms" type="number" min={0} max={20} placeholder={copy.any} />
            </label>
            <label>
              {copy.maxPriceAed}
              <input name="budget" type="number" min={1} max={10000000000} />
            </label>
            <div className={styles.searchActions}>
              <button type="submit" className={styles.primary} disabled={busy}>
                <Search size={16} aria-hidden />
                {copy.search}
              </button>
              <button type="reset" className={styles.secondary} disabled={busy}>
                {copy.clear}
              </button>
            </div>
          </form>

          {busy && <p role="status">{copy.loading}</p>}
          {failed && <p role="alert">{copy.error}</p>}
          {result && !failed && (
            <>
              <p className={styles.matches} aria-live="polite">
                {copy.matches} · {result.total.toLocaleString(locale + '-AE')}
              </p>
              {!result.total && <p>{uninterpreted ? copy.addPreferences : copy.noMatches}</p>}
              <div className={styles.cards}>
                {result.items.map((listing) => (
                  <PropertyCard
                    key={listing.id}
                    listing={listing}
                    locale={locale}
                    demo={demo}
                    onSelect={() => setSelected(listing)}
                  />
                ))}
              </div>
              {result.total > result.pageSize && (
                <div className={styles.pager}>
                  <button
                    className={styles.secondary}
                    type="button"
                    disabled={busy || result.page === 1}
                    onClick={() => void search({ ...result.filters, page: result.page - 1 })}
                  >
                    {copy.previous}
                  </button>
                  <span>{result.page}</span>
                  <button
                    className={styles.secondary}
                    type="button"
                    disabled={busy || result.page * result.pageSize >= result.total}
                    onClick={() => void search({ ...result.filters, page: result.page + 1 })}
                  >
                    {copy.next}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
        <section className={styles.advisory} id="enquiry">
          <div>
            <h2>{copy.about}</h2>
            <p>{copy.aboutText}</p>
          </div>
          <div>
            <h2>{copy.advisory}</h2>
            {demo ? (
              <p>{copy.demoForm}</p>
            ) : (
              <EnquiryForm
                key={selected?.id ?? 'general'}
                locale={locale}
                selected={selected}
                filters={result?.filters ?? {}}
                clearSelection={() => setSelected(null)}
              />
            )}
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <span>{copy.company}</span>
        <span>{copy.city}</span>
      </footer>
    </div>
  );
}

async function loadProperties(input: UaeDiscoveryInput, demo: boolean) {
  return demo ? previewDiscovery(input) : uaeApi.discover(input);
}
