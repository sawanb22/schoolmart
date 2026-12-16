import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  PackageCheck,
} from 'lucide-react';
import Login from '@/pages/login';
import { useWondergartenEnquiry } from '@/hooks/useWondergartenEnquiry';
import { cn } from '@/lib/utils';
import {
  plannerBrief,
  type EnquiryInput,
  type EnquiryOptions,
} from '@/lib/wondergarten-enquiry';
import type { WgPlannerInputState } from './contracts';
import { ActionButton, WondergartenLink } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import {
  cleanOptionList,
  cleanPlannerPackageSlug,
  countCompletedPlannerParameters,
  EMPTY_PLANNER_STATE,
  resolvePlannerFallbackHref,
  type WgPlannerConfig,
} from './plannerConfig';
import './planner.css';

type PlannerValidationKey =
  | 'projectType'
  | 'studentCapacity'
  | 'floorArea'
  | 'classroomCount'
  | 'requiredRooms'
  | 'budgetRange'
  | 'notes'
  | 'name'
  | 'institutionName'
  | 'email'
  | 'phone'
  | 'consent';

type ValidationErrors = Partial<Record<PlannerValidationKey, string>>;

const FIELD_ORDER: PlannerValidationKey[] = [
  'projectType',
  'studentCapacity',
  'floorArea',
  'classroomCount',
  'requiredRooms',
  'budgetRange',
  'notes',
  'name',
  'institutionName',
  'email',
  'phone',
  'consent',
];

function hasLineBreak(value: string): boolean {
  return /[\r\n]/.test(value);
}

function normalizePlannerState(planner?: WgPlannerInputState): WgPlannerInputState {
  if (!planner) {
    return {
      ...EMPTY_PLANNER_STATE,
      requiredRooms: [],
    };
  }
  return {
    projectType: planner.projectType ?? '',
    studentCapacity: planner.studentCapacity ?? '',
    floorArea: planner.floorArea ?? '',
    classroomCount: planner.classroomCount ?? '',
    requiredRooms: Array.isArray(planner.requiredRooms) ? [...planner.requiredRooms] : [],
    budgetRange: planner.budgetRange ?? '',
    notes: planner.notes ?? '',
  };
}

function validatePlannerForm(
  input: EnquiryInput,
  plan: WgPlannerInputState,
  selection?: EnquiryOptions['selection']
): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!plan.projectType.trim() || plan.projectType.trim().length > 100 || hasLineBreak(plan.projectType)) {
    errors.projectType = 'Select a project type.';
  }
  if (!plan.studentCapacity.trim() || plan.studentCapacity.trim().length > 100 || hasLineBreak(plan.studentCapacity)) {
    errors.studentCapacity = 'Select an expected student capacity.';
  }
  if (!plan.floorArea.trim() || plan.floorArea.trim().length > 100 || hasLineBreak(plan.floorArea)) {
    errors.floorArea = 'Select an approximate floor area.';
  }
  if (!plan.classroomCount.trim() || plan.classroomCount.trim().length > 100 || hasLineBreak(plan.classroomCount)) {
    errors.classroomCount = 'Select a classroom count.';
  }
  const cleanRooms = [...new Set(plan.requiredRooms.map((item) => item.trim()).filter(Boolean))];
  if (cleanRooms.length === 0) {
    errors.requiredRooms = 'Choose at least one required room or space.';
  }
  if (!plan.budgetRange.trim() || plan.budgetRange.trim().length > 100 || hasLineBreak(plan.budgetRange)) {
    errors.budgetRange = 'Select an estimated budget range.';
  }

  const trimmedNotes = (plan.notes ?? '').trim();
  const baseOverheadLength = selection
    ? selection.label.length + selection.id.length + 120
    : 120;
  if (trimmedNotes.length + baseOverheadLength > 4500) {
    errors.notes = 'Shorten your brief notes so the combined brief fits within the limit.';
  }

  const trimmedName = input.name.trim();
  if (!trimmedName || trimmedName.length > 120 || hasLineBreak(trimmedName)) {
    errors.name = 'Enter your full name (1 to 120 characters on one line).';
  }

  const trimmedInstitution = input.institutionName.trim();
  if (trimmedInstitution.length > 150 || hasLineBreak(trimmedInstitution)) {
    errors.institutionName = 'School or trust name must be 150 characters or fewer on one line.';
  }

  const trimmedEmail = input.email.trim().toLowerCase();
  if (
    !trimmedEmail ||
    trimmedEmail.length > 120 ||
    hasLineBreak(trimmedEmail) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  ) {
    errors.email = 'Enter an email address in the format you@example.com.';
  }

  const trimmedPhone = input.phone.trim();
  const compactDigits = trimmedPhone.replace(/[()\s+-]/g, '');
  if (
    !trimmedPhone ||
    trimmedPhone.length > 30 ||
    hasLineBreak(trimmedPhone) ||
    !/^\d{7,15}$/.test(compactDigits)
  ) {
    errors.phone = 'Enter a phone number with 7 to 15 digits.';
  }

  if (input.consent !== true) {
    errors.consent = 'Confirm consent so our specialists can review your brief and respond.';
  }

  return errors;
}

function buildSafeBriefPreview(plan: WgPlannerInputState): {
  isComplete: boolean;
  text: string;
} {
  try {
    return {
      isComplete: true,
      text: plannerBrief(plan),
    };
  } catch {
    const rooms = [...new Set(plan.requiredRooms.map((room) => room.trim()).filter(Boolean))];
    return {
      isComplete: false,
      text: [
        'Kindergarten project brief',
        `Project type: ${plan.projectType.trim() || 'Not selected yet'}`,
        `Student capacity: ${plan.studentCapacity.trim() || 'Not selected yet'}`,
        `Floor area: ${plan.floorArea.trim() || 'Not selected yet'}`,
        `Classrooms: ${plan.classroomCount.trim() || 'Not selected yet'}`,
        `Required rooms: ${rooms.length > 0 ? rooms.join(', ') : 'Choose at least one room'}`,
        `Budget: ${plan.budgetRange.trim() || 'Not selected yet'}`,
        plan.notes?.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }
}

interface PlannerWorkspaceProps {
  config: WgPlannerConfig;
  activePackage: { slug: string; label: string } | null;
  onClearPackage: (preservedInput: EnquiryInput) => void;
  initialInput: EnquiryInput;
  restoreDraft?: boolean;
  isPreview: boolean;
  publishedPaths?: ReadonlySet<string>;
}

function PlannerWorkspace({
  config,
  activePackage,
  onClearPackage,
  initialInput,
  restoreDraft,
  isPreview,
  publishedPaths,
}: PlannerWorkspaceProps) {
  const { plannerInputs, submission } = config;
  const copy = submission.copy;

  const projectTypeOptions = useMemo(
    () => cleanOptionList(plannerInputs.projectTypeOptions),
    [plannerInputs.projectTypeOptions]
  );
  const capacityOptions = useMemo(
    () => cleanOptionList(plannerInputs.capacityOptions),
    [plannerInputs.capacityOptions]
  );
  const floorAreaOptions = useMemo(
    () => cleanOptionList(plannerInputs.floorAreaOptions),
    [plannerInputs.floorAreaOptions]
  );
  const classroomCountOptions = useMemo(
    () => cleanOptionList(plannerInputs.classroomCountOptions),
    [plannerInputs.classroomCountOptions]
  );
  const requiredRoomOptions = useMemo(
    () => cleanOptionList(plannerInputs.requiredRoomOptions),
    [plannerInputs.requiredRoomOptions]
  );
  const budgetRangeOptions = useMemo(
    () => cleanOptionList(plannerInputs.budgetRangeOptions),
    [plannerInputs.budgetRangeOptions]
  );

  const enquiryOptions = useMemo<EnquiryOptions>(
    () =>
      activePackage
        ? {
            intent: 'planner',
            selection: {
              kind: 'package',
              id: activePackage.slug,
              label: activePackage.label,
            },
          }
        : { intent: 'planner' },
    [activePackage]
  );

  const { input, setInput, status, error, submit, reset, onAuthenticated } =
    useWondergartenEnquiry(enquiryOptions, initialInput, restoreDraft);

  const plan = useMemo(() => normalizePlannerState(input.planner), [input.planner]);

  const [dirtyFields, setDirtyFields] = useState<Partial<Record<PlannerValidationKey, boolean>>>(
    {}
  );
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<PlannerValidationKey, boolean>>
  >({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [previewNotice, setPreviewNotice] = useState('');
  const [returnedFromAuth, setReturnedFromAuth] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [briefCopied, setBriefCopied] = useState(false);

  const returnFocusRef = useRef(false);
  const submittingLockRef = useRef(false);
  const projectTypeFirstRef = useRef<HTMLInputElement>(null);
  const capacityFirstRef = useRef<HTMLInputElement>(null);
  const floorAreaFirstRef = useRef<HTMLInputElement>(null);
  const classroomFirstRef = useRef<HTMLInputElement>(null);
  const roomsFirstRef = useRef<HTMLInputElement>(null);
  const budgetFirstRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const institutionRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (restoreDraft === false) projectTypeFirstRef.current?.focus();
  }, [restoreDraft]);

  const baseId = useId();
  const parametersHeadingId = useId();
  const briefHeadingId = useId();
  const contactHeadingId = useId();

  const briefPreview = useMemo(() => buildSafeBriefPreview(plan), [plan]);
  const completedCount = useMemo(() => countCompletedPlannerParameters(plan), [plan]);

  const fieldErrors = useMemo(
    () => validatePlannerForm(input, plan, enquiryOptions.selection),
    [enquiryOptions.selection, input, plan]
  );

  const shownErrors = useMemo(() => {
    const visible: ValidationErrors = {};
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

  const updatePlannerField = <K extends keyof WgPlannerInputState>(
    key: K,
    value: WgPlannerInputState[K],
    validationKey: PlannerValidationKey
  ) => {
    setDirtyFields((prev) => ({ ...prev, [validationKey]: true }));
    setTouchedFields((prev) => ({ ...prev, [validationKey]: true }));
    setInput((prev) => ({
      ...prev,
      planner: {
        ...normalizePlannerState(prev.planner),
        [key]: value,
      },
    }));
  };

  const toggleRequiredRoom = (room: string) => {
    setDirtyFields((prev) => ({ ...prev, requiredRooms: true }));
    setTouchedFields((prev) => ({ ...prev, requiredRooms: true }));
    setInput((prev) => {
      const current = normalizePlannerState(prev.planner);
      const exists = current.requiredRooms.includes(room);
      const nextRooms = exists
        ? current.requiredRooms.filter((item) => item !== room)
        : [...current.requiredRooms, room];
      return {
        ...prev,
        planner: {
          ...current,
          requiredRooms: nextRooms,
        },
      };
    });
  };

  const updateContactField = <K extends 'name' | 'institutionName' | 'email' | 'phone'>(
    key: K,
    value: string
  ) => {
    setDirtyFields((prev) => ({ ...prev, [key]: true }));
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleFieldBlur = (key: PlannerValidationKey) => {
    if (!dirtyFields[key] && !submitAttempted) {
      return;
    }
    setTouchedFields((prev) => ({ ...prev, [key]: true }));
    const nextError = fieldErrors[key];
    if (nextError) {
      setLiveAnnouncement(nextError);
    }
  };

  const focusFirstInvalid = (errorsToFocus: ValidationErrors) => {
    const targets: Record<PlannerValidationKey, HTMLElement | null> = {
      projectType: projectTypeFirstRef.current,
      studentCapacity: capacityFirstRef.current,
      floorArea: floorAreaFirstRef.current,
      classroomCount: classroomFirstRef.current,
      requiredRooms: roomsFirstRef.current,
      budgetRange: budgetFirstRef.current,
      notes: notesRef.current,
      name: nameRef.current,
      institutionName: institutionRef.current,
      email: emailRef.current,
      phone: phoneRef.current,
      consent: consentRef.current,
    };
    const firstKey = FIELD_ORDER.find((key) => Boolean(errorsToFocus[key]));
    if (firstKey) {
      targets[firstKey]?.focus();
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

    // Ensure normalized planner state is synced before submit runs.
    const errors = validatePlannerForm(input, plan, enquiryOptions.selection);
    const errorCount = Object.keys(errors).length;
    if (errorCount > 0) {
      setLiveAnnouncement(
        errorCount === 1
          ? `Please fix 1 field: ${Object.values(errors)[0]}`
          : `Please review ${errorCount} highlighted fields before sending.`
      );
      focusFirstInvalid(errors);
      return;
    }

    submittingLockRef.current = true;
    try {
      const ok = await submit();
      if (ok) {
        setReturnedFromAuth(false);
        setLiveAnnouncement(submission.successTitle);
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
    setLiveAnnouncement('Signed in. Your kindergarten planner brief is ready to send.');
  };

  const handleReset = () => {
    reset();
    setInput({
      name: '',
      email: '',
      phone: '',
      institutionName: '',
      message: '',
      consent: false,
      planner: { ...EMPTY_PLANNER_STATE, requiredRooms: [] },
    });
    setDirtyFields({});
    setTouchedFields({});
    setSubmitAttempted(false);
    setPreviewNotice('');
    setReturnedFromAuth(false);
    setLiveAnnouncement('Planner reset for a new campus brief.');
  };

  const handleCopyBrief = async () => {
    const headerLine = activePackage
      ? `Selected package: ${activePackage.label} (${activePackage.slug})\n`
      : '';
    const fullText = `${headerLine}${briefPreview.text}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(fullText);
        setBriefCopied(true);
        setLiveAnnouncement('Project brief copied to clipboard.');
        window.setTimeout(() => setBriefCopied(false), 2000);
      } catch {
        setLiveAnnouncement('Clipboard unavailable. Review the brief preview on screen.');
      }
    }
  };

  const fallbackHref = !isPreview
    ? resolvePlannerFallbackHref(submission.fallbackCta.href, publishedPaths)
    : '';
  const showFallbackCta =
    submission.fallbackCta.visible !== false &&
    Boolean(submission.fallbackCta.label.trim()) &&
    Boolean(fallbackHref);

  const showSubmission = submission.visible !== false;

  const renderRadioFieldset = ({
    validationKey,
    legend,
    hint,
    options,
    value,
    onSelect,
    firstInputRef,
    compact = false,
  }: {
    validationKey: Exclude<PlannerValidationKey, 'requiredRooms' | 'notes' | 'name' | 'institutionName' | 'email' | 'phone' | 'consent'>;
    legend: string;
    hint: string;
    options: readonly string[];
    value: string;
    onSelect: (nextValue: string) => void;
    firstInputRef: React.RefObject<HTMLInputElement | null>;
    compact?: boolean;
  }) => {
    const hintId = `${baseId}-${validationKey}-hint`;
    const errorId = `${baseId}-${validationKey}-error`;
    const err = shownErrors[validationKey];

    return (
      <fieldset
        className="wg-planner-fieldset"
        aria-describedby={err ? `${hintId} ${errorId}` : hintId}
      >
        <legend className="wg-planner-legend">
          <span>
            {legend}{' '}
            <span aria-hidden="true" className="wg-planner-required">
              *
            </span>
          </span>
        </legend>
        {hint.trim() ? (
          <span id={hintId} className="wg-planner-hint">
            {hint}
          </span>
        ) : null}

        {options.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--wg-border-strong)] bg-[var(--wg-canvas)] px-3.5 py-2.5 text-xs text-[var(--wg-ink-body)]">
            Options for this parameter have not been published yet.
          </p>
        ) : (
          <div
            className={cn(
              'wg-planner-options-grid',
              compact && 'wg-planner-options-grid--compact'
            )}
          >
            {options.map((option, index) => {
              const inputId = `${baseId}-${validationKey}-${index}`;
              const isSelected = value === option;
              return (
                <label
                  key={option}
                  htmlFor={inputId}
                  className={cn(
                    'wg-planner-choice',
                    err && 'wg-planner-choice--invalid'
                  )}
                >
                  <input
                    ref={index === 0 ? firstInputRef : undefined}
                    id={inputId}
                    type="radio"
                    name={validationKey}
                    value={option}
                    checked={isSelected}
                    onChange={() => onSelect(option)}
                    aria-invalid={err ? 'true' : 'false'}
                    className="wg-planner-choice-control"
                  />
                  <span className="wg-planner-choice-text">{option}</span>
                </label>
              );
            })}
          </div>
        )}

        {err ? (
          <p id={errorId} className="wg-planner-field-error">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{err}</span>
          </p>
        ) : null}
      </fieldset>
    );
  };

  const roomsHintId = `${baseId}-rooms-hint`;
  const roomsErrorId = `${baseId}-rooms-error`;
  const roomsError = shownErrors.requiredRooms;

  const notesHintId = `${baseId}-notes-hint`;
  const notesErrorId = `${baseId}-notes-error`;
  const nameHintId = `${baseId}-name-hint`;
  const nameErrorId = `${baseId}-name-error`;
  const institutionHintId = `${baseId}-institution-hint`;
  const institutionErrorId = `${baseId}-institution-error`;
  const emailHintId = `${baseId}-email-hint`;
  const emailErrorId = `${baseId}-email-error`;
  const phoneHintId = `${baseId}-phone-hint`;
  const phoneErrorId = `${baseId}-phone-error`;
  const consentErrorId = `${baseId}-consent-error`;

  return (
    <div
      className={cn(
        'wg-planner-workspace',
        'wg-planner-workspace--split'
      )}
    >
      <div className="wg-planner-main-col">
        <p className="wg-visually-hidden" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>

        {isPreview ? (
          <div className="wg-planner-banner wg-planner-banner--info" role="status">
            <p className="text-sm font-semibold">
              Preview mode: all six planner inputs and the live brief preview are interactive.
              Submissions to the enquiry API are disabled in preview.
            </p>
          </div>
        ) : null}

        {previewNotice ? (
          <div className="wg-planner-banner wg-planner-banner--info" role="status">
            <p className="text-sm font-semibold">{previewNotice}</p>
          </div>
        ) : null}

        {status === 'success' ? (
          <section
            className="wg-planner-panel"
            aria-labelledby={`${baseId}-success-heading`}
            data-testid="wg-planner-success"
          >
            <div className="wg-planner-banner wg-planner-banner--success" role="status">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <h2
                    id={`${baseId}-success-heading`}
                    ref={successHeadingRef}
                    tabIndex={-1}
                    className="text-lg font-bold text-[#14532d] focus:outline-none"
                  >
                    {submission.successTitle}
                  </h2>
                  <p className="text-sm leading-relaxed">{submission.successMessage}</p>
                  <dl className="grid gap-1 rounded-xl border border-[#166534]/20 bg-white/85 p-3 text-xs text-[#14532d]">
                    {activePackage ? (
                      <div className="flex flex-wrap gap-1">
                        <dt className="font-bold">Setup package:</dt>
                        <dd>{activePackage.label}</dd>
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-1">
                      <dt className="font-bold">Project type:</dt>
                      <dd>{plan.projectType}</dd>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <dt className="font-bold">Required rooms:</dt>
                      <dd>{plan.requiredRooms.join(', ')}</dd>
                    </div>
                    {input.email.trim() ? (
                      <div className="flex flex-wrap gap-1">
                        <dt className="font-bold">Contact email:</dt>
                        <dd>{input.email.trim()}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <div className="pt-1">
                    <ActionButton variant="outline" type="button" onClick={handleReset}>
                      {copy.resetLabel}
                    </ActionButton>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : status === 'auth-required' ? (
          <section
            className="wg-planner-panel wg-planner-auth-wrap"
            aria-label="Account sign in required"
            onKeyDown={(event) => { if (event.key === 'Escape' && !event.defaultPrevented) handleBackFromAuth(); }}
            data-testid="wg-planner-auth-required"
          >
            <div className="wg-planner-banner wg-planner-banner--info" role="status">
              <p className="text-sm font-bold">Sign in to send your kindergarten brief</p>
              <p className="mt-1 text-sm leading-relaxed">
                All six planner selections, room priorities, brief notes, and contact details are
                preserved in this tab. Sign in or create a Schoolmart account below to finish
                sending cleanly.
              </p>
              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleBackFromAuth}
                  className="text-xs font-bold underline underline-offset-2"
                >
                  Back to planner brief
                </button>
              </div>
            </div>
            <Login onAuthenticated={handleAuthenticated} />
          </section>
        ) : (
          <form
            method="post"
            action="/api/inquiries"
            noValidate
            onSubmit={handleSubmit}
            aria-labelledby={parametersHeadingId}
            className="flex flex-col gap-6"
          >
            <section
              className="wg-planner-panel space-y-6"
              aria-labelledby={parametersHeadingId}
            >
              <SectionHeading
                id={parametersHeadingId}
                as="h2"
                eyebrow={plannerInputs.sectionHeading.eyebrow}
                title={plannerInputs.sectionHeading.title}
                subtitle={plannerInputs.sectionHeading.subtitle}
              />

              {activePackage ? (
                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--wg-ink)]/25 bg-[var(--wg-sun)]/35 px-4 py-3 text-sm text-[var(--wg-ink)]"
                  data-testid="wg-planner-package-banner"
                >
                  <div className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Planning around Complete Setup package:{' '}
                      <strong>{activePackage.label}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClearPackage(input)}
                    className="wg-planner-package-clear"
                  >
                    Clear package
                  </button>
                </div>
              ) : null}

              {renderRadioFieldset({
                validationKey: 'projectType',
                legend: copy.projectTypeLabel,
                hint: copy.projectTypeHint,
                options: projectTypeOptions,
                value: plan.projectType,
                onSelect: (nextValue) =>
                  updatePlannerField('projectType', nextValue, 'projectType'),
                firstInputRef: projectTypeFirstRef,
              })}

              {renderRadioFieldset({
                validationKey: 'studentCapacity',
                legend: copy.capacityLabel,
                hint: copy.capacityHint,
                options: capacityOptions,
                value: plan.studentCapacity,
                onSelect: (nextValue) =>
                  updatePlannerField('studentCapacity', nextValue, 'studentCapacity'),
                firstInputRef: capacityFirstRef,
                compact: true,
              })}

              {renderRadioFieldset({
                validationKey: 'floorArea',
                legend: copy.floorAreaLabel,
                hint: copy.floorAreaHint,
                options: floorAreaOptions,
                value: plan.floorArea,
                onSelect: (nextValue) =>
                  updatePlannerField('floorArea', nextValue, 'floorArea'),
                firstInputRef: floorAreaFirstRef,
                compact: true,
              })}

              {renderRadioFieldset({
                validationKey: 'classroomCount',
                legend: copy.classroomCountLabel,
                hint: copy.classroomCountHint,
                options: classroomCountOptions,
                value: plan.classroomCount,
                onSelect: (nextValue) =>
                  updatePlannerField('classroomCount', nextValue, 'classroomCount'),
                firstInputRef: classroomFirstRef,
                compact: true,
              })}

              <fieldset
                className="wg-planner-fieldset"
                aria-describedby={roomsError ? `${roomsHintId} ${roomsErrorId}` : roomsHintId}
              >
                <legend className="wg-planner-legend">
                  <span>
                    {copy.requiredRoomsLabel}{' '}
                    <span aria-hidden="true" className="wg-planner-required">
                      *
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-[var(--wg-ink-muted)]">
                    {plan.requiredRooms.length} selected
                  </span>
                </legend>
                {copy.requiredRoomsHint.trim() ? (
                  <span id={roomsHintId} className="wg-planner-hint">
                    {copy.requiredRoomsHint}
                  </span>
                ) : null}

                {requiredRoomOptions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--wg-border-strong)] bg-[var(--wg-canvas)] px-3.5 py-2.5 text-xs text-[var(--wg-ink-body)]">
                    Room options have not been published yet.
                  </p>
                ) : (
                  <div className="wg-planner-options-grid wg-planner-options-grid--compact">
                    {requiredRoomOptions.map((room, index) => {
                      const roomId = `${baseId}-room-${index}`;
                      const checked = plan.requiredRooms.includes(room);
                      return (
                        <label
                          key={room}
                          htmlFor={roomId}
                          className={cn(
                            'wg-planner-choice wg-planner-choice--room',
                            roomsError && 'wg-planner-choice--invalid'
                          )}
                        >
                          <input
                            ref={index === 0 ? roomsFirstRef : undefined}
                            id={roomId}
                            type="checkbox"
                            name="requiredRooms"
                            value={room}
                            checked={checked}
                            onChange={() => toggleRequiredRoom(room)}
                            aria-invalid={roomsError ? 'true' : 'false'}
                            className="wg-planner-choice-control"
                          />
                          <span className="wg-planner-choice-text">{room}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {roomsError ? (
                  <p id={roomsErrorId} className="wg-planner-field-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{roomsError}</span>
                  </p>
                ) : null}
              </fieldset>

              {renderRadioFieldset({
                validationKey: 'budgetRange',
                legend: copy.budgetRangeLabel,
                hint: copy.budgetRangeHint,
                options: budgetRangeOptions,
                value: plan.budgetRange,
                onSelect: (nextValue) =>
                  updatePlannerField('budgetRange', nextValue, 'budgetRange'),
                firstInputRef: budgetFirstRef,
              })}
            </section>

            {showSubmission ? (
              <section
                className="wg-planner-panel space-y-5"
                aria-labelledby={contactHeadingId}
                data-testid="wg-planner-submission-panel"
              >
                <SectionHeading
                  id={contactHeadingId}
                  as="h2"
                  eyebrow={submission.contactHeading.eyebrow}
                  title={submission.contactHeading.title}
                  subtitle={submission.contactHeading.subtitle}
                />

                {returnedFromAuth && status === 'idle' ? (
                  <div className="wg-planner-banner wg-planner-banner--info" role="status">
                    <p className="text-sm font-semibold">
                      Signed in cleanly. Your campus plan and contact details are preserved below —
                      click <span>{submission.submitLabel}</span> to finish sending.
                    </p>
                  </div>
                ) : null}

                {status === 'error' && error ? (
                  <div
                    className="wg-planner-banner wg-planner-banner--error"
                    role="alert"
                    data-testid="wg-planner-submit-error"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="text-sm font-bold">{error}</p>
                        <p className="text-xs leading-relaxed">
                          Your planner choices, brief notes, and contact details are intact below so
                          you can retry right away.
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

                <div className="wg-planner-fields-grid">
                  <div
                    className={cn(
                      'wg-planner-field',
                      shownErrors.name && 'wg-planner-field--invalid'
                    )}
                  >
                    <label htmlFor={`${baseId}-name`} className="wg-planner-label">
                      <span>{copy.nameLabel}</span>
                      <span aria-hidden="true" className="wg-planner-required">
                        *
                      </span>
                    </label>
                    <span id={nameHintId} className="wg-planner-hint">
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
                      onChange={(e) => updateContactField('name', e.target.value)}
                      onBlur={() => handleFieldBlur('name')}
                      aria-invalid={shownErrors.name ? 'true' : 'false'}
                      aria-describedby={
                        shownErrors.name ? `${nameHintId} ${nameErrorId}` : nameHintId
                      }
                      className="wg-planner-input"
                    />
                    {shownErrors.name ? (
                      <p id={nameErrorId} className="wg-planner-field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{shownErrors.name}</span>
                      </p>
                    ) : null}
                  </div>

                  <div
                    className={cn(
                      'wg-planner-field',
                      shownErrors.institutionName && 'wg-planner-field--invalid'
                    )}
                  >
                    <label htmlFor={`${baseId}-institution`} className="wg-planner-label">
                      <span>{copy.institutionLabel}</span>
                    </label>
                    <span id={institutionHintId} className="wg-planner-hint">
                      Optional preschool, school, or trust name.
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
                      onChange={(e) => updateContactField('institutionName', e.target.value)}
                      onBlur={() => handleFieldBlur('institutionName')}
                      aria-invalid={shownErrors.institutionName ? 'true' : 'false'}
                      aria-describedby={
                        shownErrors.institutionName
                          ? `${institutionHintId} ${institutionErrorId}`
                          : institutionHintId
                      }
                      className="wg-planner-input"
                    />
                    {shownErrors.institutionName ? (
                      <p id={institutionErrorId} className="wg-planner-field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{shownErrors.institutionName}</span>
                      </p>
                    ) : null}
                  </div>

                  <div
                    className={cn(
                      'wg-planner-field',
                      shownErrors.email && 'wg-planner-field--invalid'
                    )}
                  >
                    <label htmlFor={`${baseId}-email`} className="wg-planner-label">
                      <span>{copy.emailLabel}</span>
                      <span aria-hidden="true" className="wg-planner-required">
                        *
                      </span>
                    </label>
                    <span id={emailHintId} className="wg-planner-hint">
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
                      onChange={(e) => updateContactField('email', e.target.value)}
                      onBlur={() => handleFieldBlur('email')}
                      aria-invalid={shownErrors.email ? 'true' : 'false'}
                      aria-describedby={
                        shownErrors.email ? `${emailHintId} ${emailErrorId}` : emailHintId
                      }
                      className="wg-planner-input"
                    />
                    {shownErrors.email ? (
                      <p id={emailErrorId} className="wg-planner-field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{shownErrors.email}</span>
                      </p>
                    ) : null}
                  </div>

                  <div
                    className={cn(
                      'wg-planner-field',
                      shownErrors.phone && 'wg-planner-field--invalid'
                    )}
                  >
                    <label htmlFor={`${baseId}-phone`} className="wg-planner-label">
                      <span>{copy.phoneLabel}</span>
                      <span aria-hidden="true" className="wg-planner-required">
                        *
                      </span>
                    </label>
                    <span id={phoneHintId} className="wg-planner-hint">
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
                      enterKeyHint="done"
                      maxLength={30}
                      value={input.phone}
                      onChange={(e) => updateContactField('phone', e.target.value)}
                      onBlur={() => handleFieldBlur('phone')}
                      aria-invalid={shownErrors.phone ? 'true' : 'false'}
                      aria-describedby={
                        shownErrors.phone ? `${phoneHintId} ${phoneErrorId}` : phoneHintId
                      }
                      className="wg-planner-input"
                    />
                    {shownErrors.phone ? (
                      <p id={phoneErrorId} className="wg-planner-field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{shownErrors.phone}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                <div
                  className={cn(
                    'wg-planner-consent-row',
                    shownErrors.consent && 'wg-planner-consent-row--invalid'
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
                    className="wg-planner-checkbox"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <label htmlFor={`${baseId}-consent`} className="wg-planner-consent-label">
                      <span>{copy.consentLabel}</span>{' '}
                      <span aria-hidden="true" className="wg-planner-required">
                        *
                      </span>
                    </label>
                    {shownErrors.consent ? (
                      <p id={consentErrorId} className="wg-planner-field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{shownErrors.consent}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {copy.privacyNote.trim() ? (
                  <p className="flex items-start gap-2 rounded-xl border border-[var(--wg-border)] bg-[var(--wg-canvas)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--wg-ink-body)]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--wg-ink)]" aria-hidden="true" />
                    <span>{copy.privacyNote}</span>
                  </p>
                ) : null}

                <div className="wg-planner-submit-row">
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
                  >
                    {status === 'submitting'
                      ? copy.submittingLabel
                      : isPreview
                        ? 'Submissions Disabled in Preview'
                        : submission.submitLabel}
                  </ActionButton>

                  {showFallbackCta ? (
                    <WondergartenLink
                      href={fallbackHref}
                      openInNewTab={submission.fallbackCta.openInNewTab}
                      className="text-sm font-bold text-[var(--wg-ink)] underline underline-offset-4 hover:text-[var(--wg-focus-ring)]"
                    >
                      {submission.fallbackCta.label}
                    </WondergartenLink>
                  ) : null}
                </div>
              </section>
            ) : (
              <div className="wg-planner-panel space-y-3">
                <p className="text-sm text-[var(--wg-ink-body)]">
                  Online planner submissions are currently closed. Review your brief summary on this
                  page or reach our planning desk directly.
                </p>
                {showFallbackCta ? (
                  <div>
                    <ActionButton
                      variant="navy"
                      href={fallbackHref}
                      openInNewTab={submission.fallbackCta.openInNewTab}
                    >
                      {submission.fallbackCta.label}
                    </ActionButton>
                  </div>
                ) : null}
              </div>
            )}
          </form>
        )}
      </div>

      <aside className="wg-planner-aside" aria-labelledby={briefHeadingId}>
        <div className="wg-planner-brief-card space-y-4" data-testid="wg-planner-brief-card">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                id={briefHeadingId}
                className="font-[var(--wg-font-heading)] text-xl font-bold text-[var(--wg-ink)]"
              >
                {copy.briefHeading}
              </h2>
              {copy.briefSubtitle.trim() ? (
                <p className="mt-1 text-xs leading-relaxed text-[var(--wg-ink-body)]">
                  {copy.briefSubtitle}
                </p>
              ) : null}
            </div>
            <span className="rounded-full border border-[var(--wg-ink)] bg-[var(--wg-sun)] px-3 py-1 text-xs font-bold text-[var(--wg-ink)]">
              {completedCount} of 6 chosen
            </span>
          </div>

          {activePackage ? (
            <div className="rounded-xl border border-[var(--wg-ink)]/20 bg-[var(--wg-sky-soft)] px-3.5 py-2.5 text-xs text-[var(--wg-ink)]">
              <span className="font-bold">Selected package:</span> {activePackage.label} (
              {activePackage.slug})
            </div>
          ) : null}

          <pre
            className="wg-planner-brief-preview"
            data-testid="wg-planner-brief-output"
            aria-label="Generated kindergarten project brief"
          >
            {briefPreview.text}
          </pre>

          {submission.allowEditableBrief && status !== 'success' && status !== 'auth-required' ? (
            <div
              className={cn(
                'wg-planner-field',
                shownErrors.notes && 'wg-planner-field--invalid'
              )}
            >
              <label htmlFor={`${baseId}-notes`} className="wg-planner-label">
                {copy.notesLabel}
              </label>
              {copy.notesHint.trim() ? (
                <span id={notesHintId} className="wg-planner-hint">
                  {copy.notesHint}
                </span>
              ) : null}
              <textarea
                ref={notesRef}
                id={`${baseId}-notes`}
                name="plannerNotes"
                rows={4}
                maxLength={2500}
                placeholder={copy.notesPlaceholder}
                value={plan.notes ?? ''}
                onChange={(e) => {
                  setDirtyFields((prev) => ({ ...prev, notes: true }));
                  setInput((prev) => ({
                    ...prev,
                    planner: {
                      ...normalizePlannerState(prev.planner),
                      notes: e.target.value,
                    },
                  }));
                }}
                onBlur={() => handleFieldBlur('notes')}
                aria-invalid={shownErrors.notes ? 'true' : 'false'}
                aria-describedby={
                  shownErrors.notes
                    ? `${notesHintId} ${notesErrorId}`
                    : notesHintId
                }
                className="wg-planner-textarea"
              />
              {shownErrors.notes ? (
                <p id={notesErrorId} className="wg-planner-field-error">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{shownErrors.notes}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold text-[var(--wg-ink-muted)]">
              {briefPreview.isComplete
                ? 'Brief ready for specialist review'
                : 'Select all 6 campus inputs to finalise'}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyBrief()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--wg-ink)] bg-[var(--wg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--wg-ink)] hover:bg-[var(--wg-sky-soft)]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{briefCopied ? 'Brief Copied' : 'Copy Brief'}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export interface KindergartenPlannerViewProps {
  config: WgPlannerConfig;
  initialPackageSlug?: string;
  validatedPackage?: { slug: string; label: string } | null;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

export function KindergartenPlannerView({
  config,
  initialPackageSlug,
  validatedPackage,
  isPreview = false,
  publishedPaths,
}: KindergartenPlannerViewProps) {
  const heroHeadingId = useId();
  const emptyWorkspaceHeadingId = useId();

  const { intro, plannerInputs, submission } = config;
  const cleanRequestedSlug = cleanPlannerPackageSlug(initialPackageSlug);

  const [clearedSlug, setClearedSlug] = useState<string | null>(null);
  const [hasCarryOver, setHasCarryOver] = useState(false);
  const [carryOverInput, setCarryOverInput] = useState<EnquiryInput>(() => ({
    name: '',
    email: '',
    phone: '',
    institutionName: '',
    message: '',
    consent: false,
    planner: { ...EMPTY_PLANNER_STATE, requiredRooms: [] },
  }));

  const activePackage = useMemo(() => {
    if (!cleanRequestedSlug || clearedSlug === cleanRequestedSlug) return null;
    if (!isPreview && validatedPackage?.slug !== cleanRequestedSlug) return null;
    const alias = plannerInputs.packageLabels.find((item) => item.visible !== false && cleanPlannerPackageSlug(item.slug) === cleanRequestedSlug && item.label.trim());
    const label = alias?.label.trim() || validatedPackage?.label;
    return label ? { slug: cleanRequestedSlug, label: label.replace(/\s+/g, ' ').slice(0, 200).trimEnd() } : null;
  }, [cleanRequestedSlug, clearedSlug, isPreview, validatedPackage, plannerInputs.packageLabels]);

  const handleClearPackage = (preservedInput: EnquiryInput) => {
    setCarryOverInput({
      ...preservedInput,
      planner: normalizePlannerState(preservedInput.planner),
    });
    setHasCarryOver(true);
    setClearedSlug(cleanRequestedSlug);
  };

  const hasHeroImage = Boolean(intro.previewImage?.src.trim());
  const visibleHighlights = intro.highlights.filter((item) => item.trim().length > 0);
  const showPlannerWorkspace = plannerInputs.visible !== false;

  const fallbackHref = !isPreview
    ? resolvePlannerFallbackHref(submission.fallbackCta.href, publishedPaths)
    : '';
  const showFallbackAction =
    submission.fallbackCta.visible !== false &&
    Boolean(submission.fallbackCta.label.trim()) &&
    Boolean(fallbackHref);

  return (
    <WondergartenShell as="article" className="wg-planner-page">
      {intro.visible !== false ? (
        <SectionBand
          id="planner-intro"
          surface="canvas"
          decorativeShape="sky-cloud"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
        >
          <div
            className={cn(
              'wg-planner-hero-grid',
              hasHeroImage ? 'wg-planner-hero-grid--with-media' : 'max-w-3xl'
            )}
          >
            <div className="min-w-0 max-w-2xl">
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                eyebrow={intro.heading.eyebrow}
                showEyebrowLine
                title={intro.heading.title || 'Kindergarten Planner'}
                accentWord={intro.heading.accentWord}
                subtitle={intro.heading.subtitle}
              />

              {visibleHighlights.length > 0 ? (
                <ul className="wg-planner-hero-badges">
                  {visibleHighlights.map((highlight) => (
                    <li key={highlight} className="wg-planner-hero-badge">
                      {highlight}
                    </li>
                  ))}
                </ul>
              ) : null}

              {activePackage ? (
                <div className="wg-planner-package-pill" role="status">
                  <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-bold">
                    Setup package preselected: {activePackage.label}
                  </span>
                </div>
              ) : null}
            </div>

            {hasHeroImage ? (
              <div className="wg-planner-hero-frame">
                <WondergartenMedia
                  src={intro.previewImage.src}
                  alt={intro.previewImage.alt}
                  frame="plain"
                  aspect="landscape"
                  priority
                />
              </div>
            ) : null}
          </div>
        </SectionBand>
      ) : (
        <div className="wg-container pt-8">
          <h1 className="wg-visually-hidden">
            {intro.heading.title || 'Kindergarten Planner'}
          </h1>
        </div>
      )}

      {showPlannerWorkspace ? (
        <SectionBand id="kindergarten-planner-builder" surface="warm">
          <PlannerWorkspace
            key={activePackage ? 'package-' + activePackage.slug : 'general'}
            config={config}
            activePackage={activePackage}
            onClearPackage={handleClearPackage}
            initialInput={carryOverInput}
            restoreDraft={!hasCarryOver}
            isPreview={isPreview}
            publishedPaths={publishedPaths}
          />
        </SectionBand>
      ) : (
        <SectionBand
          id="kindergarten-planner-builder"
          surface="warm"
          ariaLabelledBy={emptyWorkspaceHeadingId}
        >
          <h2 id={emptyWorkspaceHeadingId} className="wg-visually-hidden">
            Kindergarten Planner
          </h2>
          <WondergartenEmptyState
            icon="architecture"
            title={submission.copy.emptyInputsMessage}
            description="Enable Planner Input Options in the Wondergarten Kindergarten Planner editor or reach our campus specialists directly."
            primaryAction={
              showFallbackAction
                ? {
                    label: submission.fallbackCta.label,
                    href: fallbackHref,
                  }
                : undefined
            }
          />
        </SectionBand>
      )}
    </WondergartenShell>
  );
}

export default KindergartenPlannerView;
