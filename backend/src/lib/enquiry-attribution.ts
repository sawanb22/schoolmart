import type { Prisma } from '@prisma/client';

export type Attribution = {
  site: 'main' | 'wondergarten';
  page: string;
  action: 'contact' | 'quote' | 'consultation' | 'demo' | 'planner';
  campaign?: Partial<
    Record<'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_term' | 'utm_content', string>
  >;
};

export function parseAttribution(input: unknown): Attribution | undefined {
  if (input === undefined) return undefined;
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid attribution');
  const obj = input as Record<string, unknown>;
  if (
    Object.keys(obj).some((key) => !['site', 'page', 'action', 'campaign'].includes(key)) ||
    (obj.site !== 'main' && obj.site !== 'wondergarten') ||
    typeof obj.action !== 'string' ||
    !['contact', 'quote', 'consultation', 'demo', 'planner'].includes(obj.action) ||
    typeof obj.page !== 'string' ||
    obj.page.length > 512 ||
    !/^\/(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?)?$/.test(obj.page)
  ) {
    throw new Error('Invalid attribution');
  }
  const result: Attribution = {
    site: obj.site as Attribution['site'],
    action: obj.action as Attribution['action'],
    page: obj.page,
  };
  if (obj.campaign !== undefined) {
    if (!obj.campaign || typeof obj.campaign !== 'object' || Array.isArray(obj.campaign))
      throw new Error('Invalid attribution');
    const campaign = obj.campaign as Record<string, unknown>;
    const allowed = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    if (
      Object.entries(campaign).some(
        ([key, value]) =>
          !allowed.includes(key) ||
          typeof value !== 'string' ||
          value.length > 100 ||
          !/^[A-Za-z0-9 _.-]*$/.test(value) ||
          /\d{8,}/.test(value),
      )
    )
      throw new Error('Invalid attribution');
    result.campaign = campaign as Attribution['campaign'];
  }
  return result;
}

export function attributionData(value: Attribution | undefined): { attribution?: Prisma.InputJsonValue } {
  return value ? { attribution: value as Prisma.InputJsonValue } : {};
}
