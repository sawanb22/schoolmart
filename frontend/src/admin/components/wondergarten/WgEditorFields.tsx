import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '@/admin/api/client';
import MediaImageField from '@/admin/components/MediaImageField';
import type { WgLinkField, WgMediaField } from '@/components/wondergarten/contracts';
import { resolveMediaUrl } from '@/lib/media-url';
import { safeHref } from '@/lib/richtext-normalizer';
import { cn } from '@/lib/utils';

type LinkClassification =
  | { kind: 'empty'; badge: null; isUnsafe: false }
  | { kind: 'internal' | 'anchor' | 'external'; badge: string; isUnsafe: false }
  | { kind: 'unsafe'; badge: string; isUnsafe: true };

function classifyLinkHref(rawHref: string): LinkClassification {
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return { kind: 'empty', badge: null, isUnsafe: false };
  }
  const validated = safeHref(trimmed);
  if (!validated) {
    return { kind: 'unsafe', badge: 'Unsafe or invalid URL', isUnsafe: true };
  }
  if (validated.startsWith('#')) {
    return { kind: 'anchor', badge: 'Section anchor', isUnsafe: false };
  }
  if (validated.startsWith('/')) {
    return { kind: 'internal', badge: 'Internal link', isUnsafe: false };
  }
  return { kind: 'external', badge: 'External URL', isUnsafe: false };
}

function getSafeDocumentFilename(fileUrl: string): string {
  if (!fileUrl) return '';
  const withoutQueryOrHash = fileUrl.split('?')[0].split('#')[0];
  const rawFilename = withoutQueryOrHash.split('/').pop() || fileUrl;
  try {
    return decodeURIComponent(rawFilename);
  } catch {
    return rawFilename;
  }
}

export interface WgEditorSectionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  defaultOpen?: boolean;
  lazyMount?: boolean;
  children: ReactNode;
  className?: string;
}

export function WgEditorSection({
  title,
  subtitle,
  badge,
  visible,
  onVisibleChange,
  defaultOpen = false,
  lazyMount = false,
  children,
  className,
}: WgEditorSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const visibilityId = useId();

  return (
    <details
      open={isOpen}
      onToggle={(event) => {
        setIsOpen(event.currentTarget.open);
      }}
      className={cn(
        'group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs',
        visible === false && 'opacity-85',
        className
      )}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50/80 px-5 py-4 transition hover:bg-slate-100/70 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h5 className="text-sm font-black text-slate-900">{title}</h5>
            {badge && (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                {badge}
              </span>
            )}
            {visible === false && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Hidden
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {onVisibleChange && (
            <label
              htmlFor={visibilityId}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                  event.stopPropagation();
                }
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <input
                id={visibilityId}
                type="checkbox"
                checked={visible ?? true}
                aria-label={`Show ${title} section`}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === ' ' || event.key === 'Enter') {
                    event.stopPropagation();
                  }
                }}
                onChange={(event) => onVisibleChange(event.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
              />
              <span>Visible</span>
            </label>
          )}
          <ChevronDown
            className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </div>
      </summary>
      {(!lazyMount || isOpen) && (
        <div className="space-y-5 border-t border-slate-100 p-5">{children}</div>
      )}
    </details>
  );
}

export interface WgTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  helperText?: string;
  error?: string;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function WgTextField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
  helperText,
  error,
  maxLength,
  required = false,
  disabled = false,
  className,
}: WgTextFieldProps) {
  const fieldId = useId();
  const helperId = useId();
  const errorId = useId();

  const describedBy = [helperText ? helperId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  const inputClasses = cn(
    'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500',
    error
      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
      : 'border-gray-200 focus:border-blue-500 focus:ring-blue-500/20'
  );

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center gap-0.5">
        <label htmlFor={fieldId} className="block text-xs font-bold text-slate-700">
          {label}
        </label>
        {required && (
          <span className="text-xs font-bold text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </div>
      {multiline ? (
        <textarea
          id={fieldId}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(inputClasses, 'resize-y')}
        />
      ) : (
        <input
          id={fieldId}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={inputClasses}
        />
      )}
      {helperText && (
        <p id={helperId} className="text-[11px] text-slate-500">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export interface WgLinkFieldEditorProps {
  label: string;
  value: WgLinkField;
  onChange: (next: WgLinkField) => void;
  showVisibilityToggle?: boolean;
  showNewTabToggle?: boolean;
  urlPlaceholder?: string;
  error?: string;
  className?: string;
}

export function WgLinkFieldEditor({
  label,
  value,
  onChange,
  showVisibilityToggle = false,
  showNewTabToggle = false,
  urlPlaceholder = '/design-planning or https://...',
  error,
  className,
}: WgLinkFieldEditorProps) {
  const groupLabelId = useId();
  const labelInputId = useId();
  const hrefInputId = useId();
  const classificationId = useId();
  const errorId = useId();
  const visibilityId = useId();
  const newTabId = useId();

  const classification = classifyLinkHref(value.href);
  const trimmedError = error?.trim() || '';
  const hasCustomError = Boolean(trimmedError);
  const hasValue = value.href.trim().length > 0;
  const isInvalid = classification.isUnsafe || hasCustomError;

  const displayedBadge =
    hasCustomError && hasValue
      ? classification.isUnsafe
        ? classification.badge
        : 'Invalid link'
      : classification.badge;

  const badgeToneClass =
    classification.kind === 'unsafe' || (hasCustomError && hasValue)
      ? 'bg-red-100 text-red-700 border-red-200'
      : classification.kind === 'external'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : classification.kind === 'anchor'
          ? 'bg-slate-100 text-slate-700 border-slate-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  const describedBy =
    [displayedBadge ? classificationId : null, hasCustomError ? errorId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div
      role="group"
      aria-labelledby={groupLabelId}
      className={cn(
        'space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          id={groupLabelId}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800"
        >
          <Link2 className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          {label}
        </span>

        {displayedBadge && (
          <span
            id={classificationId}
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
              badgeToneClass
            )}
          >
            {displayedBadge}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={labelInputId} className="block text-xs font-bold text-slate-700">
            Link Label
          </label>
          <input
            id={labelInputId}
            type="text"
            value={value.label}
            onChange={(event) => onChange({ ...value, label: event.target.value })}
            placeholder="e.g. Explore Our Solutions"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={hrefInputId} className="block text-xs font-bold text-slate-700">
            Destination URL
          </label>
          <input
            id={hrefInputId}
            type="text"
            value={value.href}
            onChange={(event) => onChange({ ...value, href: event.target.value })}
            placeholder={urlPlaceholder}
            aria-invalid={isInvalid}
            aria-describedby={describedBy}
            className={cn(
              'w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800 shadow-2xs transition focus:outline-none focus:ring-2',
              isInvalid
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                : 'border-gray-200 focus:border-blue-500 focus:ring-blue-500/20'
            )}
          />
        </div>
      </div>

      {hasCustomError && (
        <p id={errorId} className="text-xs font-semibold text-red-600">
          {trimmedError}
        </p>
      )}

      {(showVisibilityToggle || showNewTabToggle) && (
        <div className="flex flex-wrap items-center gap-4 pt-1">
          {showVisibilityToggle && (
            <label
              htmlFor={visibilityId}
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <input
                id={visibilityId}
                type="checkbox"
                checked={value.visible ?? true}
                onChange={(event) => onChange({ ...value, visible: event.target.checked })}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
              />
              <span>Show link</span>
            </label>
          )}
          {showNewTabToggle && (
            <label
              htmlFor={newTabId}
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <input
                id={newTabId}
                type="checkbox"
                checked={Boolean(value.openInNewTab)}
                onChange={(event) =>
                  onChange({ ...value, openInNewTab: event.target.checked })
                }
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
              />
              <span>Open in new tab</span>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

export interface WgMediaPickerFieldProps {
  label: string;
  value: WgMediaField;
  onChange: (next: WgMediaField) => void;
  previewClassName?: string;
  altPlaceholder?: string;
  showAltField?: boolean;
  className?: string;
}

export function WgMediaPickerField({
  label,
  value,
  onChange,
  previewClassName,
  altPlaceholder = 'Describe what is shown in the image for screen readers',
  showAltField = true,
  className,
}: WgMediaPickerFieldProps) {
  const altInputId = useId();
  const latestValueRef = useRef<WgMediaField>(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  return (
    <div className={cn('space-y-3', className)}>
      <MediaImageField
        label={label}
        value={value?.src ?? ''}
        onChange={(nextSrc) => {
          const next = { ...latestValueRef.current, src: nextSrc };
          latestValueRef.current = next;
          onChange(next);
        }}
        previewClassName={previewClassName}
      />

      {showAltField && (
        <div className="space-y-1">
          <label htmlFor={altInputId} className="block text-xs font-bold text-slate-700">
            Alt Text
          </label>
          <input
            id={altInputId}
            type="text"
            value={value?.alt ?? ''}
            onChange={(event) => {
              const next = { ...latestValueRef.current, alt: event.target.value };
              latestValueRef.current = next;
              onChange(next);
            }}
            placeholder={altPlaceholder}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-2xs transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      )}
    </div>
  );
}

export interface WgDocumentUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  accept?: string;
  uploadAriaLabel?: string;
  className?: string;
}

export function WgDocumentUploadField({
  label,
  value,
  onChange,
  helperText,
  accept = '.pdf,application/pdf',
  uploadAriaLabel,
  className,
}: WgDocumentUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputId = useId();
  const helperId = useId();
  const errorId = useId();
  const unsafeErrorId = useId();

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (file: File) => {
    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/pages/upload-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (typeof data?.url === 'string' && data.url) {
        onChange(data.url);
      } else {
        setUploadError('Upload succeeded but server did not return a file URL.');
      }
    } catch (err: unknown) {
      const serverMsg = (err as { response?: { data?: { error?: string } } })?.response?.data
        ?.error;
      setUploadError(serverMsg || 'PDF upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const trimmedValue = value.trim();
  const safeValue = trimmedValue ? safeHref(trimmedValue) : null;
  const validDocumentUrl =
    safeValue && /^(?:\/(?!\/)|https?:)/i.test(safeValue) ? safeValue : null;
  const displayFilename = getSafeDocumentFilename(trimmedValue);
  const isUnsafeUrl = Boolean(trimmedValue && !validDocumentUrl);

  const describedBy = [
    helperText ? helperId : null,
    isUnsafeUrl ? unsafeErrorId : null,
    uploadError ? errorId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={urlInputId} className="block text-xs font-bold text-slate-700">
        {label}
      </label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={urlInputId}
          type="text"
          value={value}
          onChange={(event) => {
            if (uploadError) setUploadError('');
            onChange(event.target.value);
          }}
          placeholder="/uploads/documents/kindergarten-catalogue.pdf"
          aria-invalid={Boolean(uploadError || isUnsafeUrl)}
          aria-describedby={describedBy}
          className={cn(
            'min-w-0 flex-1 rounded-xl border bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800 shadow-2xs transition focus:outline-none focus:ring-2',
            uploadError || isUnsafeUrl
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-gray-200 focus:border-blue-500 focus:ring-blue-500/20'
          )}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{uploading ? 'Uploading...' : 'Upload PDF'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          aria-label={uploadAriaLabel || `Upload PDF file for ${label}`}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleFileChange(file);
            }
            event.target.value = '';
          }}
        />
      </div>

      {helperText && (
        <p id={helperId} className="text-[11px] text-slate-500">
          {helperText}
        </p>
      )}

      {validDocumentUrl && (
        <div className="flex items-center gap-2 pt-1 text-xs text-blue-700">
          <FileText className="h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />
          <span className="font-semibold text-slate-500">Current file:</span>
          <a
            href={resolveMediaUrl(validDocumentUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate font-medium underline hover:text-blue-900"
            title={displayFilename}
          >
            {displayFilename || validDocumentUrl}
          </a>
        </div>
      )}

      {isUnsafeUrl && (
        <p id={unsafeErrorId} className="text-xs font-semibold text-red-600">
          Unsafe or invalid document URL. Provide a relative / path (e.g. /uploads/...) or https:// URL.
        </p>
      )}

      {uploadError && (
        <p id={errorId} className="text-xs font-semibold text-red-600">
          {uploadError}
        </p>
      )}
    </div>
  );
}

export interface WgRepeatableListEditorProps<T extends { id: string; visible?: boolean }> {
  title: string;
  items: T[];
  itemLabel: (item: T, index: number) => string;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onMove?: (fromIndex: number, toIndex: number) => void;
  onToggleVisible?: (index: number, visible: boolean) => void;
  renderItem: (item: T, index: number) => ReactNode;
  addLabel?: string;
  emptyMessage?: string;
  className?: string;
}

export function WgRepeatableListEditor<T extends { id: string; visible?: boolean }>({
  title,
  items,
  itemLabel,
  onAdd,
  onRemove,
  onMove,
  onToggleVisible,
  renderItem,
  addLabel = 'Add Item',
  emptyMessage = 'No items configured yet.',
  className,
}: WgRepeatableListEditorProps<T>) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h6 className="text-xs font-black uppercase tracking-wider text-slate-700">
            {title}
          </h6>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
            {items.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{addLabel}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
          <FolderOpen className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{emptyMessage}</span>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => {
            const label = itemLabel(item, index).trim() || `Item #${index + 1}`;
            const isItemVisible = item.visible !== false;

            return (
              <div
                key={item.id}
                className={cn(
                  'space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4',
                  !isItemVisible && 'opacity-80'
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-800">{label}</span>
                    {!isItemVisible && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Hidden
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {onToggleVisible && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={isItemVisible}
                          aria-label={`Show ${label}`}
                          onChange={(event) => onToggleVisible(index, event.target.checked)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
                        />
                        <span>Visible</span>
                      </label>
                    )}

                    {onMove && (
                      <>
                        <button
                          type="button"
                          onClick={() => onMove(index, index - 1)}
                          disabled={index === 0}
                          aria-label={`Move ${label} up`}
                          title="Move up"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(index, index + 1)}
                          disabled={index === items.length - 1}
                          aria-label={`Move ${label} down`}
                          title="Move down"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      aria-label={`Remove ${label}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                {renderItem(item, index)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
