import { createApiClient } from '@propcrm/api-client';

export const uaeApi = createApiClient({
  baseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:4000/api/v1',
  useMock: false,
}).uae!;
