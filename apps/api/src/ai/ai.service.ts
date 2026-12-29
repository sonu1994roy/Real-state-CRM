import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthenticatedActor } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.service';
import { parseBuyerPreferences, UaeDiscoveryInterpreter } from '../uae/uae-discovery';
import type {
  CreateAiKnowledgeDto,
  PublicAiDiscoverDto,
  ReviewAiApprovalDto,
  UpdateAiAgentDto,
} from './ai.dto';

function encryptionKey(): Buffer {
  const raw =
    process.env.AI_ENCRYPTION_KEY ||
    process.env.JWT_ACCESS_SECRET ||
    'propcrm-local-dev-ai-vault-key';
  return createHash('sha256').update(raw).digest();
}

export function encryptCredential(plaintext: string): { encrypted: string; masked: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const clean = plaintext.trim();
  const masked =
    clean.length > 8
      ? `${clean.slice(0, 4)}••••${clean.slice(-4)}`
      : `••••${clean.slice(-2)}`;
  return {
    encrypted: `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`,
    masked,
  };
}

const DEFAULT_AGENTS = [
  {
    agentKey: 'buyer_acquisition',
    name: 'AI Buyer Acquisition Agent',
    description:
      'Qualifies incoming multi-channel buyer enquiries, collects budget/community/status constraints, matches live stock, and schedules viewings.',
    provider: 'openai',
    modelName: 'gpt-4.1-mini',
    systemPrompt:
      'Qualify residential and commercial buyers professionally, respect RERA/DLD disclosure accuracy, never invent prices or yields, and escalate hot viewings to a senior advisor.',
    temperature: 0.25,
    maxTokens: 1200,
    monthlyBudgetUsd: 350,
    requireHumanApproval: true,
    allowedPermissions: ['leads:read', 'leads:write', 'listings:read'],
  },
  {
    agentKey: 'investor_intelligence',
    name: 'AI Investor Intelligence Agent',
    description:
      'Profiles family offices & yield investors, separates verified facts from AI estimates, benchmarks yields, and prioritizes investment mandates.',
    provider: 'openai',
    modelName: 'gpt-4.1',
    systemPrompt:
      'Analyze investor mandates objectively. Always label DLD/contracted facts separately from AI yield projections and highlight diligence checks.',
    temperature: 0.2,
    maxTokens: 1800,
    monthlyBudgetUsd: 400,
    requireHumanApproval: true,
    allowedPermissions: ['investors:read', 'investors:write', 'listings:read'],
  },
  {
    agentKey: 'property_discovery',
    name: 'AI Property Discovery Concierge',
    description:
      'Powers natural-language search, explainable property matching, and amenity/lifestyle recommendations on the public website and CRM.',
    provider: 'openai',
    modelName: 'gpt-4.1-mini',
    systemPrompt:
      'Translate natural language buyer searches into structured inventory queries across active published stock only, explaining why each match fits.',
    temperature: 0.2,
    maxTokens: 900,
    monthlyBudgetUsd: 300,
    requireHumanApproval: false,
    allowedPermissions: ['listings:read'],
  },
  {
    agentKey: 'lead_scoring',
    name: 'AI Lead Scoring & Routing Engine',
    description:
      'Predicts conversion probability, classifies buyer vs investor intent, suggests best-fit advisors, and flags duplicate CRM records.',
    provider: 'local_heuristic',
    modelName: 'propcrm-scoring-v2',
    systemPrompt:
      'Score leads transparently using budget verification, timeline urgency, source conversion weight, and interaction velocity.',
    temperature: 0.1,
    maxTokens: 600,
    monthlyBudgetUsd: 100,
    requireHumanApproval: false,
    allowedPermissions: ['leads:read'],
  },
  {
    agentKey: 'conversation_copilot',
    name: 'WhatsApp & Omnichannel Conversation Copilot',
    description:
      'Drafts bilingual EN/AR replies inside the 24-hour Meta service window, enforces STOP opt-outs, and triggers human handoff.',
    provider: 'openai',
    modelName: 'gpt-4.1-mini',
    systemPrompt:
      'Draft concise, respectful bilingual replies tailored to WhatsApp, Website Chat, and Email while enforcing approved template rules outside 24 hours.',
    temperature: 0.3,
    maxTokens: 800,
    monthlyBudgetUsd: 250,
    requireHumanApproval: true,
    allowedPermissions: ['inbox:read', 'leads:read'],
  },
] as const;

@Injectable()
export class AiPlatformService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly interpreter: UaeDiscoveryInterpreter,
  ) {}

  async ensureDefaults(tenantId: string) {
    const existing = await this.prisma.aiAgentConfig.count({ where: { tenantId } });
    if (existing === 0) {
      await this.prisma.aiAgentConfig.createMany({
        data: DEFAULT_AGENTS.map((agent) => ({
          tenantId,
          agentKey: agent.agentKey,
          name: agent.name,
          description: agent.description,
          enabled: true,
          provider: agent.provider,
          modelName: agent.modelName,
          systemPrompt: agent.systemPrompt,
          temperature: agent.temperature,
          maxTokens: agent.maxTokens,
          monthlyBudgetUsd: agent.monthlyBudgetUsd,
          requireHumanApproval: agent.requireHumanApproval,
          routingRuleJson: { fallbackToDeterministic: true },
          allowedPermissions: [...agent.allowedPermissions],
        })),
      });

      await this.prisma.aiKnowledgeSource.createMany({
        data: [
          {
            tenantId,
            agentKey: 'property_discovery',
            title: 'Active Published Property Catalogue & Locality Index',
            sourceType: 'inventory_catalog',
            contentExcerpt:
              'Verified active residential, off-plan, rental, and commercial listings synced from approved developers and mandates.',
            active: true,
            lastIndexedAt: new Date(),
          },
          {
            tenantId,
            agentKey: 'buyer_acquisition',
            title: 'Dubai RERA / Madmoun Disclosure & Viewing SLA Policy',
            sourceType: 'policy_doc',
            contentExcerpt:
              'Every marketed Dubai unit requires active Trakheesi/Madmoun verification and advisor confirmation before physical site viewing.',
            active: true,
            lastIndexedAt: new Date(),
          },
          {
            tenantId,
            agentKey: 'investor_intelligence',
            title: 'UAE Rental Yield & Cap-Rate Benchmark Guide',
            sourceType: 'market_guide',
            contentExcerpt:
              'Waterfront apartments in Dubai Marina and Business Bay average 6.2%-7.4% gross yield; luxury villas average 4.8%-5.6%.',
            active: true,
            lastIndexedAt: new Date(),
          },
        ],
      });

      await this.prisma.aiEvaluationApproval.create({
        data: {
          tenantId,
          agentKey: 'investor_intelligence',
          targetType: 'investor_brief',
          targetId: 'inv_pending_review',
          title: 'Approve Yield Comparison Brief for Gulf Crescent Family Office',
          proposedPayloadJson: {
            projectedGrossYieldPct: 6.8,
            recommendedCommunity: 'Dubai Marina',
            note: 'Verified DLD transaction benchmark attached; AI projection requires advisor sign-off.',
          },
          confidenceScore: 88.5,
          status: 'pending',
        },
      });
    }
  }

  async listAgents(actor: AuthenticatedActor) {
    await this.ensureDefaults(actor.tenantId);
    const rows = await this.prisma.aiAgentConfig.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { agentKey: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      agentKey: r.agentKey,
      name: r.name,
      description: r.description,
      enabled: r.enabled,
      provider: r.provider,
      modelName: r.modelName,
      hasApiKey: Boolean(r.encryptedApiKey),
      maskedApiKey: r.maskedApiKey,
      systemPrompt: r.systemPrompt,
      temperature: r.temperature,
      maxTokens: r.maxTokens,
      monthlyBudgetUsd: r.monthlyBudgetUsd,
      requireHumanApproval: r.requireHumanApproval,
      routingRule: (r.routingRuleJson ?? {}) as Record<string, unknown>,
      allowedPermissions: r.allowedPermissions,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async updateAgent(actor: AuthenticatedActor, agentKey: string, input: UpdateAiAgentDto) {
    await this.ensureDefaults(actor.tenantId);
    const existing = await this.prisma.aiAgentConfig.findUnique({
      where: { tenantId_agentKey: { tenantId: actor.tenantId, agentKey } },
    });
    if (!existing) throw new NotFoundException('AI agent configuration not found');

    let credentialPatch: { encryptedApiKey?: string | null; maskedApiKey?: string | null } = {};
    if (input.clearApiKey) {
      credentialPatch = { encryptedApiKey: null, maskedApiKey: null };
    } else if (input.apiKey && input.apiKey.trim().length > 0) {
      const { encrypted, masked } = encryptCredential(input.apiKey.trim());
      credentialPatch = { encryptedApiKey: encrypted, maskedApiKey: masked };
    }

    const updated = await this.prisma.aiAgentConfig.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.description !== undefined && { description: input.description.trim() }),
        ...(input.enabled !== undefined && { enabled: input.enabled }),
        ...(input.provider !== undefined && { provider: input.provider }),
        ...(input.modelName !== undefined && { modelName: input.modelName.trim() }),
        ...(input.systemPrompt !== undefined && { systemPrompt: input.systemPrompt.trim() }),
        ...(input.temperature !== undefined && { temperature: input.temperature }),
        ...(input.maxTokens !== undefined && { maxTokens: input.maxTokens }),
        ...(input.monthlyBudgetUsd !== undefined && { monthlyBudgetUsd: input.monthlyBudgetUsd }),
        ...(input.requireHumanApproval !== undefined && {
          requireHumanApproval: input.requireHumanApproval,
        }),
        ...(input.routingRule !== undefined && {
          routingRuleJson: input.routingRule as Prisma.InputJsonValue,
        }),
        ...(input.allowedPermissions !== undefined && {
          allowedPermissions: input.allowedPermissions,
        }),
        ...credentialPatch,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: 'Update AI agent configuration',
        entity: updated.id,
        details: `${updated.agentKey} · provider=${updated.provider} model=${updated.modelName}${input.apiKey ? ' (credential rotated)' : ''}`,
      },
    });

    return {
      id: updated.id,
      agentKey: updated.agentKey,
      name: updated.name,
      description: updated.description,
      enabled: updated.enabled,
      provider: updated.provider,
      modelName: updated.modelName,
      hasApiKey: Boolean(updated.encryptedApiKey),
      maskedApiKey: updated.maskedApiKey,
      systemPrompt: updated.systemPrompt,
      temperature: updated.temperature,
      maxTokens: updated.maxTokens,
      monthlyBudgetUsd: updated.monthlyBudgetUsd,
      requireHumanApproval: updated.requireHumanApproval,
      routingRule: (updated.routingRuleJson ?? {}) as Record<string, unknown>,
      allowedPermissions: updated.allowedPermissions,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async getCommandCenter(actor: AuthenticatedActor) {
    await this.ensureDefaults(actor.tenantId);
    const [agents, conversations, qualifiedLeads, investors, pendingApprovals, usageLogs] =
      await Promise.all([
        this.prisma.aiAgentConfig.findMany({ where: { tenantId: actor.tenantId } }),
        this.prisma.uaeConversation.count({ where: { tenantId: actor.tenantId } }),
        this.prisma.lead.count({
          where: { tenantId: actor.tenantId, deletedAt: null, scorePoints: { gte: 70 } },
        }),
        this.prisma.investorOpportunity.count({ where: { tenantId: actor.tenantId } }),
        this.prisma.aiEvaluationApproval.count({
          where: { tenantId: actor.tenantId, status: 'pending' },
        }),
        this.prisma.aiUsageLog.findMany({
          where: { tenantId: actor.tenantId },
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
      ]);

    const activeAgents = agents.filter((a) => a.enabled).length;
    const totalTokensUsed = usageLogs.reduce(
      (sum, log) => sum + log.promptTokens + log.completionTokens,
      0,
    );
    const estimatedCostUsd =
      Math.round(usageLogs.reduce((sum, log) => sum + log.estimatedCostUsd, 0) * 100) / 100;
    const monthlyBudgetUsd = agents.reduce((sum, a) => sum + a.monthlyBudgetUsd, 0);
    const successCount = usageLogs.filter((l) => l.status === 'success' || l.status === 'fallback').length;
    const successRatePct = usageLogs.length
      ? Math.round((successCount / usageLogs.length) * 1000) / 10
      : 100;

    return {
      activeAgents,
      totalAgents: agents.length,
      totalConversations: conversations,
      qualifiedLeads,
      automatedFollowUps: usageLogs.filter((l) => l.agentKey === 'conversation_copilot').length,
      propertyMatchesCount: usageLogs.filter((l) => l.agentKey === 'property_discovery' || l.agentKey === 'buyer_acquisition').length,
      investorOpportunitiesCount: investors,
      pendingHumanApprovals: pendingApprovals,
      successRatePct,
      totalTokensUsed,
      estimatedCostUsd,
      monthlyBudgetUsd,
    };
  }

  async listKnowledge(actor: AuthenticatedActor) {
    await this.ensureDefaults(actor.tenantId);
    const rows = await this.prisma.aiKnowledgeSource.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((k) => ({
      id: k.id,
      agentKey: k.agentKey,
      title: k.title,
      sourceType: k.sourceType,
      contentExcerpt: k.contentExcerpt,
      sourceUrl: k.sourceUrl,
      active: k.active,
      lastIndexedAt: k.lastIndexedAt?.toISOString() ?? null,
    }));
  }

  async createKnowledge(actor: AuthenticatedActor, input: CreateAiKnowledgeDto) {
    const created = await this.prisma.aiKnowledgeSource.create({
      data: {
        tenantId: actor.tenantId,
        agentKey: input.agentKey,
        title: input.title.trim(),
        sourceType: input.sourceType,
        contentExcerpt: input.contentExcerpt.trim(),
        sourceUrl: input.sourceUrl?.trim() ?? null,
        active: true,
        lastIndexedAt: new Date(),
      },
    });
    return {
      id: created.id,
      agentKey: created.agentKey,
      title: created.title,
      sourceType: created.sourceType,
      contentExcerpt: created.contentExcerpt,
      sourceUrl: created.sourceUrl,
      active: created.active,
      lastIndexedAt: created.lastIndexedAt?.toISOString() ?? null,
    };
  }

  async listUsage(actor: AuthenticatedActor) {
    await this.ensureDefaults(actor.tenantId);
    const rows = await this.prisma.aiUsageLog.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
    }));
  }

  async listApprovals(actor: AuthenticatedActor) {
    await this.ensureDefaults(actor.tenantId);
    const rows = await this.prisma.aiEvaluationApproval.findMany({
      where: { tenantId: actor.tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((a) => ({
      id: a.id,
      agentKey: a.agentKey,
      targetType: a.targetType,
      targetId: a.targetId,
      title: a.title,
      proposedPayload: (a.proposedPayloadJson ?? {}) as Record<string, unknown>,
      confidenceScore: a.confidenceScore,
      status: a.status,
      reviewedBy: a.reviewedBy,
      reviewedNote: a.reviewedNote,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  async reviewApproval(actor: AuthenticatedActor, id: string, input: ReviewAiApprovalDto) {
    const existing = await this.prisma.aiEvaluationApproval.findFirst({
      where: { id, tenantId: actor.tenantId },
    });
    if (!existing) throw new NotFoundException('Approval item not found');
    const updated = await this.prisma.aiEvaluationApproval.update({
      where: { id },
      data: {
        status: input.status,
        reviewedBy: actor.name,
        reviewedNote: input.reviewedNote?.trim() ?? null,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        tenantId: actor.tenantId,
        actor: actor.name,
        action: `AI approval ${input.status}`,
        entity: id,
        details: existing.title,
      },
    });
    return {
      id: updated.id,
      agentKey: updated.agentKey,
      targetType: updated.targetType,
      targetId: updated.targetId,
      title: updated.title,
      proposedPayload: (updated.proposedPayloadJson ?? {}) as Record<string, unknown>,
      confidenceScore: updated.confidenceScore,
      status: updated.status,
      reviewedBy: updated.reviewedBy,
      reviewedNote: updated.reviewedNote,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async getLeadScoringInsights(actor: AuthenticatedActor) {
    const leads = await this.prisma.lead.findMany({
      where: { tenantId: actor.tenantId, deletedAt: null },
      orderBy: [{ scorePoints: 'desc' }, { updatedAt: 'desc' }],
      take: 100,
    });

    const byPhone = new Map<string, { id: string; name: string }[]>();
    for (const l of leads) {
      const normalized = l.phone.replace(/\D/g, '').slice(-9);
      if (!normalized) continue;
      const list = byPhone.get(normalized) ?? [];
      list.push({ id: l.id, name: l.name });
      byPhone.set(normalized, list);
    }

    return leads.map((lead) => {
      const normPhone = lead.phone.replace(/\D/g, '').slice(-9);
      const duplicates = (byPhone.get(normPhone) ?? [])
        .filter((other) => other.id !== lead.id)
        .map((other) => ({ ...other, reason: 'Matching phone digits' }));

      const isInvestor =
        lead.pipeline.toLowerCase().includes('invest') ||
        lead.budgetMinor >= 5000000n * 100n;
      const intentClassification = isInvestor
        ? 'yield_investor'
        : lead.scorePoints >= 75
          ? 'high_intent_end_user'
          : lead.pipeline === 'rental'
            ? 'relocation_corporate'
            : 'early_browser';

      const stageWeight =
        lead.stage === 'negotiation'
          ? 84
          : lead.stage === 'site_visit'
            ? 68
            : lead.stage === 'qualified'
              ? 55
              : lead.stage === 'booked'
                ? 96
                : lead.stage === 'lost'
                  ? 4
                  : 28;
      const conversionProbabilityPct = Math.min(
        98,
        Math.round(stageWeight * 0.65 + lead.scorePoints * 0.35),
      );

      return {
        leadId: lead.id,
        leadName: lead.name,
        source: lead.source,
        stage: lead.stage,
        scorePoints: lead.scorePoints,
        intentClassification,
        conversionProbabilityPct,
        recommendedAction:
          duplicates.length > 0
            ? 'Merge duplicate contact before next outreach'
            : conversionProbabilityPct >= 70
              ? 'Send 360° tour link + propose viewing slot within 4h'
              : 'Run AI preference match & automated drip follow-up',
        suggestedAssignee: lead.ownerName,
        duplicateCandidates: duplicates,
      };
    });
  }

  async publicDiscover(input: PublicAiDiscoverDto) {
    const started = Date.now();
    const tenant = input.tenantSlug
      ? await this.prisma.tenant.findUnique({ where: { slug: input.tenantSlug } })
      : await this.prisma.tenant.findFirst({
          where: process.env.UAE_TENANT_SLUG
            ? { slug: process.env.UAE_TENANT_SLUG }
            : undefined,
          orderBy: { createdAt: 'asc' },
        });
    if (!tenant) {
      return { interpretedFilters: {}, summary: 'No active market catalogue configured.', matches: [] };
    }

    const listings = await this.prisma.propertyListing.findMany({
      where: {
        tenantId: tenant.id,
        deletedAt: null,
        publishStatus: 'published',
        status: 'available',
      },
      include: { mediaAssets: { where: { published: true }, orderBy: { displayOrder: 'asc' } } },
      take: 40,
    });

    const knownCommunities = Array.from(
      new Set([
        'Dubai Marina',
        'Downtown Dubai',
        'Palm Jumeirah',
        'Dubai Hills Estate',
        'Business Bay',
        'JVC',
        ...listings.map((item) => item.locality).filter(Boolean),
      ]),
    );
    const interpreted = (await this.interpreter.fromModel(input.query)) ?? {};
    const prefs = parseBuyerPreferences(input.query, knownCommunities);
    const effectiveTx = input.transaction ?? interpreted.transaction ?? prefs.transaction;
    const effectiveCity = input.city ?? interpreted.community ?? prefs.community;
    const effectiveBudget = input.maxPriceMajor ?? interpreted.maxPriceAed ?? prefs.maxPriceAed;
    const effectiveBeds = input.bedrooms ?? interpreted.bedrooms ?? prefs.bedrooms;

    const scored = listings
      .map((item) => {
        let score = 52;
        const reasons: string[] = [];
        const priceMajor = Number(item.priceMinor) / 100;
        if (!effectiveTx || item.transaction.toLowerCase() === effectiveTx.toLowerCase()) {
          score += 12;
          reasons.push(`Matches ${item.transaction} intent`);
        } else {
          score -= 22;
        }
        if (effectiveCity) {
          const hay = `${item.locality} ${item.city} ${item.title}`.toLowerCase();
          if (hay.includes(effectiveCity.toLowerCase())) {
            score += 20;
            reasons.push(`Located in ${item.locality}`);
          }
        }
        if (effectiveBudget && priceMajor <= effectiveBudget) {
          score += 14;
          reasons.push(`Within budget (${tenant.currency} ${priceMajor.toLocaleString()})`);
        } else if (effectiveBudget && priceMajor > effectiveBudget * 1.2) {
          score -= 18;
        }
        if (effectiveBeds !== undefined && item.bedrooms >= effectiveBeds) {
          score += 8;
          reasons.push(`${item.bedrooms} bedrooms`);
        }
        return { item, fitScore: Math.max(15, Math.min(99, score)), reasons };
      })
      .sort((a, b) => b.fitScore - a.fitScore)
      .slice(0, 6);

    await this.prisma.aiUsageLog.create({
      data: {
        tenantId: tenant.id,
        agentKey: 'property_discovery',
        channel: 'web',
        provider: 'local_heuristic',
        modelName: 'propcrm-discovery-v2',
        promptTokens: Math.max(24, Math.round(input.query.length * 0.4)),
        completionTokens: scored.length * 32,
        estimatedCostUsd: 0.001,
        latencyMs: Date.now() - started,
        status: 'success',
        summary: `Public NL search: "${input.query.slice(0, 80)}" -> ${scored.length} matches`,
        actor: 'Public Visitor',
      },
    });

    return {
      currency: tenant.currency,
      interpretedFilters: {
        transaction: effectiveTx,
        location: effectiveCity,
        maxPriceMajor: effectiveBudget,
        bedrooms: effectiveBeds,
      },
      summary:
        scored.length > 0
          ? `Found ${scored.length} verified ${tenant.currency} properties matching your requirements.`
          : 'No exact inventory match found; showing closest verified options or speak with an advisor.',
      matches: scored.map(({ item, fitScore, reasons }) => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        city: item.city,
        locality: item.locality,
        transaction: item.transaction,
        variant: item.variant,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        areaSqFt: item.areaSqFt,
        priceMinor: Number(item.priceMinor),
        currency: tenant.currency,
        heroImageUrl: item.images[0] ?? '/images/prop-facade-tower.png',
        has360Tour: item.mediaAssets.some((m) => m.kind === 'panorama_360'),
        has3dModel: item.mediaAssets.some((m) => m.kind === 'model_3d'),
        fitScore,
        matchReasons: reasons,
      })),
    };
  }
}
