import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

function getEncryptionKey(): Buffer {
  const rawSecret =
    process.env.STORAGE_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'propcrm-dev-storage-secret-key-2026';
  return createHash('sha256').update(rawSecret).digest();
}

export function encryptStorageSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptStorageSecret(payload: string): string {
  const [ivHex, tagHex, encHex] = payload.split(':');
  if (!ivHex || !tagHex || !encHex) return '';
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(encHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

export function maskSecret(value: string): string {
  if (!value) return '';
  if (value.length <= 4) return '••••';
  return `••••${value.slice(-4)}`;
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data: string): string {
  return createHash('sha256').update(data, 'utf8').digest('hex');
}

export interface PresignS3Input {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  objectKey: string;
  forcePathStyle: boolean;
  expiresInSeconds?: number;
}

/**
 * Generates an AWS Signature Version 4 pre-signed PUT URL compatible with
 * AWS S3, MinIO, Cloudflare R2, and DigitalOcean Spaces.
 */
export function createPresignedS3PutUrl(input: PresignS3Input): string {
  const expires = Math.min(3600, Math.max(60, input.expiresInSeconds ?? 900));
  const now = new Date();
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const amzDate = `${iso.slice(0, 8)}T${iso.slice(9, 15)}Z`;
  const dateStamp = iso.slice(0, 8);
  const region = input.region.trim() || 'us-east-1';

  const baseEndpoint = input.endpoint.trim() || `https://s3.${region}.amazonaws.com`;
  const parsed = new URL(baseEndpoint.startsWith('http') ? baseEndpoint : `https://${baseEndpoint}`);

  const cleanKey = input.objectKey.replace(/^\/+/, '');
  const encodedKey = cleanKey
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const host = input.forcePathStyle
    ? parsed.host
    : `${input.bucket}.${parsed.host}`;
  const canonicalUri = input.forcePathStyle
    ? `${parsed.pathname.replace(/\/$/, '')}/${encodeURIComponent(input.bucket)}/${encodedKey}`
    : `${parsed.pathname.replace(/\/$/, '')}/${encodedKey}`;

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const queryParams = new URLSearchParams({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${input.accessKeyId}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host',
  });
  queryParams.sort();

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    queryParams.toString(),
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${input.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  queryParams.set('X-Amz-Signature', signature);
  return `${parsed.protocol}//${host}${canonicalUri}?${queryParams.toString()}`;
}
