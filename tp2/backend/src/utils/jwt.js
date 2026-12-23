import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const DEFAULT_TTL_SECONDS = 8 * 60 * 60;

function getSigningKey() {
  const key = process.env.JWT_SECRET;
  if (!key || key.trim().length < 16) {
    throw new Error('Configuration invalide : variable d’environnement JWT_SECRET absente ou trop courte.');
  }
  return key;
}

const toBase64Url = (input) => Buffer.from(input).toString('base64url');

const fromBase64Url = (input) => Buffer.from(input, 'base64url').toString('utf8');

function computeSignature(data, key) {
  return createHmac('sha256', key).update(data).digest('base64url');
}

export function signToken(payload, expiresInSeconds = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? DEFAULT_TTL_SECONDS)) {
  const key = getSigningKey();
  const now = Math.floor(Date.now() / 1000);

  const headerPart = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = toBase64Url(
    JSON.stringify({
      ...payload,
      jti: randomUUID(),
      iat: now,
      exp: now + expiresInSeconds,
    }),
  );

  const signingInput = `${headerPart}.${payloadPart}`;
  const signature = computeSignature(signingInput, key);
  return `${signingInput}.${signature}`;
}

export function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const segments = token.split('.');
  if (segments.length !== 3) return null;

  const [headerPart, payloadPart, providedSig] = segments;
  const key = getSigningKey();
  const expectedSig = computeSignature(`${headerPart}.${payloadPart}`, key);

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const header = JSON.parse(fromBase64Url(headerPart));
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return null;

    const claims = JSON.parse(fromBase64Url(payloadPart));
    const now = Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp <= now) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}
