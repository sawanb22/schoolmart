import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import Login from '@/pages/login';
import { useWondergartenEnquiry } from '@/hooks/useWondergartenEnquiry';
import type { EnquiryOptions } from '@/lib/wondergarten-enquiry';
import { cn } from '@/lib/utils';
import { ActionButton } from './WondergartenActions';
import { SectionHeading } from './WondergartenLayout';
import type {
  WgContactConfig,
  WgConsultationChoiceItem,
} from './contactConfig';

type ContactFieldKey =
  | 'name'
  | 'institutionName'
  | 'email'
  | 'phone'
  | 'message'
  | 'consent';

type FieldErrors = Partial<Record<ContactFieldKey, string>>;

const FIELD_ORDER: ContactFieldKey[] = [
  'name',
  'institutionName',
  'email',
  'phone',
  'message',
  'consent',
];

function hasLineBreak(value: string): boolean {
  return /[\r\n]/.test(value);
}

function validateContactFields(
  values: {
    name: string;
    institutionName: string;
    email: string;
    phone: string;
    message: string;
    consent: boolean;
  },
  requireMessage = true
): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = values.name.trim();
  if (!trimmedName || trimmedName.length > 120 || hasLineBreak(trimmedName)) {
    errors.name = 'Enter your full name (1 to 120 characters on one line).';
  }

  const trimmedInstitution = values.institutionName.trim();
  if (trimmedInstitution.length > 150 || hasLineBreak(trimmedInstitution)) {
    errors.institutionName =
      'Institution name must be 150 characters or fewer on one line.';
  }

  const trimmedEmail = values.email.trim().toLowerCase();
  if (
    !trimmedEmail ||
    trimmedEmail.length > 120 ||
    hasLineBreak(trimmedEmail) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  ) {
    errors.email = 'Enter an email address in the format you@example.com.';
  }

  const trimmedPhone = values.phone.trim();
  const compactDigits = trimmedPhone.replace(/[()\s+-]/g, '');
  if (
    !trimmedPhone ||
    trimmedPhone.length > 30 ||
    hasLineBreak(trimmedPhone) ||
    !/^\d{7,15}$/.test(compactDigits)
  ) {
    errors.phone = 'Enter a phone number with 7 to 15 digits.';
  }

  const trimmedMessage = values.message.trim();
  if (requireMessage && !trimmedMessage) {
    errors.message = 'Share brief details about your kindergarten or enquiry.';
  } else if (trimmedMessage.length > 4000) {
    errors.message = 'Shorten your enquiry details to 4000 characters or fewer.';
  }

  if (values.consent !== true) {
    errors.consent = 'Confirm consent so our specialists can respond to your enquiry.';
  }

  return errors;
}

function pickInitialChoiceId(
  choices: WgConsultationChoiceItem[],
  requestedId?: string
): string {
  if (!choices.length) {
    return '';
  }
  const normalized = requestedId?.trim().toLowerCase();
  if (normalized) {
    const matched = choices.find((choice) => choice.id.toLowerCase() === normalized);
    if (matched) {
      return matched.id;
    }
  }
  return choices[0].id;
}

export interface ContactFormProps {
  config: WgContactConfig;
  initialChoiceId?: string;
  productOptions?: EnquiryOptions;
  isPreview?: boolean;
}

export function ContactForm({
  config,
  initialChoiceId,
  productOptions,
  isPreview = false,
}: ContactFormProps) {
  const visibleChoices = useMemo(
    () =>
      config.consultations.visible
        ? config.consultations.items.filter(
            (item) => item.visible && item.title.trim().length > 0
          )
        : [],
    [config.consultations.items, config.consultations.visible]
  );

  const [selectedChoiceId, setSelectedChoiceId] = useState<string>(() =>
    pickInitialChoiceId(visibleChoices, initialChoiceId)
  );

  const activeChoice = useMemo(
    () =>
      visibleChoices.find((choice) => choice.id === selectedChoiceId) ??
      visibleChoices[0] ??
      null,
    [selectedChoiceId, visibleChoices]
  );

  const enquiryOptions = useMemo<EnquiryOptions>(() => {
    if (!activeChoice) {
      return { intent: 'contact' };
    }
    return {
      intent: activeChoice.intent,
      selection: {
        kind: 'solution',
        id: activeChoice.id,
        label: activeChoice.title,
      },
    };
  }, [activeChoice]);

  const { input, setInput, status, error, submit, reset, onAuthenticated } =
    useWondergartenEnquiry(productOptions ?? enquiryOptions);

  const [dirtyFields, setDirtyFields] = useState<Partial<Record<ContactFieldKey, boolean>>>({});
  const [touchedFields, setTouchedFields] = useState<Partial<Record<ContactFieldKey, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [previewNotice, setPreviewNotice] = useState('');
  const [returnedFromAuth, setReturnedFromAuth] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const returnFocusRef = useRef(false);
  const submittingLockRef = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const institutionRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  const formHeadingId = useId();
  const baseId = useId();

  const fieldErrors = useMemo(
    () => validateContactFields(input, true),
    [input]
  );

  const shownErrors = useMemo(() => {
    const visible: FieldErrors = {};
    for (const key of FIELD_ORDER) {
      if ((touchedFields[key] || submitAttempted) && fieldErrors[key]) {
        visible[key] = fieldErrors[key];
      }
    }
    return visible;
  }, [fieldErrors, submitAttempted, touchedFields]);

  useEffect(() => {
    if (status === 'idle' && returnFocusRef.current) {
      nameRef.current?.focus();
      returnFocusRef.current = false;
    }
    if (status === 'success') {
      successHeadingRef.current?.focus();
    }
  }, [status, returnedFromAuth]);

  const updateInputField = <K extends keyof typeof input>(
    key: K,
    value: (typeof input)[K]
  ) => {
    setDirtyFields((prev) => ({ ...prev, [key]: true }));
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleFieldBlur = (key: ContactFieldKey) => {
    if (!dirtyFields[key] && !submitAttempted) {
      return;
    }
    setTouchedFields((prev) => ({ ...prev, [key]: true }));
    const nextError = fieldErrors[key];
    if (nextError) {
      setLiveAnnouncement(nextError);
    }
  };

  const focusFirstInvalid = (errorsToFocus: FieldErrors) => {
    const refs: Record<ContactFieldKey, HTMLElement | null> = {
      name: nameRef.current,
      institutionName: institutionRef.current,
      email: emailRef.current,
      phone: phoneRef.current,
      message: messageRef.current,
      consent: consentRef.current,
    };
    const firstKey = FIELD_ORDER.find((key) => Boolean(errorsToFocus[key]));
    if (firstKey) {
      refs[firstKey]?.focus();
    }
  };

  const runValidatedSubmit = async () => {
    if (isPreview) {
      setPreviewNotice('Submissions are disabled in CMS preview mode.');
      setLiveAnnouncement('Submissions are disabled in CMS preview mode.');
      return;
    }
    if (
      submittingLockRef.current ||
      status === 'submitting' ||
      status === 'success'
    ) {
      return;
    }

    setPreviewNotice('');
    setSubmitAttempted(true);
    const currentErrors = validateContactFields(input, true);
    const errorCount = Object.keys(currentErrors).length;
    if (errorCount > 0) {
      setLiveAnnouncement(
        errorCount === 1
          ? `Please fix 1 field: ${Object.values(currentErrors)[0]}`
          : `Please review ${errorCount} highlighted fields before sending.`
      );
      focusFirstInvalid(currentErrors);
      return;
    }

    submittingLockRef.current = true;
    try {
      const ok = await submit();
      if (ok) {
        setReturnedFromAuth(false);
        setLiveAnnouncement(config.form.successTitle);
      }
    } finally {
      submittingLockRef.current = false;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runValidatedSubmit();
  };

  const handleBackFromAuth = () => {
    returnFocusRef.current = true;
    onAuthenticated();
    setLiveAnnouncement('Returned to your preserved details.');
  };

  const handleAuthenticated = () => {
    returnFocusRef.current = true;
    setReturnedFromAuth(true);
    onAuthenticated();
    setLiveAnnouncement('Signed in. Your enquiry details are preserved and ready to send.');
  };

  const handleReset = () => {
    reset();
    setDirtyFields({});
    setTouchedFields({});
    setSubmitAttempted(false);
    setPreviewNotice('');
    setReturnedFromAuth(false);
    setLiveAnnouncement('Enquiry form cleared.');
  };

  const nameHintId = `${baseId}-name-hint`;
  const nameErrorId = `${baseId}-name-error`;
  const institutionErrorId = `${baseId}-institution-error`;
  const emailHintId = `${baseId}-email-hint`;
  const emailErrorId = `${baseId}-email-error`;
  const phoneHintId = `${baseId}-phone-hint`;
  const phoneErrorId = `${baseId}-phone-error`;
  const messageHintId = `${baseId}-message-hint`;
  const messageErrorId = `${baseId}-message-error`;
  const consentErrorId = `${baseId}-consent-error`;

  return (
    <div className="wg-contact-form-panel" data-testid="wg-contact-form-panel">
      <SectionHeading
        id={formHeadingId}
        as="h2"
        eyebrow={config.form.heading.eyebrow}
        title={config.form.heading.title}
        subtitle={config.form.heading.subtitle}
      />

      <p className="wg-visually-hidden" role="status" aria-live="polite">
        {liveAnnouncement}
      </p>

      {isPreview ? (
        <div className="wg-contact-banner wg-contact-banner--info mt-4" role="status">
          <p className="text-sm font-semibold">
            Preview mode: you can review all consultation options and fields here. Live
            enquiry submission is disabled in preview.
          </p>
        </div>
      ) : null}

      {previewNotice ? (
        <div className="wg-contact-banner wg-contact-banner--info mt-4" role="status">
          <p className="text-sm font-semibold">{previewNotice}</p>
        </div>
      ) : null}

      {returnedFromAuth && status === 'idle' ? (
        <div className="wg-contact-banner wg-contact-banner--info mt-4" role="status">
          <p className="text-sm font-semibold">
            Signed in cleanly. Your consultation focus and typed details remain below — press{' '}
            <span>{config.form.submitLabel}</span> to finish sending.
          </p>
        </div>
      ) : null}

      {status === 'success' ? (
        <div
          className="wg-contact-banner wg-contact-banner--success mt-5"
          role="status"
          data-testid="wg-contact-success"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-2">
              <h3
                ref={successHeadingRef}
                tabIndex={-1}
                className="text-lg font-bold text-[#14532d] focus:outline-none"
              >
                {config.form.successTitle}
              </h3>
              <p className="text-sm leading-relaxed">{config.form.successMessage}</p>
              <dl className="grid gap-1 rounded-xl border border-[#166534]/20 bg-white/80 p-3 text-xs text-[#14532d]">
                {activeChoice ? (
                  <div className="flex flex-wrap gap-1">
                    <dt className="font-bold">Consultation focus:</dt>
                    <dd>{activeChoice.title}</dd>
                  </div>
                ) : null}
                {input.email.trim() ? (
                  <div className="flex flex-wrap gap-1">
                    <dt className="font-bold">Contact email:</dt>
                    <dd>{input.email.trim()}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="pt-2">
                <ActionButton variant="outline" type="button" onClick={handleReset}>
                  {config.form.resetLabel}
                </ActionButton>
              </div>
            </div>
          </div>
        </div>
      ) : status === 'auth-required' ? (
        <div className="wg-contact-auth-wrap" data-testid="wg-contact-auth-required" onKeyDown={(event) => { if (event.key === 'Escape' && !event.defaultPrevented) handleBackFromAuth(); }}>
          <div className="wg-contact-banner wg-contact-banner--info" role="status">
            <p className="text-sm font-bold">Sign in to complete your enquiry</p>
            <p className="text-sm leading-relaxed">
              Your consultation choice, contact details, and message are preserved in this
              tab. Sign in or create a Schoolmart account below to send them cleanly.
            </p>
            <div>
              <button
                type="button"
                onClick={handleBackFromAuth}
                className="text-xs font-bold underline underline-offset-2"
              >
                Back to enquiry details
              </button>
            </div>
          </div>
          <Login onAuthenticated={handleAuthenticated} />
        </div>
      ) : (
        <form
          method="post"
          action="/api/inquiries"
          noValidate
          onSubmit={handleSubmit}
          aria-labelledby={formHeadingId}
          className="wg-contact-form"
        >
          {visibleChoices.length > 0 ? (
            <fieldset className="wg-contact-choices-fieldset">
              <legend className="wg-contact-choices-legend">
                {config.form.consultationFieldLabel}
              </legend>
              <div className="wg-contact-choices-grid">
                {visibleChoices.map((choice) => {
                  const choiceId = `${baseId}-choice-${choice.id}`;
                  const checked = activeChoice?.id === choice.id;
                  return (
                    <label
                      key={choice.id}
                      htmlFor={choiceId}
                      className="wg-contact-choice-option"
                    >
                      <input
                        id={choiceId}
                        type="radio"
                        name="consultationChoice"
                        value={choice.id}
                        checked={checked}
                        onChange={() => setSelectedChoiceId(choice.id)}
                        className="wg-contact-choice-radio"
                      />
                      <span className="wg-contact-choice-text">
                        <span className="wg-contact-choice-title">{choice.title}</span>
                        {choice.description.trim() ? (
                          <span className="wg-contact-choice-desc">
                            {choice.description}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
              {activeChoice?.responseNote.trim() ? (
                <p className="wg-contact-choice-note">{activeChoice.responseNote}</p>
              ) : null}
            </fieldset>
          ) : config.consultations.visible && config.consultations.emptyMessage.trim() ? (
            <p className="text-sm text-[var(--wg-ink-body)]">
              {config.consultations.emptyMessage}
            </p>
          ) : null}

          {status === 'error' && error ? (
            <div
              className="wg-contact-banner wg-contact-banner--error"
              role="alert"
              data-testid="wg-contact-submit-error"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-bold">{error}</p>
                  <p className="text-xs leading-relaxed">
                    All your details remain filled in below so you can fix anything needed or
                    retry right away.
                  </p>
                  <div>
                    <ActionButton
                      variant="navy"
                      size="sm"
                      type="button"
                      disabled={isPreview}
                      onClick={() => void runValidatedSubmit()}
                    >
                      Try Sending Again
                    </ActionButton>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="wg-contact-fields-grid">
            <div
              className={cn(
                'wg-contact-field',
                shownErrors.name && 'wg-contact-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-name`} className="wg-contact-label">
                <span>{config.form.nameLabel}</span>
                <span aria-hidden="true" className="wg-contact-required-mark">
                  *
                </span>
              </label>
              <span id={nameHintId} className="wg-contact-hint">
                Single line, up to 120 characters.
              </span>
              <input
                ref={nameRef}
                id={`${baseId}-name`}
                name="name"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                maxLength={120}
                value={input.name}
                onChange={(e) => updateInputField('name', e.target.value)}
                onBlur={() => handleFieldBlur('name')}
                aria-invalid={shownErrors.name ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.name ? `${nameHintId} ${nameErrorId}` : nameHintId
                }
                className="wg-contact-input"
              />
              {shownErrors.name ? (
                <p id={nameErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.name}</span>
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                'wg-contact-field',
                shownErrors.institutionName && 'wg-contact-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-institution`} className="wg-contact-label">
                <span>{config.form.institutionLabel}</span>
              </label>
              <span id={`${baseId}-institution-hint`} className="wg-contact-hint">
                Preschool, trust, or school name if already finalised.
              </span>
              <input
                ref={institutionRef}
                id={`${baseId}-institution`}
                name="institutionName"
                type="text"
                autoComplete="organization"
                enterKeyHint="next"
                maxLength={150}
                value={input.institutionName}
                onChange={(e) => updateInputField('institutionName', e.target.value)}
                onBlur={() => handleFieldBlur('institutionName')}
                aria-invalid={shownErrors.institutionName ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.institutionName
                    ? `${baseId}-institution-hint ${institutionErrorId}`
                    : `${baseId}-institution-hint`
                }
                className="wg-contact-input"
              />
              {shownErrors.institutionName ? (
                <p id={institutionErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.institutionName}</span>
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                'wg-contact-field',
                shownErrors.email && 'wg-contact-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-email`} className="wg-contact-label">
                <span>{config.form.emailLabel}</span>
                <span aria-hidden="true" className="wg-contact-required-mark">
                  *
                </span>
              </label>
              <span id={emailHintId} className="wg-contact-hint">
                Format: you@example.com
              </span>
              <input
                ref={emailRef}
                id={`${baseId}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                maxLength={120}
                value={input.email}
                onChange={(e) => updateInputField('email', e.target.value)}
                onBlur={() => handleFieldBlur('email')}
                aria-invalid={shownErrors.email ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.email ? `${emailHintId} ${emailErrorId}` : emailHintId
                }
                className="wg-contact-input"
              />
              {shownErrors.email ? (
                <p id={emailErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.email}</span>
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                'wg-contact-field',
                shownErrors.phone && 'wg-contact-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-phone`} className="wg-contact-label">
                <span>{config.form.phoneLabel}</span>
                <span aria-hidden="true" className="wg-contact-required-mark">
                  *
                </span>
              </label>
              <span id={phoneHintId} className="wg-contact-hint">
                Include country or STD code (7 to 15 digits).
              </span>
              <input
                ref={phoneRef}
                id={`${baseId}-phone`}
                name="phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                enterKeyHint="next"
                maxLength={30}
                value={input.phone}
                onChange={(e) => updateInputField('phone', e.target.value)}
                onBlur={() => handleFieldBlur('phone')}
                aria-invalid={shownErrors.phone ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.phone ? `${phoneHintId} ${phoneErrorId}` : phoneHintId
                }
                className="wg-contact-input"
              />
              {shownErrors.phone ? (
                <p id={phoneErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.phone}</span>
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                'wg-contact-field wg-contact-field--full',
                shownErrors.message && 'wg-contact-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-message`} className="wg-contact-label">
                <span>{config.form.messageLabel}</span>
                <span aria-hidden="true" className="wg-contact-required-mark">
                  *
                </span>
              </label>
              <span id={messageHintId} className="wg-contact-hint">
                {config.form.messagePlaceholder}
              </span>
              <textarea
                ref={messageRef}
                id={`${baseId}-message`}
                name="message"
                required
                rows={4}
                enterKeyHint="done"
                maxLength={4000}
                value={input.message}
                onChange={(e) => updateInputField('message', e.target.value)}
                onBlur={() => handleFieldBlur('message')}
                aria-invalid={shownErrors.message ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.message
                    ? `${messageHintId} ${messageErrorId}`
                    : messageHintId
                }
                className="wg-contact-textarea"
              />
              {shownErrors.message ? (
                <p id={messageErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.message}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div
            className={cn(
              'wg-contact-consent-row',
              shownErrors.consent && 'wg-contact-consent-row--invalid'
            )}
          >
            <input
              ref={consentRef}
              id={`${baseId}-consent`}
              name="consent"
              type="checkbox"
              required
              checked={input.consent}
              onChange={(e) => {
                setDirtyFields((prev) => ({ ...prev, consent: true }));
                setTouchedFields((prev) => ({ ...prev, consent: true }));
                setInput((prev) => ({ ...prev, consent: e.target.checked }));
              }}
              aria-invalid={shownErrors.consent ? 'true' : 'false'}
              aria-describedby={shownErrors.consent ? consentErrorId : undefined}
              className="wg-contact-checkbox"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <label htmlFor={`${baseId}-consent`} className="wg-contact-consent-label">
                <span>{config.form.consentLabel}</span>{' '}
                <span aria-hidden="true" className="wg-contact-required-mark">
                  *
                </span>
              </label>
              {shownErrors.consent ? (
                <p id={consentErrorId} className="wg-contact-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.consent}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="wg-contact-submit-row">
            <ActionButton
              type="submit"
              variant="navy"
              size="lg"
              disabled={isPreview || status === 'submitting'}
              aria-busy={status === 'submitting' || undefined}
              icon={
                status === 'submitting' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight size={17} />
                )
              }
              iconPosition="end"
              className="wg-contact-submit-btn"
            >
              {status === 'submitting'
                ? config.form.submittingLabel
                : isPreview
                  ? 'Submissions Disabled in Preview'
                  : config.form.submitLabel}
            </ActionButton>

            {config.form.responseNote.trim() ? (
              <p className="text-xs leading-relaxed text-[var(--wg-ink-muted)] sm:max-w-xs">
                {config.form.responseNote}
              </p>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}

export default ContactForm;
