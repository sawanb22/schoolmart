import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '../api/client';
import MediaImageField from './MediaImageField';
import { resolveMediaUrl } from '@/lib/media-url';
import {
  DEFAULT_KINDERGARTEN_CONFIG,
  resolveKindergartenConfig,
  type KindergartenBrochureConfig,
  type KindergartenLayoutConfig,
  type KindergartenProcessStepConfig,
  type KindergartenProcessTone,
  type KindergartenProductCardConfig,
  type KindergartenProjectConfig,
  type KindergartenTestimonialConfig,
  type KindergartenZoneConfig,
  type KindergartenZoneIcon,
} from '@/components/cms/kindergarten-config';

export interface KindergartenEditorPanelProps {
  pageData: Record<string, unknown>;
  onChange: (nextLayout: KindergartenLayoutConfig) => void;
}

interface FurnitureCategoryItem {
  id: number;
  name: string;
  slug: string;
  page: string;
  _count?: { products: number };
}

const ZONE_ICON_OPTIONS: Array<{ value: KindergartenZoneIcon; label: string }> = [
  { value: 'play', label: 'Active Play (play)' },
  { value: 'creative', label: 'Creative / Art (creative)' },
  { value: 'reading', label: 'Reading Corner (reading)' },
  { value: 'discovery', label: 'Discovery Lab (discovery)' },
];

const PROCESS_TONE_OPTIONS: Array<{ value: KindergartenProcessTone; label: string }> = [
  { value: 'plan', label: 'Plan (plan)' },
  { value: 'design', label: 'Design (design)' },
  { value: 'install', label: 'Install (install)' },
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function generateItemId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function cloneDefaultKindergartenConfig(): KindergartenLayoutConfig {
  if (typeof structuredClone === 'function') {
    return structuredClone(DEFAULT_KINDERGARTEN_CONFIG);
  }
  return JSON.parse(JSON.stringify(DEFAULT_KINDERGARTEN_CONFIG)) as KindergartenLayoutConfig;
}

function draftString(raw: Record<string, unknown> | null, key: string, fallback: string): string {
  if (raw && typeof raw[key] === 'string') {
    return raw[key];
  }
  return fallback;
}

function draftArray<T>(
  rawArray: unknown,
  fallback: T[],
  mapItem: (item: Record<string, unknown>, index: number) => T
): T[] {
  if (!Array.isArray(rawArray)) {
    return fallback;
  }
  const next: T[] = [];
  for (let i = 0; i < rawArray.length; i += 1) {
    const entry = rawArray[i];
    if (isPlainObject(entry)) {
      next.push(mapItem(entry, i));
    }
  }
  return next;
}

/**
 * Derives the editor's layout from `resolveKindergartenConfig(pageData)` while
 * preserving in-progress string edits and newly added draft items (such as a
 * brochure awaiting PDF upload) held in `pageData.kindergartenLayout`.
 */
function toEditableKindergartenLayout(pageData: Record<string, unknown>): KindergartenLayoutConfig {
  const resolved = resolveKindergartenConfig(pageData);
  const rawLayout = isPlainObject(pageData?.kindergartenLayout) ? pageData.kindergartenLayout : null;
  if (!rawLayout) {
    return resolved;
  }

  const rawHero = isPlainObject(rawLayout.hero) ? rawLayout.hero : null;
  const rawProducts = isPlainObject(rawLayout.productsSection) ? rawLayout.productsSection : null;
  const rawProjects = isPlainObject(rawLayout.projectsSection) ? rawLayout.projectsSection : null;
  const rawZones = isPlainObject(rawLayout.zonesSection) ? rawLayout.zonesSection : null;
  const rawProcess = isPlainObject(rawLayout.processSection) ? rawLayout.processSection : null;
  const rawTestimonials = isPlainObject(rawLayout.testimonialsSection)
    ? rawLayout.testimonialsSection
    : null;
  const rawBottomCta = isPlainObject(rawLayout.bottomCta) ? rawLayout.bottomCta : null;

  return {
    hero: {
      eyebrow: draftString(rawHero, 'eyebrow', resolved.hero.eyebrow),
      headlineLine1: draftString(rawHero, 'headlineLine1', resolved.hero.headlineLine1),
      headlineAccentWord: draftString(
        rawHero,
        'headlineAccentWord',
        resolved.hero.headlineAccentWord
      ),
      subtitle: draftString(rawHero, 'subtitle', resolved.hero.subtitle),
      ctaLabel: draftString(rawHero, 'ctaLabel', resolved.hero.ctaLabel),
      ctaHref: draftString(rawHero, 'ctaHref', resolved.hero.ctaHref),
      image: draftString(rawHero, 'image', resolved.hero.image),
    },
    productsSection: {
      eyebrow: draftString(rawProducts, 'eyebrow', resolved.productsSection.eyebrow),
      title: draftString(rawProducts, 'title', resolved.productsSection.title),
      subtitle: draftString(rawProducts, 'subtitle', resolved.productsSection.subtitle),
      viewAllLabel: draftString(rawProducts, 'viewAllLabel', resolved.productsSection.viewAllLabel),
      viewAllHref: draftString(rawProducts, 'viewAllHref', resolved.productsSection.viewAllHref),
      categories: draftArray(
        rawProducts?.categories,
        resolved.productsSection.categories,
        (item, index): KindergartenProductCardConfig => ({
          id: draftString(item, 'id', `card-${index + 1}`),
          title: draftString(item, 'title', ''),
          image: draftString(item, 'image', ''),
          categorySlug: draftString(item, 'categorySlug', ''),
        })
      ),
      brochures: draftArray(
        rawProducts?.brochures,
        resolved.productsSection.brochures,
        (item, index): KindergartenBrochureConfig => ({
          id: draftString(item, 'id', `brochure-${index + 1}`),
          title: draftString(item, 'title', ''),
          fileUrl: draftString(item, 'fileUrl', ''),
        })
      ),
    },
    projectsSection: {
      eyebrow: draftString(rawProjects, 'eyebrow', resolved.projectsSection.eyebrow),
      title: draftString(rawProjects, 'title', resolved.projectsSection.title),
      subtitle: draftString(rawProjects, 'subtitle', resolved.projectsSection.subtitle),
      ctaLabel: draftString(rawProjects, 'ctaLabel', resolved.projectsSection.ctaLabel),
      ctaHref: draftString(rawProjects, 'ctaHref', resolved.projectsSection.ctaHref),
      items: draftArray(
        rawProjects?.items,
        resolved.projectsSection.items,
        (item, index): KindergartenProjectConfig => ({
          id: draftString(item, 'id', `project-${index + 1}`),
          name: draftString(item, 'name', ''),
          city: draftString(item, 'city', ''),
          image: draftString(item, 'image', ''),
          href: typeof item.href === 'string' ? item.href : '',
          summary: draftString(item, 'summary', ''),
        })
      ),
    },
    zonesSection: {
      eyebrow: draftString(rawZones, 'eyebrow', resolved.zonesSection.eyebrow),
      title: draftString(rawZones, 'title', resolved.zonesSection.title),
      subtitle: draftString(rawZones, 'subtitle', resolved.zonesSection.subtitle),
      ctaLabel: draftString(rawZones, 'ctaLabel', resolved.zonesSection.ctaLabel),
      ctaHref: draftString(rawZones, 'ctaHref', resolved.zonesSection.ctaHref),
      items: draftArray(
        rawZones?.items,
        resolved.zonesSection.items,
        (item, index): KindergartenZoneConfig => {
          const iconRaw = item.icon;
          const icon: KindergartenZoneIcon =
            iconRaw === 'play' ||
            iconRaw === 'creative' ||
            iconRaw === 'reading' ||
            iconRaw === 'discovery'
              ? iconRaw
              : 'play';
          return {
            id: draftString(item, 'id', `zone-${index + 1}`),
            title: draftString(item, 'title', ''),
            icon,
            image: draftString(item, 'image', ''),
            href: typeof item.href === 'string' ? item.href : '',
            highlights: Array.isArray(item.highlights)
              ? item.highlights.filter((line): line is string => typeof line === 'string')
              : [],
          };
        }
      ),
    },
    processSection: {
      eyebrow: draftString(rawProcess, 'eyebrow', resolved.processSection.eyebrow),
      title: draftString(rawProcess, 'title', resolved.processSection.title),
      subtitle: draftString(rawProcess, 'subtitle', resolved.processSection.subtitle),
      ctaLabel: draftString(rawProcess, 'ctaLabel', resolved.processSection.ctaLabel),
      ctaHref: draftString(rawProcess, 'ctaHref', resolved.processSection.ctaHref),
      image: draftString(rawProcess, 'image', resolved.processSection.image),
      steps: draftArray(
        rawProcess?.steps,
        resolved.processSection.steps,
        (item, index): KindergartenProcessStepConfig => {
          const toneRaw = item.tone;
          const tone: KindergartenProcessTone =
            toneRaw === 'plan' || toneRaw === 'design' || toneRaw === 'install'
              ? toneRaw
              : 'plan';
          return {
            id: draftString(item, 'id', `step-${index + 1}`),
            label: draftString(item, 'label', ''),
            tone,
            description: draftString(item, 'description', ''),
          };
        }
      ),
    },
    testimonialsSection: {
      eyebrow: draftString(rawTestimonials, 'eyebrow', resolved.testimonialsSection.eyebrow),
      title: draftString(rawTestimonials, 'title', resolved.testimonialsSection.title),
      items: draftArray(
        rawTestimonials?.items,
        resolved.testimonialsSection.items,
        (item, index): KindergartenTestimonialConfig => ({
          id: draftString(item, 'id', `testimonial-${index + 1}`),
          quote: draftString(item, 'quote', ''),
          author: draftString(item, 'author', ''),
          role: draftString(item, 'role', ''),
          initials: draftString(item, 'initials', ''),
          avatar: typeof item.avatar === 'string' ? item.avatar : '',
        })
      ),
    },
    bottomCta: {
      title: draftString(rawBottomCta, 'title', resolved.bottomCta.title),
      subtitle: draftString(rawBottomCta, 'subtitle', resolved.bottomCta.subtitle),
      buttonLabel: draftString(rawBottomCta, 'buttonLabel', resolved.bottomCta.buttonLabel),
      buttonHref: draftString(rawBottomCta, 'buttonHref', resolved.bottomCta.buttonHref),
      image: draftString(rawBottomCta, 'image', resolved.bottomCta.image),
    },
  };
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}) {
  const fieldId = useId();
  const baseClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20';

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-bold text-slate-700">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={fieldId}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${baseClass} resize-y`}
        />
      ) : (
        <input
          id={fieldId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={baseClass}
        />
      )}
    </div>
  );
}

function LabeledSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const selectId = useId();

  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-xs font-bold text-slate-700">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        {children}
      </select>
    </div>
  );
}

function CollapsibleSection({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50/80 px-5 py-4 transition hover:bg-slate-100/70 [&::-webkit-details-marker]:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h5 className="text-sm font-black text-slate-900">{title}</h5>
            {badge && (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t border-slate-100 p-5">{children}</div>
    </details>
  );
}

function BrochureEditorCard({
  brochure,
  index,
  onPatch,
  onUploadComplete,
  onRemove,
}: {
  brochure: KindergartenBrochureConfig;
  index: number;
  onPatch: (patch: Partial<KindergartenBrochureConfig>) => void;
  onUploadComplete: (brochureId: string, uploadedUrl: string) => void;
  onRemove: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputId = useId();
  const fileInputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (file: File) => {
    setUploading(true);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/pages/upload-document', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (typeof data?.url === 'string' && data.url) {
        onUploadComplete(brochure.id, data.url);
      } else {
        setUploadError('Upload succeeded but server did not return a file URL.');
      }
    } catch (err: unknown) {
      const serverMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setUploadError(serverMsg || 'PDF upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const rawFilename = brochure.fileUrl.split('/').pop() || '';
  let currentFilename = rawFilename;
  try {
    currentFilename = decodeURIComponent(rawFilename);
  } catch {
    currentFilename = rawFilename;
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          Brochure #{index + 1}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Remove Brochure
        </button>
      </div>

      <LabeledInput
        label="Brochure Title"
        value={brochure.title}
        onChange={(value) => onPatch({ title: value })}
        placeholder="e.g. 2026 Kindergarten Furniture Catalogue"
      />

      <div className="space-y-1.5">
        <label htmlFor={urlInputId} className="block text-xs font-bold text-slate-700">
          PDF Document URL
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={urlInputId}
            type="text"
            value={brochure.fileUrl}
            onChange={(e) => onPatch({ fileUrl: e.target.value })}
            placeholder="/uploads/documents/kindergarten-catalogue.pdf"
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800 shadow-2xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload PDF'}</span>
          </button>
          <input
            ref={fileInputRef}
            id={fileInputId}
            type="file"
            accept=".pdf"
            aria-label={`Upload PDF file for ${brochure.title || `Brochure ${index + 1}`}`}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleFileChange(file);
              }
              e.target.value = '';
            }}
          />
        </div>
        {brochure.fileUrl && (
          <div className="flex items-center gap-2 pt-1 text-xs text-blue-700">
            <span className="font-semibold text-slate-500">Current file:</span>
            <a
              href={resolveMediaUrl(brochure.fileUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-medium underline hover:text-blue-900"
              title={currentFilename}
            >
              {currentFilename || brochure.fileUrl}
            </a>
          </div>
        )}
        {uploadError && <p className="text-xs font-semibold text-red-600">{uploadError}</p>}
      </div>
    </div>
  );
}

export default function KindergartenEditorPanel({
  pageData,
  onChange,
}: KindergartenEditorPanelProps) {
  const layout = useMemo(() => toEditableKindergartenLayout(pageData), [pageData]);
  const latestLayoutRef = useRef<KindergartenLayoutConfig>(layout);
  useEffect(() => {
    latestLayoutRef.current = layout;
  }, [layout]);

  const [categories, setCategories] = useState<FurnitureCategoryItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadCategories = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoadingCategories(true);
    setCategoriesError(null);
    try {
      const { data } = await api.get('/products/categories', { params: { page: 'furniture' } });
      if (requestId !== requestIdRef.current) return;
      if (Array.isArray(data)) {
        const filtered = data.filter(
          (c): c is FurnitureCategoryItem =>
            Boolean(c) &&
            typeof c.slug === 'string' &&
            c.slug !== 'uncategorized' &&
            c.slug !== 'furniture'
        );
        setCategories(filtered);
      } else {
        setCategories([]);
      }
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) return;
      const apiMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setCategoriesError(apiMsg || 'Unable to load furniture categories from database.');
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingCategories(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadCategories();
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadCategories]);

  const categoryBySlug = useMemo(() => {
    const map = new Map<string, FurnitureCategoryItem>();
    for (const cat of categories) {
      map.set(cat.slug, cat);
    }
    return map;
  }, [categories]);

  const commitLayout = (
    updater: (current: KindergartenLayoutConfig) => KindergartenLayoutConfig
  ) => {
    const next = updater(latestLayoutRef.current);
    latestLayoutRef.current = next;
    onChange(next);
  };

  const updateHero = (patch: Partial<KindergartenLayoutConfig['hero']>) => {
    commitLayout((current) => ({
      ...current,
      hero: { ...current.hero, ...patch },
    }));
  };

  const updateProductsSection = (
    patch: Partial<KindergartenLayoutConfig['productsSection']>
  ) => {
    commitLayout((current) => ({
      ...current,
      productsSection: { ...current.productsSection, ...patch },
    }));
  };

  const updateProductCard = (index: number, patch: Partial<KindergartenProductCardConfig>) => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        categories: current.productsSection.categories.map((card, i) =>
          i === index ? { ...card, ...patch } : card
        ),
      },
    }));
  };

  const addProductCard = () => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        categories: [
          ...current.productsSection.categories,
          {
            id: generateItemId('card'),
            title: 'New Category Card',
            image: '',
            categorySlug: categories[0]?.slug ?? '',
          },
        ],
      },
    }));
  };

  const removeProductCard = (index: number) => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        categories: current.productsSection.categories.filter((_, i) => i !== index),
      },
    }));
  };

  const addBrochure = () => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        brochures: [
          ...current.productsSection.brochures,
          {
            id: generateItemId('brochure'),
            title: 'Kindergarten Brochure',
            fileUrl: '',
          },
        ],
      },
    }));
  };

  const updateBrochure = (index: number, patch: Partial<KindergartenBrochureConfig>) => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        brochures: current.productsSection.brochures.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const handleBrochureUploadComplete = (brochureId: string, uploadedUrl: string) => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        brochures: current.productsSection.brochures.map((item) =>
          item.id === brochureId ? { ...item, fileUrl: uploadedUrl } : item
        ),
      },
    }));
  };

  const removeBrochure = (index: number) => {
    commitLayout((current) => ({
      ...current,
      productsSection: {
        ...current.productsSection,
        brochures: current.productsSection.brochures.filter((_, i) => i !== index),
      },
    }));
  };

  const updateProjectsSection = (
    patch: Partial<KindergartenLayoutConfig['projectsSection']>
  ) => {
    commitLayout((current) => ({
      ...current,
      projectsSection: { ...current.projectsSection, ...patch },
    }));
  };

  const updateProjectItem = (index: number, patch: Partial<KindergartenProjectConfig>) => {
    commitLayout((current) => ({
      ...current,
      projectsSection: {
        ...current.projectsSection,
        items: current.projectsSection.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const addProjectItem = () => {
    commitLayout((current) => ({
      ...current,
      projectsSection: {
        ...current.projectsSection,
        items: [
          ...current.projectsSection.items,
          {
            id: generateItemId('project'),
            name: 'New Kindergarten Project',
            city: '',
            image: '',
            href: '',
            summary: '',
          },
        ],
      },
    }));
  };

  const removeProjectItem = (index: number) => {
    commitLayout((current) => ({
      ...current,
      projectsSection: {
        ...current.projectsSection,
        items: current.projectsSection.items.filter((_, i) => i !== index),
      },
    }));
  };

  const updateZonesSection = (patch: Partial<KindergartenLayoutConfig['zonesSection']>) => {
    commitLayout((current) => ({
      ...current,
      zonesSection: { ...current.zonesSection, ...patch },
    }));
  };

  const updateZoneItem = (index: number, patch: Partial<KindergartenZoneConfig>) => {
    commitLayout((current) => ({
      ...current,
      zonesSection: {
        ...current.zonesSection,
        items: current.zonesSection.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const updateProcessSection = (
    patch: Partial<KindergartenLayoutConfig['processSection']>
  ) => {
    commitLayout((current) => ({
      ...current,
      processSection: { ...current.processSection, ...patch },
    }));
  };

  const updateProcessStep = (index: number, patch: Partial<KindergartenProcessStepConfig>) => {
    commitLayout((current) => ({
      ...current,
      processSection: {
        ...current.processSection,
        steps: current.processSection.steps.map((step, i) =>
          i === index ? { ...step, ...patch } : step
        ),
      },
    }));
  };

  const updateTestimonialsSection = (
    patch: Partial<KindergartenLayoutConfig['testimonialsSection']>
  ) => {
    commitLayout((current) => ({
      ...current,
      testimonialsSection: { ...current.testimonialsSection, ...patch },
    }));
  };

  const updateTestimonialItem = (
    index: number,
    patch: Partial<KindergartenTestimonialConfig>
  ) => {
    commitLayout((current) => ({
      ...current,
      testimonialsSection: {
        ...current.testimonialsSection,
        items: current.testimonialsSection.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const addTestimonialItem = () => {
    commitLayout((current) => ({
      ...current,
      testimonialsSection: {
        ...current.testimonialsSection,
        items: [
          ...current.testimonialsSection.items,
          {
            id: generateItemId('testimonial'),
            quote: '',
            author: '',
            role: '',
            initials: 'SM',
            avatar: '',
          },
        ],
      },
    }));
  };

  const removeTestimonialItem = (index: number) => {
    commitLayout((current) => ({
      ...current,
      testimonialsSection: {
        ...current.testimonialsSection,
        items: current.testimonialsSection.items.filter((_, i) => i !== index),
      },
    }));
  };

  const updateBottomCta = (patch: Partial<KindergartenLayoutConfig['bottomCta']>) => {
    commitLayout((current) => ({
      ...current,
      bottomCta: { ...current.bottomCta, ...patch },
    }));
  };

  const handleResetToDefault = () => {
    commitLayout(() => cloneDefaultKindergartenConfig());
  };

  return (
    <section
      id="sec-kindergarten"
      className="space-y-6 rounded-2xl border-2 border-amber-400/35 bg-gradient-to-b from-amber-50/35 via-white to-white p-6 shadow-xs scroll-mt-36 sm:p-7"
    >
      {/* Top Header Bar */}
      <div className="flex flex-col gap-4 border-b border-amber-200/70 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
              <Sparkles className="h-3 w-3" />
              Kindergarten Showcase Layout
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
              {loadingCategories
                ? 'Syncing live furniture categories...'
                : categoriesError
                  ? 'Live sync unavailable'
                  : `${categories.length} furniture ${categories.length === 1 ? 'category' : 'categories'} synced`}
            </span>
          </div>
          <h4 className="mt-1.5 text-sm font-black uppercase tracking-[0.16em] text-slate-900">
            Kindergarten Design Sections &amp; Live Product Bindings
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Edit all 7 public bands of <span className="font-mono text-blue-700">/kindergarten-design</span> and bind showcase cards directly to Furniture Store categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadCategories()}
            disabled={loadingCategories}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-950 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingCategories ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh Live Products</span>
          </button>

          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
          >
            <span>Manage Products</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleResetToDefault}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Default Design</span>
          </button>
        </div>
      </div>

      {categoriesError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <span>{categoriesError}</span>
          <button
            type="button"
            onClick={() => void loadCategories()}
            className="font-bold underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* 1. Hero & Top CTA */}
      <CollapsibleSection
        title="1. Hero & Top CTA"
        subtitle="Top yellow-and-blue showcase banner, highlighted word, primary button, and hero photograph."
        defaultOpen={true}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LabeledInput
            label="Eyebrow"
            value={layout.hero.eyebrow}
            onChange={(value) => updateHero({ eyebrow: value })}
          />
          <LabeledInput
            label="Headline Line 1"
            value={layout.hero.headlineLine1}
            onChange={(value) => updateHero({ headlineLine1: value })}
          />
          <LabeledInput
            label="Highlighted Word"
            value={layout.hero.headlineAccentWord}
            onChange={(value) => updateHero({ headlineAccentWord: value })}
          />
        </div>
        <LabeledInput
          label="Subtitle"
          value={layout.hero.subtitle}
          onChange={(value) => updateHero({ subtitle: value })}
          multiline
          rows={2}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="CTA Label"
            value={layout.hero.ctaLabel}
            onChange={(value) => updateHero({ ctaLabel: value })}
          />
          <LabeledInput
            label="CTA Link"
            value={layout.hero.ctaHref}
            onChange={(value) => updateHero({ ctaHref: value })}
          />
        </div>
        <MediaImageField
          label="Hero Image"
          value={layout.hero.image}
          onChange={(value) => updateHero({ image: value })}
          previewClassName="h-44"
        />
      </CollapsibleSection>

      {/* 2. Product Categories & PDF Brochures */}
      <CollapsibleSection
        title="2. Product Categories & PDF Brochures"
        subtitle="Configure showcase cards linked to live DB categories and attach downloadable PDF brochures."
        badge={`${layout.productsSection.categories.length} cards · ${layout.productsSection.brochures.length} PDFs`}
        defaultOpen={true}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LabeledInput
            label="Products Eyebrow"
            value={layout.productsSection.eyebrow}
            onChange={(value) => updateProductsSection({ eyebrow: value })}
          />
          <LabeledInput
            label="Products Section Title"
            value={layout.productsSection.title}
            onChange={(value) => updateProductsSection({ title: value })}
          />
          <LabeledInput
            label="View All Label"
            value={layout.productsSection.viewAllLabel}
            onChange={(value) => updateProductsSection({ viewAllLabel: value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="Products Subtitle"
            value={layout.productsSection.subtitle}
            onChange={(value) => updateProductsSection({ subtitle: value })}
          />
          <LabeledInput
            label="View All Link"
            value={layout.productsSection.viewAllHref}
            onChange={(value) => updateProductsSection({ viewAllHref: value })}
            placeholder="/furniture"
          />
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Product Showcase Cards
            </h6>
            <button
              type="button"
              onClick={addProductCard}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Product Card</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {layout.productsSection.categories.map((card, index) => {
              const matchedCategory = categoryBySlug.get(card.categorySlug);
              const productCount = matchedCategory?._count?.products ?? 0;
              const hasMatchingOption = categories.some((c) => c.slug === card.categorySlug);

              return (
                <div
                  key={card.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-800">
                        Card #{index + 1}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          matchedCategory && productCount > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {loadingCategories && categories.length === 0
                          ? 'Loading...'
                          : `${productCount} ${productCount === 1 ? 'product' : 'products'}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProductCard(index)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <LabeledInput
                    label={`Card #${index + 1} Title`}
                    value={card.title}
                    onChange={(value) => updateProductCard(index, { title: value })}
                  />

                  <LabeledSelect
                    label={`Card #${index + 1} Linked DB Category`}
                    value={card.categorySlug}
                    onChange={(value) => updateProductCard(index, { categorySlug: value })}
                  >
                    {!card.categorySlug && (
                      <option value="" disabled>
                        -- Select a category --
                      </option>
                    )}
                    {card.categorySlug && !hasMatchingOption && (
                      <option value={card.categorySlug}>
                        {card.categorySlug} (current — not yet in DB)
                      </option>
                    )}
                    {categories.map((cat) => {
                      const catCount = cat._count?.products ?? 0;
                      return (
                        <option key={cat.id} value={cat.slug}>
                          {cat.name} ({catCount} {catCount === 1 ? 'product' : 'products'})
                        </option>
                      );
                    })}
                  </LabeledSelect>

                  <MediaImageField
                    label={`Card #${index + 1} Image`}
                    value={card.image}
                    onChange={(value) => updateProductCard(index, { image: value })}
                    previewClassName="h-32"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Kindergarten PDF Brochures */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
                Kindergarten PDF Brochures
              </h6>
              <p className="text-xs text-slate-500">
                Downloadable PDF catalogues displayed below the product showcase (gated behind user login on the public site).
              </p>
            </div>
            <button
              type="button"
              onClick={addBrochure}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Brochure</span>
            </button>
          </div>

          {layout.productsSection.brochures.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
              <FolderOpen className="h-4 w-4 text-slate-400" />
              <span>No PDF brochures attached yet. Click &ldquo;Add Brochure&rdquo; to upload one.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {layout.productsSection.brochures.map((brochure, index) => (
                <BrochureEditorCard
                  key={brochure.id}
                  brochure={brochure}
                  index={index}
                  onPatch={(patch) => updateBrochure(index, patch)}
                  onUploadComplete={handleBrochureUploadComplete}
                  onRemove={() => removeBrochure(index)}
                />
              ))}
            </div>
          )}
        </div>
      </CollapsibleSection>

      {/* 3. Our Projects Showcase */}
      <CollapsibleSection
        title="3. Our Projects Showcase"
        subtitle="Completed kindergarten interior cards shown in the horizontal project carousel."
        badge={`${layout.projectsSection.items.length} projects`}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LabeledInput
            label="Projects Eyebrow"
            value={layout.projectsSection.eyebrow}
            onChange={(value) => updateProjectsSection({ eyebrow: value })}
          />
          <LabeledInput
            label="Projects Title"
            value={layout.projectsSection.title}
            onChange={(value) => updateProjectsSection({ title: value })}
          />
          <LabeledInput
            label="Projects CTA Label"
            value={layout.projectsSection.ctaLabel}
            onChange={(value) => updateProjectsSection({ ctaLabel: value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="Projects Subtitle"
            value={layout.projectsSection.subtitle}
            onChange={(value) => updateProjectsSection({ subtitle: value })}
          />
          <LabeledInput
            label="Projects CTA Link"
            value={layout.projectsSection.ctaHref}
            onChange={(value) => updateProjectsSection({ ctaHref: value })}
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
            Project Cards
          </h6>
          <button
            type="button"
            onClick={addProjectItem}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Project</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {layout.projectsSection.items.map((project, index) => (
            <div
              key={project.id}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800">
                  Project #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeProjectItem(index)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LabeledInput
                  label={`Project #${index + 1} Name`}
                  value={project.name}
                  onChange={(value) => updateProjectItem(index, { name: value })}
                />
                <LabeledInput
                  label={`Project #${index + 1} City`}
                  value={project.city}
                  onChange={(value) => updateProjectItem(index, { city: value })}
                />
              </div>
              <LabeledInput
                label={`Project #${index + 1} Link (optional)`}
                value={project.href || ''}
                onChange={(value) => updateProjectItem(index, { href: value })}
                placeholder="/completed-projects/little-explorers"
              />
              <LabeledInput
                label={`Project #${index + 1} Summary`}
                value={project.summary}
                onChange={(value) => updateProjectItem(index, { summary: value })}
                multiline
                rows={2}
              />
              <MediaImageField
                label={`Project #${index + 1} Image`}
                value={project.image}
                onChange={(value) => updateProjectItem(index, { image: value })}
                previewClassName="h-32"
              />
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* 4. Learning Zones */}
      <CollapsibleSection
        title="4. Learning Zones"
        subtitle="Edit the 4 zone cards (icon, photo, optional destination link, and bullet highlights)."
        badge={`${layout.zonesSection.items.length} zones`}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <LabeledInput
            label="Zones Eyebrow"
            value={layout.zonesSection.eyebrow}
            onChange={(value) => updateZonesSection({ eyebrow: value })}
          />
          <LabeledInput
            label="Zones Title"
            value={layout.zonesSection.title}
            onChange={(value) => updateZonesSection({ title: value })}
          />
          <LabeledInput
            label="Zones CTA Label"
            value={layout.zonesSection.ctaLabel}
            onChange={(value) => updateZonesSection({ ctaLabel: value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="Zones Subtitle"
            value={layout.zonesSection.subtitle}
            onChange={(value) => updateZonesSection({ subtitle: value })}
          />
          <LabeledInput
            label="Zones CTA Link"
            value={layout.zonesSection.ctaHref}
            onChange={(value) => updateZonesSection({ ctaHref: value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {layout.zonesSection.items.map((zone, index) => (
            <div
              key={zone.id}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="text-xs font-extrabold text-slate-800">Zone #{index + 1}</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LabeledInput
                  label={`Zone #${index + 1} Title`}
                  value={zone.title}
                  onChange={(value) => updateZoneItem(index, { title: value })}
                />
                <LabeledSelect
                  label={`Zone #${index + 1} Icon`}
                  value={zone.icon}
                  onChange={(value) =>
                    updateZoneItem(index, { icon: value as KindergartenZoneIcon })
                  }
                >
                  {ZONE_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </LabeledSelect>
              </div>
              <LabeledInput
                label={`Zone #${index + 1} Link (optional)`}
                value={zone.href || ''}
                onChange={(value) => updateZoneItem(index, { href: value })}
                placeholder="/furniture"
              />
              <LabeledInput
                label={`Zone #${index + 1} Highlights (one per line)`}
                value={zone.highlights.join('\n')}
                onChange={(value) => updateZoneItem(index, { highlights: value.split('\n') })}
                multiline
                rows={3}
              />
              <MediaImageField
                label={`Zone #${index + 1} Image`}
                value={zone.image}
                onChange={(value) => updateZoneItem(index, { image: value })}
                previewClassName="h-32"
              />
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* 5. Process & Client Testimonials */}
      <CollapsibleSection
        title="5. Process & Client Testimonials"
        subtitle="Configure the 3 turnkey delivery steps (Plan, Design, Install) and school founder testimonials."
        badge={`${layout.processSection.steps.length} steps · ${layout.testimonialsSection.items.length} quotes`}
      >
        <div className="space-y-4">
          <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
            Our Process Section
          </h6>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <LabeledInput
              label="Process Eyebrow"
              value={layout.processSection.eyebrow}
              onChange={(value) => updateProcessSection({ eyebrow: value })}
            />
            <LabeledInput
              label="Process Title"
              value={layout.processSection.title}
              onChange={(value) => updateProcessSection({ title: value })}
            />
            <LabeledInput
              label="Process CTA Label"
              value={layout.processSection.ctaLabel}
              onChange={(value) => updateProcessSection({ ctaLabel: value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <LabeledInput
              label="Process Subtitle"
              value={layout.processSection.subtitle}
              onChange={(value) => updateProcessSection({ subtitle: value })}
            />
            <LabeledInput
              label="Process CTA Link"
              value={layout.processSection.ctaHref}
              onChange={(value) => updateProcessSection({ ctaHref: value })}
            />
          </div>
          <MediaImageField
            label="Process Classroom Image"
            value={layout.processSection.image}
            onChange={(value) => updateProcessSection({ image: value })}
            previewClassName="h-40"
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {layout.processSection.steps.map((step, index) => (
              <div
                key={step.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="text-xs font-extrabold text-slate-800">Step #{index + 1}</div>
                <LabeledInput
                  label={`Step #${index + 1} Label`}
                  value={step.label}
                  onChange={(value) => updateProcessStep(index, { label: value })}
                />
                <LabeledSelect
                  label={`Step #${index + 1} Icon Tone`}
                  value={step.tone}
                  onChange={(value) =>
                    updateProcessStep(index, { tone: value as KindergartenProcessTone })
                  }
                >
                  {PROCESS_TONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </LabeledSelect>
                <LabeledInput
                  label={`Step #${index + 1} Description`}
                  value={step.description}
                  onChange={(value) => updateProcessStep(index, { description: value })}
                  multiline
                  rows={3}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Client Testimonials
            </h6>
            <button
              type="button"
              onClick={addTestimonialItem}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Testimonial</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <LabeledInput
              label="Testimonials Eyebrow"
              value={layout.testimonialsSection.eyebrow}
              onChange={(value) => updateTestimonialsSection({ eyebrow: value })}
            />
            <LabeledInput
              label="Testimonials Title"
              value={layout.testimonialsSection.title}
              onChange={(value) => updateTestimonialsSection({ title: value })}
            />
          </div>

          <div className="space-y-3">
            {layout.testimonialsSection.items.map((testimonial, index) => (
              <div
                key={testimonial.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    Testimonial #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTestimonialItem(index)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <LabeledInput
                  label={`Testimonial #${index + 1} Quote`}
                  value={testimonial.quote}
                  onChange={(value) => updateTestimonialItem(index, { quote: value })}
                  multiline
                  rows={2}
                />

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <LabeledInput
                    label={`Testimonial #${index + 1} Author`}
                    value={testimonial.author}
                    onChange={(value) => updateTestimonialItem(index, { author: value })}
                  />
                  <LabeledInput
                    label={`Testimonial #${index + 1} Role`}
                    value={testimonial.role}
                    onChange={(value) => updateTestimonialItem(index, { role: value })}
                  />
                  <LabeledInput
                    label={`Testimonial #${index + 1} Initials`}
                    value={testimonial.initials}
                    onChange={(value) => updateTestimonialItem(index, { initials: value })}
                  />
                </div>

                <MediaImageField
                  label={`Testimonial #${index + 1} Avatar (optional)`}
                  value={testimonial.avatar || ''}
                  onChange={(value) => updateTestimonialItem(index, { avatar: value })}
                  previewClassName="h-28"
                />
              </div>
            ))}
          </div>
        </div>
      </CollapsibleSection>

      {/* 6. Bottom Consultation CTA */}
      <CollapsibleSection
        title="6. Bottom Consultation CTA"
        subtitle="Final consultation callout banner and accent chair photo."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="Bottom CTA Title"
            value={layout.bottomCta.title}
            onChange={(value) => updateBottomCta({ title: value })}
          />
          <LabeledInput
            label="Bottom CTA Button Label"
            value={layout.bottomCta.buttonLabel}
            onChange={(value) => updateBottomCta({ buttonLabel: value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LabeledInput
            label="Bottom CTA Subtitle"
            value={layout.bottomCta.subtitle}
            onChange={(value) => updateBottomCta({ subtitle: value })}
            multiline
            rows={2}
          />
          <LabeledInput
            label="Bottom CTA Button Link"
            value={layout.bottomCta.buttonHref}
            onChange={(value) => updateBottomCta({ buttonHref: value })}
          />
        </div>
        <MediaImageField
          label="Bottom CTA Chair Image"
          value={layout.bottomCta.image}
          onChange={(value) => updateBottomCta({ image: value })}
          previewClassName="h-40"
        />
      </CollapsibleSection>
    </section>
  );
}
