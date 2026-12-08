/** What each integration needs before Check connection can pass, and what a passing check says. */
import type { IntegrationId, IntegrationState } from './types';

/** What "Check connection" says in test mode for each service. */
export const CHECK_NEEDS: Partial<Record<IntegrationId, { fields?: string[]; secrets?: string[]; ok: string }>> = {
  bkash: { fields: ['appKey', 'username'], secrets: ['appSecret', 'password'], ok: 'Sandbox token received.' },
  nagad: { fields: ['merchantId'], secrets: ['publicKey', 'privateKey'], ok: 'Sandbox merchant found.' },
  sslcommerz: { fields: ['storeId'], secrets: ['storePassword'], ok: 'Sandbox store validated.' },
  whatsapp: { fields: ['phoneNumberId', 'businessAccountId'], secrets: ['accessToken'], ok: 'Phone number found on WhatsApp.' },
  'meta-pixel': { fields: ['pixelId'], secrets: ['capiToken'], ok: 'Pixel found. The server can send events.' },
  'meta-ads': { fields: ['adAccountId'], secrets: ['accessToken'], ok: 'Ad account found (BDT).' },
  'meta-leads': { fields: ['pageId'], secrets: ['pageToken', 'appSecret'], ok: 'Facebook Page found.' },
  ai: { secrets: ['apiKey'], ok: 'Claude answered with the saved key and model.' },
  ga4: { fields: ['measurementId'], ok: 'Google accepted a test event.' },
  steadfast: { secrets: ['apiKey', 'secretKey'], ok: 'Keys work (test mode). Balance ৳0.' },
  webhooks: { ok: 'The API is on.' },
};

export const missingFor = (s: IntegrationState): string[] => {
  const need = CHECK_NEEDS[s.id];
  if (!need) return [];
  return [...(need.fields ?? []).filter((f) => !s.fields[f]?.trim()), ...(need.secrets ?? []).filter((k) => !s.secrets[k])];
};

