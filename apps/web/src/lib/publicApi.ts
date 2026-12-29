import { createApiClient } from '@propcrm/api-client';
import type {
  PublicAgentDto,
  PublicBlogPostDto,
  PublicEnquiryPayloadDto,
  PublicEnquiryReceiptDto,
  PublicLegalPageDto,
  PublicListingDto,
  PublicPortalBundleDto,
  PublicProjectDto,
} from '@propcrm/types';

const WEB_ACCESS_TOKEN_KEY = 'propcrm_web_access_token_v1';
const WEB_REFRESH_TOKEN_KEY = 'propcrm_web_refresh_token_v1';

export function saveWebAuthTokens(tokens: { accessToken?: string; refreshToken?: string }): void {
  if (typeof window === 'undefined') return;
  try {
    if (tokens.accessToken) window.localStorage.setItem(WEB_ACCESS_TOKEN_KEY, tokens.accessToken);
    if (tokens.refreshToken) window.localStorage.setItem(WEB_REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // Ignore storage errors
  }
}

export function clearWebAuthTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WEB_ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(WEB_REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const publicApiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  useMock: process.env.NEXT_PUBLIC_USE_MOCK !== 'false',
  mockDelayMs: 0,
  getToken: () =>
    typeof window !== 'undefined' ? window.localStorage.getItem(WEB_ACCESS_TOKEN_KEY) : null,
  getRefreshToken: () =>
    typeof window !== 'undefined' ? window.localStorage.getItem(WEB_REFRESH_TOKEN_KEY) : null,
  onTokensUpdated: (tokens) => saveWebAuthTokens(tokens),
  onAuthFailure: () => clearWebAuthTokens(),
});

export async function getPublicPortalBundle(): Promise<PublicPortalBundleDto> {
  return publicApiClient.getPublicPortalContent();
}

export async function getPublicListingById(idOrSlug: string): Promise<PublicListingDto | null> {
  return publicApiClient.getPublicListingById(idOrSlug);
}

export async function getPublicProjectBySlug(slug: string): Promise<PublicProjectDto | null> {
  return publicApiClient.getPublicProjectBySlug(slug);
}

export async function getPublicAgentBySlug(slug: string): Promise<PublicAgentDto | null> {
  return publicApiClient.getPublicAgentBySlug(slug);
}

export async function getPublicBlogPostBySlug(slug: string): Promise<PublicBlogPostDto | null> {
  return publicApiClient.getPublicBlogPostBySlug(slug);
}

export async function getPublicLegalPage(
  slug: PublicLegalPageDto['slug'],
): Promise<PublicLegalPageDto | null> {
  return publicApiClient.getPublicLegalPage(slug);
}

export async function getPublicPreviewByToken(token: string) {
  return publicApiClient.getPublicPreviewByToken(token);
}

export async function submitPublicPropertyEnquiry(
  payload: PublicEnquiryPayloadDto,
): Promise<PublicEnquiryReceiptDto> {
  return publicApiClient.submitPublicEnquiry(payload);
}

export async function aiDiscoverPublicProperties(input: {
  query: string;
  city?: string;
  transaction?: string;
  maxPriceMajor?: number;
  bedrooms?: number;
}) {
  return publicApiClient.aiDiscoverPublic(input);
}

export async function getPublicRfps(
  filters?: Parameters<typeof publicApiClient.getPublicRfps>[0],
) {
  return publicApiClient.getPublicRfps(filters);
}

export async function getPublicRfpBySlug(slug: string) {
  return publicApiClient.getPublicRfpBySlug(slug);
}

export async function askPublicRfpQuestion(
  slug: string,
  input: Parameters<typeof publicApiClient.askPublicRfpQuestion>[1],
) {
  return publicApiClient.askPublicRfpQuestion(slug, input);
}

export async function submitPublicRfpProposal(
  slug: string,
  input: Parameters<typeof publicApiClient.submitPublicRfpProposal>[1],
) {
  return publicApiClient.submitPublicRfpProposal(slug, input);
}

export async function trackPublicRfpProposal(code: string) {
  return publicApiClient.trackPublicRfpProposal(code);
}

export async function submitPropertyRequirement(
  input: Parameters<typeof publicApiClient.submitPropertyRequirement>[0],
) {
  return publicApiClient.submitPropertyRequirement(input);
}
