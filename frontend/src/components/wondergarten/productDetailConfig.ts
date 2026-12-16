import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import type { EnquiryOptions } from '@/lib/wondergarten-enquiry';
import {
  normalizeWgMedia,
  type WgMediaField,
  type WgProductColorOption,
  type WgProductSpecContract,
} from './contracts';
import { parseProductSpecifications, safeMainProductUrl } from './furnitureCatalogueConfig';

const PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR_OPTION_KEYS = ['coloroptions', 'colouroptions', 'colors', 'colours'];
const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export interface WgProductDetailRecord extends CatalogueProduct {
  sku?: string | null;
  description?: string | null;
  images?: string | string[] | null;
  stock?: number | null;
  featured?: boolean;
}

export interface WgProductDetailSpecifications extends WgProductSpecContract {
  colorOptions: WgProductColorOption[];
}

export interface WgProductDetailData extends WgProductDetailSpecifications {
  id: number;
  slug: string;
  name: string;
  summary: string;
  price: number;
  category: { name: string; slug: string } | null;
  primaryImage: WgMediaField | null;
  gallery: WgMediaField[];
  canonicalUrl: string;
  enquiryOptions: EnquiryOptions;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeHex(value: unknown): string | undefined {
  const hex = cleanText(value);
  return HEX_COLOR_PATTERN.test(hex) ? hex : undefined;
}

function normalizeColorOption(raw: unknown): WgProductColorOption | null {
  if (typeof raw === 'string') {
    const name = raw.trim();
    return name ? { name } : null;
  }
  if (!isPlainObject(raw)) return null;

  const name = cleanText(raw.name);
  if (!name) return null;

  const hex = normalizeHex(raw.hex);
  return hex ? { name, hex } : { name };
}

function normalizeColorOptionList(raw: unknown): WgProductColorOption[] {
  let candidates: unknown[];
  if (Array.isArray(raw)) {
    candidates = raw;
  } else if (typeof raw === 'string') {
    candidates = raw.split(/[,;\n]+/);
  } else if (isPlainObject(raw)) {
    candidates = [raw];
  } else {
    return [];
  }

  const seen = new Set<string>();
  const options: WgProductColorOption[] = [];
  for (const candidate of candidates) {
    const option = normalizeColorOption(candidate);
    if (!option) continue;

    const key = option.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(option);
  }
  return options;
}

export function parseProductColorOptions(rawSpecs?: string | null): WgProductColorOption[] {
  if (typeof rawSpecs !== 'string' || !rawSpecs.trim()) return [];

  try {
    const parsed: unknown = JSON.parse(rawSpecs);
    if (!isPlainObject(parsed)) return [];

    const entry = Object.entries(parsed).find(([key]) =>
      COLOR_OPTION_KEYS.includes(key.toLowerCase())
    );
    return entry ? normalizeColorOptionList(entry[1]) : [];
  } catch {
    return [];
  }
}

export function resolveWgProductSpecifications(
  rawSpecs?: string | null
): WgProductDetailSpecifications {
  const parsed = parseProductSpecifications(rawSpecs);
  return {
    ...(parsed.productCode ? { code: parsed.productCode } : {}),
    ...(parsed.dimensions ? { dimensions: parsed.dimensions } : {}),
    ...(parsed.material ? { material: parsed.material } : {}),
    ...(parsed.ageGroup ? { ageGroup: parsed.ageGroup } : {}),
    colorOptions: parseProductColorOptions(rawSpecs),
  };
}

function parseProductImageUrls(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(cleanText).filter(Boolean);
  }
  if (typeof raw !== 'string' || !raw.trim()) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(cleanText).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function resolveProductGallery(
  product: WgProductDetailRecord,
  name: string
): { primaryImage: WgMediaField | null; gallery: WgMediaField[] } {
  const candidates = [cleanText(product.imageUrl), ...parseProductImageUrls(product.images)];
  const seen = new Set<string>();
  const gallery: WgMediaField[] = [];

  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;

    const fallbackAlt = gallery.length === 0 ? name : `${name} image ${gallery.length + 1}`;
    const media = normalizeWgMedia(candidate, { src: '', alt: fallbackAlt });
    if (!media.src || seen.has(media.src)) continue;

    seen.add(candidate);
    seen.add(media.src);
    gallery.push({ ...media, alt: media.alt || fallbackAlt });
  }

  return { primaryImage: gallery[0] ?? null, gallery };
}

function resolveProductCategory(
  raw: WgProductDetailRecord['category']
): { name: string; slug: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = cleanText(raw.name);
  if (!name) return null;
  return { name, slug: cleanText(raw.slug) };
}

export function buildProductEnquiryOptions(
  product: Pick<WgProductDetailData, 'id' | 'name'> | null | undefined
): EnquiryOptions | null {
  if (!product) return null;

  const name = cleanText(product.name);
  if (
    typeof product.id !== 'number' ||
    !Number.isInteger(product.id) ||
    product.id <= 0 ||
    !name
  ) {
    return null;
  }

  return {
    intent: 'quote',
    selection: {
      kind: 'product',
      id: String(product.id),
      label: name.replace(/\s+/g, ' ').slice(0, 200).trimEnd(),
    },
  };
}

export function resolveWgProductDetail(
  product: WgProductDetailRecord | null | undefined
): WgProductDetailData | null {
  if (!product || product.active === false) return null;
  if (typeof product.id !== 'number' || !Number.isInteger(product.id) || product.id <= 0) {
    return null;
  }

  const slug = cleanText(product.slug);
  if (!PRODUCT_SLUG_PATTERN.test(slug)) return null;

  const name = cleanText(product.name);
  if (!name) return null;

  const canonicalUrl = safeMainProductUrl(slug);
  if (!canonicalUrl) return null;

  const enquiryOptions = buildProductEnquiryOptions({ id: product.id, name });
  if (!enquiryOptions) return null;

  const specifications = resolveWgProductSpecifications(product.specifications);
  const sku = cleanText(product.sku);
  if (!specifications.code && sku) specifications.code = sku;

  const { primaryImage, gallery } = resolveProductGallery(product, name);

  return {
    id: product.id,
    slug,
    name,
    summary: cleanText(product.description),
    price: product.price,
    category: resolveProductCategory(product.category),
    ...specifications,
    primaryImage,
    gallery,
    canonicalUrl,
    enquiryOptions,
  };
}
