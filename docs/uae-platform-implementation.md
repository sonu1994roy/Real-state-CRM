# Dubai platform gap analysis and implementation plan

The Castle & Nest Properties LLC · RFP response and engineering plan · 25 December 2026

The audit started from repository revision `66aebc8`. The plan retains the existing Next.js public site, React CRM, NestJS API and PostgreSQL data model. A dedicated AED tenant and UAE entry points provide a pilot for Dubai inventory and advisory workflows.

## RFP coverage and branch targets

| RFP workstream | Existing code and gaps | Target for this branch | Launch work and acceptance |
| --- | --- | --- | --- |
| Corporate website | Next.js has catalogue, search, lead forms and SEO components. The default site has India-focused copy, INR prices and partial English, Hindi and Bengali copy. Several live client routes have no matching API. | Castle & Nest landing and catalogue in English and Arabic with right-to-left layouts, AED, structured filters, natural-language discovery and direct enquiry. | Client approves copy, imagery, notices and translations. Verify alternate-language metadata, mobile and keyboard use, and permit display on the public domain. |
| Central inventory | Prisma has `PropertyListing`, owner submissions, project and unit records, approval fields and booking locks. There is no UAE source identity, reconciliation or advertisement permit lifecycle. | Register sources, ingest normalized stock updates into existing listings, de-duplicate by source and external ID, discard older updates and hold material changes for review. Exclude stale, unavailable, unapproved and expired listings from Dubai search. | Secure developer and broker mandates, media and display rights. Verify provider sample feeds and external IDs. Pilot one developer source, one secondary-market source and one contracted supply source. |
| Real estate CRM | Nest persists leads, contacts, customer views, sales and rental workflows. `packages/api-client` maps several production calls to absent or different routes. The CRM defaults to mock mode. | Add a live Dubai workspace on existing lead, contact, task and viewing records. Scope the work by tenant and permission. | Decide the CRM system of record after a sandbox comparison. Pilot migration and reconciliation and prove portal and CRM event delivery in the selected tenant. |
| Buyer acquisition | Lead, task and visit records exist. Lead qualification, property matching and follow-up are mostly seeded or manual. | Capture intent, budget, bedrooms and area, rank available listings, derive a score with reasons, write an enquiry and follow-up task, and let an adviser review a viewing request. Use an optional model to extract search filters. | Evaluate English and Arabic request quality, approve lead assignment and channel rules, integrate calendar availability and verify reminders and handoff. |
| Investor intelligence | Contacts can have an investor role. No dedicated investor research evidence or opportunity workflow was found. | Track investor opportunities with approved source links, qualification, budget, investment thesis, listing association and review stages. Draft a reviewable AI brief from an approved organisation excerpt when the model is configured. | License investor data where applicable. Validate authorization and accuracy of data, human review and an investor sourcing pilot. Add contracted research source ingestion. |
| Management infrastructure | Existing dashboards, RBAC, audit table, templates and mock comms inbox. API email transport exists for authentication messages. | Dubai operational metrics, consent evidence, review and approval audit entries, and broker-triggered viewing confirmations over the buyer's requested email or WhatsApp channel. | Connect the client-owned WhatsApp Business account and email domain, confirm templates and delivery webhooks, implement the shared inbound inbox and suppression, complete governance review and operational monitoring. |

## Architecture and UAE controls

- Keep one seller inventory record per authorized source item. Store the authoritative update timestamp and a stable external key. Normalized delta feeds carry explicit withdrawals. Establish cross-source unit mapping during onboarding with a reconciliation queue for disagreements.
- Carry AED in minor units in CRM records, use annual rent on the Dubai catalogue, store viewing timestamps as UTC and present them in `Asia/Dubai`. Keep English and Arabic UI copy separate from listing translations so a third locale can use the same catalogue contract.
- Require authorized inventory, a reviewed Trakheesi advertisement permit, current availability and the supplied Madmoun QR before publishing Dubai stock. Compliance checks the permit against the advertiser, property and approved ad channel. Start with staff verification, then add approved provider validation when available. [DLD advertisement permit](https://dubailand.gov.ae/en/eservices/real-estate-ad-permit) · [DLD Madmoun announcement](https://dubailand.gov.ae/en/news-media/dubai-land-department-provides-madmoun-service-to-verify-validity-of-real-estate-ads-via-qr-codes/)
- Record the privacy notice version and requested contact purpose. Keep service and marketing permissions separate. Have the client's privacy owner confirm the applicable regime, lawful bases, retention, rights handling, subprocessors and transfer arrangements before launch. [UAE Government data protection overview](https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws)
- Apply marketing opt-in and suppression, and have the UAE compliance owner confirm approval, DNCR and channel rules for planned outreach. Meta business-initiated messages must follow template and permission requirements. [UAE Cabinet Resolution 56 of 2024](https://uaelegislation.gov.ae/en/legislations/2519/download) · [WhatsApp Business Messaging Policy](https://whatsappbusiness.com/policy/)
- Use the AI model to extract buyer preferences. Match against published inventory in the application and leave public query text out of CRM unless the buyer explicitly submits an enquiry. Review investor evidence before any outreach and keep sensitive due-diligence data in an approved access-controlled workflow. [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)

## CRM and inventory vendor evaluation

Use the existing CRM and database as the pilot system of record. Select a production CRM at the end of discovery. Score each option on local brokerage workflows and portal compatibility (30%), integration and export capability (25%), access and governance (20%), three-year cost (15%) and adoption and support (10%). Require a sample import and export, lead and listing synchronization in a sandbox, least-privilege access, and written data rights before scoring.

| Candidate | Fit and validation |
| --- | --- |
| Existing CRM | Highest reuse for owned website, matching and investor workflows. Confirm cost to close live API parity and portal support, and test role enforcement and exports. |
| PropSpace | Dubai brokerage candidate with vendor-stated Property Finder, portal and local document workflows. Confirm negotiated API access, export, data terms and SLA. [PropSpace Dubai CRM](https://www.propspace.com/real-estate-crm-dubai) |
| PF Expert | Evaluate when Property Finder is the principal lead channel. Confirm CRM ownership, portability and the interface for non-portal inventory. [Property Finder Enterprise API](https://api-docs.propertyfinder.net/enterprise-api/index.html) · [Partner onboarding](https://pfdn.propertyfinder.com/integration-guide) |
| Zoho CRM | Compare as a general CRM with documented APIs. Test Dubai field mappings, portal connector availability, privacy controls and the cost of custom workflows. [Zoho CRM V8 API](https://www.zoho.com/crm/developer/docs/api/v8/) |

Keep listing publication and lead sync directions explicit. Property Finder Enterprise credentials are for approved server-side uses. Bayut and dubizzle have an external CRM XML route for publishing authorized brokerage listings. Neither route establishes a right to import or republish market-wide stock. Evaluate signed developer or broker feeds for supply and a separate licensed market intelligence product for analytics. [Property Finder API terms](https://www.propertyfinder.com/ae/terms-and-conditions/?tab=terms-of-use) · [Bayut external CRM guide](https://support.bayut.com/hc/en-us/articles/18984946157714-Our-listings-are-posted-through-our-own-CRM-What-are-the-guidelines-for-posting-an-Off-plan-listing) · [Property Monitor](https://propertymonitor.com/about-us)

## Delivery sequence

| Phase | Timing | Deliverables and exit criteria |
| --- | --- | --- |
| Discovery and decisions | Weeks 1–2 | Confirm tenant data, baseline KPIs, data rights, CRM choice, owners, languages, stock sources, compliance review and vendor access dates. Sign off scope, architecture and acceptance criteria. |
| Dubai foundation | Weeks 3–6 | Configure the UAE tenant, establish bilingual brand and catalogue, validate listing data and review gates, and pilot enquiry routing with test accounts. |
| Buyer and investor pilots | Weeks 6–10 | Qualify leads, match properties, triage viewing requests, exercise investor evidence and stages, and run the bilingual AI evaluation with advisers. |
| Provider integration and governance | Weeks 9–15 | Map provider fields and ownership. Verify retried, delayed and duplicate events in sandbox. Reconcile CRM data, approve channel templates and test data request, suppression and incident workflows. |
| Release and handover | Weeks 15–20 | Run customer acceptance, accessibility checks, load tests, restore rehearsal, cutover and rollback rehearsal, training and operational handover. |

One lead implementation partner owns delivery, subcontractor coordination, integration testing, deployment, documentation and support. Castle & Nest provides a sponsor, product owner, brokerage approver and privacy owner. The client holds the production accounts and contracts. Track dependencies and signed decisions weekly.

## Commercial planning assumptions

Budgetary allowances in AED for Dubai, two languages, one CRM, up to three stock-source mappings and 15 internal users. Prices are provisional, exclude VAT, and require discovery and supplier quotations.

| Component | Planning range |
| --- | ---: |
| Minimum paid discovery engagement, included in implementation | AED 25,000–40,000 |
| UAE site, data and CRM foundation | AED 95,000–145,000 |
| Buyer acquisition and viewing workflows | AED 50,000–80,000 |
| Investor intelligence and pipeline | AED 35,000–60,000 |
| CRM, inventory and channel integration engineering | AED 55,000–95,000 |
| Launch, training and stabilization | AED 30,000–45,000 |
| **Total implementation estimate** | **AED 290,000–465,000** |

Allow AED 8,000–20,500 monthly for hosting and monitoring (2,000–5,000), AI use (500–3,000), message and email consumption (500–2,500), and support (5,000–10,000). Add contracted CRM seats, portal and licensed data fees, and provider setup fees quoted by suppliers. Reconfirm the allowance against volumes, SLAs, message rate cards and hosting region. [Meta pricing](https://whatsappbusiness.com/products/platform-pricing/)

## Run the branch

In local development, open `/en-ae?preview=1` or `/ar-ae?preview=1` to show the sample catalogue. The regular language routes can continue accepting live enquiries.

Set `NEXT_PUBLIC_SITE_MARKET=uae` in the web app environment to open the Dubai site at `/` with language pages at `/en-ae` and `/ar-ae`. Set `NEXT_PUBLIC_UAE_DEMO=true` for the fictional catalogue preview without enquiry capture. For the live UAE site, use `NEXT_PUBLIC_UAE_DEMO=false`, `NEXT_PUBLIC_API_URL` (or `NEXT_PUBLIC_API_BASE_URL`) ending in `/api/v1`, and `NEXT_PUBLIC_SITE_URL` for canonical links. The Dubai pages use the live UAE API independently of the legacy portal mock flag.

From the repository root, install with the declared pnpm version and build the shared packages. For a fresh development database, run `pnpm --filter @propcrm/api exec prisma db push` with the intended development `DATABASE_URL`. For an existing database matching the baseline schema, rehearse the additive upgrade on a copy using `pnpm --filter @propcrm/api exec prisma db execute --schema prisma/schema.prisma --file prisma/uae-platform.sql`. The SQL file is a one-time upgrade. Generate the client with `pnpm --filter @propcrm/api exec prisma generate`.

Set `UAE_TENANT_SLUG`, `UAE_ADMIN_EMAIL`, `UAE_ADMIN_PHONE` (international format) and `UAE_ADMIN_PASSWORD` in the API process environment, then run `pnpm --filter @propcrm/api exec tsx prisma/seed-uae.ts` to provision an empty Dubai tenant and its initial administrator. Optionally set `UAE_ADVISOR_EMAIL` to an active internal adviser in that tenant. Without a configured adviser, enquiries are available to tenant-wide staff in the advisory queue. Run the API and set the CRM environment to `VITE_USE_MOCK=false` and `VITE_API_URL` to the live API. Sign in and open **Dubai Workspace** in the sidebar or at `/crm/uae`.

Use `listings:read` for stock visibility, `listings:write` for feed submission and `listings:publish` for source management and publication. Assign buyer case permissions through `leads:read` and `leads:write`, and investor analyst permissions through `investors:read` and `investors:write`. Give service accounts only the scopes they need. Buyer access follows lead ownership and the existing data scopes.

### Normalized inventory connector contract

Register a source in the workspace with a reference to its signed mandate or licence. Transmit authenticated deltas to `POST /api/v1/crm/uae/sources/{code}/stock` with a JSON object whose `items` property is an array. Send at most 100 unique records per request within the API's JSON body size, and split large lists or media payloads into smaller batches. Use the provider's stable `externalId`, a UTC or offset-qualified `observedAt`, `status`, `transaction`, `propertyType`, title, community, description, bedrooms, bathrooms, `areaSqFt` and `priceAed`. Annualise rental prices upstream. English title, community and description are required. Use `titleAr`, `communityAr` and `descriptionAr` for approved translations.

For a public listing include `permitNumber`, `permitExpiresAt`, the DLD `madmounUrl`, the issued QR image URL `madmounQrUrl`, and any authorised photo URLs in `images`. Review permit evidence using **Approve and publish**. New records, material changes and status changes require review. Unavailable, expired or more than 72 hours out-of-date stock is suppressed by public search. A replay at the same observation time is ignored. Send an explicit `withdrawn` record when the item leaves the feed. Configure provider scheduling, outage alerting and cross-source reconciliation in the integration service when access is approved.

### Optional AI and confirmations

Set `OPENAI_API_KEY` and `UAE_OPENAI_MODEL` after approving the model provider and data handling. Buyer search supports structured and rule-based matching as a fallback. The model receives limited search text with common contact fields removed. Broker-submitted contact details and listing inventory stay in the application. Investor research assistance summarizes a staff-supplied approved excerpt. Staff review the draft before recording an opportunity.

For viewing confirmation email, configure `EMAIL_FROM` and the existing SMTP, Resend or authenticated email webhook transport. For WhatsApp configure the client-owned phone number ID, access token, Graph API version and approved English and Arabic utility templates. Each template must accept one body parameter for the Dubai appointment date and time. A broker confirms the viewing and explicitly sends the message. The CRM records the provider acceptance state by viewing slot. Staff reconcile an unconfirmed attempt in the provider first. Live delivery receipts and inbound channel handling belong to provider integration.
