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

export const publicApiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  useMock: process.env.NEXT_PUBLIC_USE_MOCK !== 'false',
  mockDelayMs: 0,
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
