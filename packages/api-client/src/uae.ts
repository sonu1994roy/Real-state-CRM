import type {
  UaeAnalyticsSummary,
  UaeBuyerMatchResult,
  UaeBuyerStage,
  UaeBuyers,
  UaeConnectorRun,
  UaeConnectorsOverview,
  UaeConversation,
  UaeConversationMessage,
  UaeConversations,
  UaeDiscoveryInput,
  UaeDiscoveryResult,
  UaeEnquiryInput,
  UaeEnquiryReceipt,
  UaeExternalCrmProvider,
  UaeFeedProvider,
  UaeInventory,
  UaeInventoryRow,
  UaeInventoryUpdateResult,
  UaeInvestor,
  UaeInvestorInput,
  UaeInvestorMatchResult,
  UaeInvestors,
  UaeInvestorUpdate,
  UaeMatchedListing,
  UaeSource,
  UaeSourceInput,
  UaeViewing,
  UaeViewingUpdate,
} from '@propcrm/types';

export function uaeRoutes(
  get: <T>(path: string) => Promise<T>,
  post: <T>(path: string, body: unknown) => Promise<T>,
  patch: <T>(path: string, body: unknown) => Promise<T>,
) {
  const staff = '/crm/uae/';
  return {
    discover: (input: UaeDiscoveryInput) =>
      post<UaeDiscoveryResult>('/public/uae/discovery', input),
    enquire: (input: UaeEnquiryInput) => post<UaeEnquiryReceipt>('/public/uae/enquiries', input),
    inventory: (page: number) => get<UaeInventory>(staff + 'inventory?page=' + page),
    registerSource: (source: UaeSourceInput) => post<UaeSource>(staff + 'sources', source),
    setSourceActive: (code: string, active: boolean) =>
      patch<UaeSource>(staff + 'sources/' + encodeURIComponent(code), { active }),
    syncStock: (code: string, items: unknown[]) =>
      post<UaeInventoryUpdateResult>(staff + 'sources/' + encodeURIComponent(code) + '/stock', {
        items,
      }),
    pullSourceFeed: (
      code: string,
      input: { provider: UaeFeedProvider; feedUrl?: string; items?: Record<string, unknown>[] },
    ) =>
      post<UaeInventoryUpdateResult & { provider: UaeFeedProvider; processed: number }>(
        staff + 'sources/' + encodeURIComponent(code) + '/pull',
        input,
      ),
    setPublication: (id: string, publish: boolean) =>
      patch<{ publishStatus: string }>(
        staff + 'inventory/' + encodeURIComponent(id) + '/publication',
        { publish },
      ),
    buyers: (page: number) => get<UaeBuyers>(staff + 'buyers?page=' + page),
    setBuyerStage: (id: string, stage: UaeBuyerStage, lostReason?: string) =>
      patch<{ stage: string }>(staff + 'buyers/' + encodeURIComponent(id) + '/stage', {
        stage,
        lostReason,
      }),
    aiMatchBuyer: (id: string) =>
      post<UaeBuyerMatchResult>(staff + 'buyers/' + encodeURIComponent(id) + '/ai-match', {}),
    syncBuyerCrm: (id: string, provider: UaeExternalCrmProvider) =>
      post<{ synced: boolean; provider: UaeExternalCrmProvider; mode: 'live' | 'sandbox'; reference: string }>(
        staff + 'buyers/' + encodeURIComponent(id) + '/sync-crm',
        { provider },
      ),
    updateViewing: (id: string, input: UaeViewingUpdate) =>
      patch<UaeViewing>(staff + 'viewings/' + encodeURIComponent(id), input),
    sendViewingConfirmation: (id: string) =>
      post<{ status: string }>(staff + 'viewings/' + encodeURIComponent(id) + '/confirmation', {}),
    conversations: (page: number) => get<UaeConversations>(staff + 'conversations?page=' + page),
    sendConversationMessage: (
      id: string,
      input: { body: string; channel?: 'whatsapp' | 'email' | 'internal'; useTemplate?: boolean },
    ) =>
      post<UaeConversationMessage>(
        staff + 'conversations/' + encodeURIComponent(id) + '/messages',
        input,
      ),
    setConversationHandoff: (
      id: string,
      input: { status: 'ai_active' | 'human_handoff' | 'closed'; assignedTo?: string },
    ) =>
      patch<{ id: string; status: string; assignedTo: string | null }>(
        staff + 'conversations/' + encodeURIComponent(id) + '/handoff',
        input,
      ),
    investors: (page: number) => get<UaeInvestors>(staff + 'investors?page=' + page),
    createInvestor: (input: UaeInvestorInput) => post<UaeInvestor>(staff + 'investors', input),
    investorBrief: (excerpt: string) =>
      post<{ brief: string; evidenceToVerify: string }>(staff + 'investors/brief', { excerpt }),
    updateInvestor: (id: string, input: UaeInvestorUpdate) =>
      patch<UaeInvestor>(staff + 'investors/' + encodeURIComponent(id), input),
    enrichInvestor: (id: string) =>
      post<UaeInvestorMatchResult>(
        staff + 'investors/' + encodeURIComponent(id) + '/enrich-match',
        {},
      ),
    connectors: () => get<UaeConnectorsOverview>(staff + 'connectors'),
    analytics: () => get<UaeAnalyticsSummary>(staff + 'analytics'),
  };
}

export function createMockUaeRoutes(): ReturnType<typeof uaeRoutes> {
  const sources: UaeSource[] = [
    {
      id: 'src_emaar_01',
      code: 'emaar-feed',
      name: 'Emaar Authorised Developer Feed',
      kind: 'developer',
      termsRef: 'DLD-DEV-2026-CN01',
      disabledAt: null,
      lastSyncAt: '2026-12-28T07:30:00.000Z',
    },
    {
      id: 'src_pf_02',
      code: 'property-finder-dxb',
      name: 'Property Finder Dubai API',
      kind: 'provider',
      termsRef: 'PF-UAE-8812',
      disabledAt: null,
      lastSyncAt: '2026-12-28T08:00:00.000Z',
    },
  ];

  const stock: UaeInventoryRow[] = [
    {
      id: 'DXB-INV-01',
      sourceId: 'src_emaar_01',
      externalId: 'EMR-MARINA-2401',
      title: 'Marina Promenade 2BR Waterfront Residence',
      titleAr: 'شقة مارينا بروميناد غرفتين مطلة على الماء',
      community: 'Dubai Marina',
      communityAr: 'دبي مارينا',
      description: 'Ready 2-bedroom residence with full marina terrace and Chiller-free AC.',
      descriptionAr: 'شقة جاهزة بغرفتي نوم مع شرفة واسعة مطلة على المارينا.',
      transaction: 'buy',
      propertyType: 'ready',
      priceAed: 2450000,
      bedrooms: 2,
      bathrooms: 2,
      areaSqFt: 1380,
      imageUrl: '/images/prop-worli-villa.png',
      permitNumber: '7119045210',
      permitExpiresAt: '2027-06-30T23:59:59.000Z',
      madmounUrl: 'https://dubailand.gov.ae/en/eservices/validate-permit/7119045210',
      madmounQrUrl: 'https://dubailand.gov.ae/qr/7119045210.png',
      sourceUpdatedAt: new Date().toISOString(),
      publishStatus: 'published',
      status: 'available',
    },
    {
      id: 'DXB-INV-02',
      sourceId: 'src_pf_02',
      externalId: 'PF-DT-8841',
      title: 'Burj Vista 3BR Downtown Corner Suite',
      titleAr: 'جناح برج فيستا 3 غرف وسط مدينة دبي',
      community: 'Downtown Dubai',
      communityAr: 'وسط مدينة دبي',
      description: 'Off-plan luxury corner residence steps from Dubai Mall.',
      descriptionAr: 'شقة فاخرة على الخريطة قرب دبي مول.',
      transaction: 'buy',
      propertyType: 'off_plan',
      priceAed: 4200000,
      bedrooms: 3,
      bathrooms: 4,
      areaSqFt: 1940,
      imageUrl: '/images/prop-facade-tower.png',
      permitNumber: '7119088412',
      permitExpiresAt: '2027-03-15T23:59:59.000Z',
      madmounUrl: 'https://dubailand.gov.ae/en/eservices/validate-permit/7119088412',
      madmounQrUrl: 'https://dubailand.gov.ae/qr/7119088412.png',
      sourceUpdatedAt: new Date().toISOString(),
      publishStatus: 'published',
      status: 'available',
    },
    {
      id: 'DXB-INV-03',
      sourceId: 'src_pf_02',
      externalId: 'PF-HILLS-312',
      title: 'Maple at Dubai Hills 2BR Annual Lease',
      titleAr: 'شقة دبي هيلز للإيجار السنوي',
      community: 'Dubai Hills Estate',
      communityAr: 'دبي هيلز استيت',
      description: 'Ready bright residence overlooking the central park for annual rental.',
      descriptionAr: 'شقة جاهزة مطلة على الحديقة المركزية للإيجار السنوي.',
      transaction: 'rent',
      propertyType: 'ready',
      priceAed: 165000,
      bedrooms: 2,
      bathrooms: 2,
      areaSqFt: 1240,
      imageUrl: '/images/prop-interior-stone.png',
      permitNumber: '7120003120',
      permitExpiresAt: '2027-01-04T23:59:59.000Z',
      madmounUrl: 'https://dubailand.gov.ae/en/eservices/validate-permit/7120003120',
      madmounQrUrl: 'https://dubailand.gov.ae/qr/7120003120.png',
      sourceUpdatedAt: new Date().toISOString(),
      publishStatus: 'published',
      status: 'available',
    },
  ];

  const buyers: UaeBuyers['rows'] = [
    {
      id: 'DXB-BYR-01',
      requirements: {
        transaction: 'buy',
        propertyType: 'ready',
        community: 'Dubai Marina',
        bedrooms: 2,
        maxPriceAed: 2600000,
      },
      contactChannel: 'whatsapp',
      noticeVersion: 'uae-buyer-enquiry-v1',
      consentAt: '2026-12-28T07:15:00.000Z',
      scoreReasons: ['Budget supplied', 'Community supplied', 'Viewing requested'],
      lead: {
        name: 'Tariq Al-Mansoor',
        phone: '+971504419820',
        email: 'tariq.mansoor@example.ae',
        projectName: 'Marina Promenade 2BR Waterfront Residence',
        stage: 'qualified',
        score: 'hot',
        scorePoints: 85,
        ownerName: 'Priya Nair',
        nextFollowUpAt: '2026-12-28T14:00:00.000Z',
        lostReason: null,
        siteVisits: [
          {
            id: 'VST-DXB-01',
            status: 'scheduled',
            scheduledAt: '2026-12-30T11:00:00.000Z',
            agentName: 'Priya Nair',
          },
        ],
      },
    },
  ];

  const conversations: UaeConversation[] = [
    {
      id: 'CONV-DXB-01',
      leadId: 'LD-DXB-01',
      phone: '+971504419820',
      customerName: 'Tariq Al-Mansoor',
      locale: 'en',
      channel: 'whatsapp',
      status: 'ai_active',
      aiScore: 88,
      intentSummary: 'BUY · Dubai Marina · 2 BR · <= AED 2,600,000',
      assignedTo: 'Priya Nair',
      lastInboundAt: new Date(Date.now() - 40 * 60_000).toISOString(),
      windowExpiresAt: new Date(Date.now() + 23 * 60 * 60_000).toISOString(),
      windowOpen24h: true,
      optedOutAt: null,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: 'MSG-01',
          sender: 'buyer',
          body: 'Hi, looking for a ready 2BR in Dubai Marina under AED 2.6M.',
          channel: 'whatsapp',
          providerMessageId: 'wamid.mock.1',
          createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
        },
        {
          id: 'MSG-02',
          sender: 'ai_agent',
          body: 'Hello Tariq Al-Mansoor, top verified match: 1) Marina Promenade 2BR Waterfront Residence (Dubai Marina) — AED 2,450,000. Reply with a viewing time (Dubai GST).',
          channel: 'whatsapp',
          providerMessageId: 'wamid.mock.2',
          createdAt: new Date(Date.now() - 39 * 60_000).toISOString(),
        },
      ],
    },
  ];

  const investors: UaeInvestor[] = [
    {
      id: 'INV-DXB-01',
      investorName: 'Al Noor Capital Real Estate Fund',
      evidenceUrl: 'https://www.difc.ae/public-register',
      mandate: 'Targeting prime ready & off-plan residential units in Dubai Marina and Downtown Dubai up to AED 5,000,000.',
      budgetAed: 5000000,
      horizonMonths: 36,
      listingId: 'DXB-INV-01',
      stage: 'qualified',
      score: 100,
      updatedAt: '2026-12-28T07:45:00.000Z',
    },
  ];

  const runs: UaeConnectorRun[] = [
    {
      id: 'RUN-01',
      connectorCode: 'property_finder',
      direction: 'inbound_inventory',
      status: 'success',
      summary: 'Synced 2 DLD-verified listings from Property Finder API',
      recordsCount: 2,
      triggeredBy: 'scheduler',
      createdAt: '2026-12-28T08:00:00.000Z',
    },
  ];

  const matchStock = (tx?: 'buy' | 'rent', community?: string, maxPriceAed?: number): UaeMatchedListing[] =>
    stock
      .filter((s) => (!tx || s.transaction === tx) && (!maxPriceAed || s.priceAed <= maxPriceAed))
      .map((s) => ({
        ...s,
        fitScore: community && s.community.toLowerCase().includes(community.toLowerCase()) ? 95 : 78,
        matchReasons: [
          `Matches ${s.transaction.toUpperCase()} mandate`,
          community && s.community.toLowerCase().includes(community.toLowerCase())
            ? `Located in ${s.community}`
            : `Verified ${s.community} inventory`,
        ],
      }))
      .slice(0, 3);

  return {
    discover: async (input) => ({
      items: stock.filter(
        (s) =>
          (!input.transaction || s.transaction === input.transaction) &&
          (!input.community || s.community.toLowerCase().includes(input.community.toLowerCase())),
      ),
      filters: input,
      total: stock.length,
      page: input.page ?? 1,
      pageSize: 12,
      interpretation: input.query ? 'rules' : 'filters',
    }),
    enquire: async () => ({
      reference: `DXB-${Date.now().toString().slice(-6)}`,
      receivedAt: new Date().toISOString(),
    }),
    inventory: async (page) => ({
      sources: [...sources],
      rows: [...stock],
      total: stock.length,
      publicTotal: stock.filter((s) => s.publishStatus === 'published').length,
      page,
      pageSize: 30,
    }),
    registerSource: async (src) => {
      const created: UaeSource = {
        id: `src_${Date.now()}`,
        ...src,
        disabledAt: null,
        lastSyncAt: null,
      };
      sources.unshift(created);
      return created;
    },
    setSourceActive: async (code, active) => {
      const target = sources.find((s) => s.code === code) ?? sources[0]!;
      target.disabledAt = active ? null : new Date().toISOString();
      return { ...target };
    },
    syncStock: async () => ({ created: 1, updated: 0, ignored: 0 }),
    pullSourceFeed: async (code, input) => {
      runs.unshift({
        id: `RUN-${Date.now()}`,
        connectorCode: input.provider,
        direction: 'inbound_inventory',
        status: 'success',
        summary: `Source ${code} (${input.provider}): pulled ${input.items?.length ?? 1} normalized record(s)`,
        recordsCount: input.items?.length ?? 1,
        triggeredBy: 'admin@apexhorizon.in',
        createdAt: new Date().toISOString(),
      });
      return { created: 0, updated: 1, ignored: 0, provider: input.provider, processed: input.items?.length ?? 1 };
    },
    setPublication: async (id, publish) => {
      const row = stock.find((s) => s.id === id);
      if (row) row.publishStatus = publish ? 'published' : 'unpublished';
      return { publishStatus: publish ? 'published' : 'unpublished' };
    },
    buyers: async (page) => ({
      rows: [...buyers],
      total: buyers.length,
      open: buyers.filter((b) => b.lead.stage !== 'lost').length,
      viewingRequests: 1,
      page,
      pageSize: 30,
    }),
    setBuyerStage: async (id, stage, lostReason) => {
      const row = buyers.find((b) => b.id === id);
      if (row) {
        row.lead.stage = stage;
        row.lead.lostReason = lostReason ?? null;
      }
      return { stage };
    },
    aiMatchBuyer: async (id) => {
      const b = buyers.find((x) => x.id === id) ?? buyers[0]!;
      const matches = matchStock(b.requirements.transaction, b.requirements.community, b.requirements.maxPriceAed);
      return {
        buyerId: id,
        aiScore: 91,
        intentSummary: 'BUY · Dubai Marina · 2 BR · <= AED 2,600,000',
        matches,
        suggestedReply: `Hello ${b.lead.name}, we matched ${matches.length} DLD-verified properties starting at AED ${matches[0]?.priceAed.toLocaleString('en-AE') ?? '2,450,000'}.`,
      };
    },
    syncBuyerCrm: async (id, provider) => {
      runs.unshift({
        id: `RUN-${Date.now()}`,
        connectorCode: provider,
        direction: 'outbound_crm',
        status: 'success',
        summary: `Synced buyer ${id} to ${provider} (sandbox)`,
        recordsCount: 1,
        triggeredBy: 'admin@apexhorizon.in',
        createdAt: new Date().toISOString(),
      });
      return { synced: true, provider, mode: 'sandbox', reference: `DXB-${id}` };
    },
    updateViewing: async (id, input) => {
      for (const b of buyers) {
        const v = b.lead.siteVisits.find((s) => s.id === id);
        if (v) {
          v.status = input.status;
          if (input.scheduledAt) v.scheduledAt = input.scheduledAt;
          return { ...v };
        }
      }
      return { id, status: input.status, scheduledAt: new Date().toISOString(), agentName: 'Priya Nair' };
    },
    sendViewingConfirmation: async () => ({ status: 'accepted' }),
    conversations: async (page) => ({
      rows: [...conversations],
      total: conversations.length,
      page,
      pageSize: 20,
      aiActiveCount: conversations.filter((c) => c.status === 'ai_active').length,
      handoffCount: conversations.filter((c) => c.status === 'human_handoff').length,
      windowOpenCount: conversations.filter((c) => c.windowOpen24h).length,
    }),
    sendConversationMessage: async (id, input) => {
      const conv = conversations.find((c) => c.id === id) ?? conversations[0]!;
      const msg: UaeConversationMessage = {
        id: `MSG-${Date.now()}`,
        sender: 'adviser',
        body: input.body,
        channel: input.channel ?? 'whatsapp',
        providerMessageId: `wamid.out.${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      conv.messages.push(msg);
      conv.status = input.channel === 'internal' ? conv.status : 'human_handoff';
      return msg;
    },
    setConversationHandoff: async (id, input) => {
      const conv = conversations.find((c) => c.id === id) ?? conversations[0]!;
      conv.status = input.status;
      if (input.assignedTo) conv.assignedTo = input.assignedTo;
      return { id: conv.id, status: conv.status, assignedTo: conv.assignedTo };
    },
    investors: async (page) => ({
      rows: [...investors],
      stages: { qualified: investors.length },
      total: investors.length,
      page,
      pageSize: 30,
    }),
    createInvestor: async (input) => {
      const created: UaeInvestor = {
        id: `INV-DXB-${100 + investors.length}`,
        investorName: input.investorName,
        evidenceUrl: input.evidenceUrl,
        mandate: input.mandate,
        budgetAed: input.budgetAed ?? null,
        horizonMonths: input.horizonMonths ?? null,
        listingId: input.listingId ?? null,
        stage: 'research',
        score: 80,
        updatedAt: new Date().toISOString(),
      };
      investors.unshift(created);
      return created;
    },
    investorBrief: async (excerpt) => ({
      brief: `Organisational investment focus summarized from verified research (${excerpt.slice(0, 60)}...).`,
      evidenceToVerify: 'Confirm DLD RERA project escrow and signed buyer mandate.',
    }),
    updateInvestor: async (id, input) => {
      const idx = investors.findIndex((i) => i.id === id);
      const next: UaeInvestor = {
        id,
        investorName: input.investorName,
        evidenceUrl: input.evidenceUrl,
        mandate: input.mandate,
        budgetAed: input.budgetAed ?? null,
        horizonMonths: input.horizonMonths ?? null,
        listingId: input.listingId ?? null,
        stage: input.stage,
        score: 95,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) investors[idx] = next;
      return next;
    },
    enrichInvestor: async (id) => {
      const inv = investors.find((i) => i.id === id) ?? investors[0]!;
      return {
        investorId: inv.id,
        score: 96,
        diligenceChecklist: [
          'Verified organisational evidence URL recorded',
          `AED ${(inv.budgetAed ?? 5000000).toLocaleString('en-AE')} capital envelope confirmed`,
          '2 DLD-verified sale opportunities matched',
        ],
        matches: matchStock('buy', 'Dubai Marina', inv.budgetAed ?? 5000000),
      };
    },
    connectors: async () => ({
      connectors: [
        {
          code: 'property_finder',
          name: 'Property Finder XML/JSON Adapter',
          category: 'inventory_feed',
          configured: true,
          mode: 'live',
          details: 'Normalizes Trakheesi permit & Madmoun QR payloads.',
        },
        {
          code: 'bayut',
          name: 'Bayut / Dubizzle Feed Adapter',
          category: 'inventory_feed',
          configured: true,
          mode: 'live',
          details: 'Maps Bayut/Dubizzle sale & yearly AED rental listings.',
        },
        {
          code: 'propspace',
          name: 'External UAE CRM Bridge (PropSpace / HubSpot)',
          category: 'crm_sync',
          configured: false,
          mode: 'sandbox',
          details: 'Sandbox audit logging active; configure webhook for live push.',
        },
      ],
      runs: [...runs],
    }),
    analytics: async () => ({
      publishedStockCount: stock.filter((s) => s.publishStatus === 'published').length,
      totalStockCount: stock.length,
      expiringPermitsSoonCount: 1,
      buyersTotal: buyers.length,
      buyersHotCount: buyers.filter((b) => b.lead.score === 'hot').length,
      buyersWarmCount: 0,
      buyersColdCount: 0,
      avgBuyerScore: 85,
      requestedViewingsCount: 0,
      scheduledViewingsCount: 1,
      investorOpportunitiesCount: investors.length,
      investorMandateTotalAed: investors.reduce((s, i) => s + (i.budgetAed ?? 0), 0),
      aiActiveConversationsCount: conversations.filter((c) => c.status === 'ai_active').length,
      humanHandoffConversationsCount: conversations.filter((c) => c.status === 'human_handoff').length,
      openWhatsappWindowCount: conversations.filter((c) => c.windowOpen24h).length,
      recentSyncRunsCount: runs.length,
    }),
  };
}
