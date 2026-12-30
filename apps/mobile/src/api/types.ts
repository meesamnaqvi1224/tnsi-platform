import type { FollowUp, GuidedExercise, LibrarySection } from '@tnsi/core';
/**
 * Mirrors apps/web/src/lib/api-response.ts's response envelope. Not
 * imported directly from @tnsi/web (apps can't depend on each other), so
 * this is a hand-kept type mirror - if that shape changes, update this too.
 */
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiFailure {
  error: ApiErrorBody;
}

export type ApiResponseBody<T> = ApiSuccess<T> | ApiFailure;

/**
 * Thrown by the API client for both transport failures (network, non-JSON
 * response) and server-reported errors (the `{error}` envelope), so
 * callers can handle both with a single catch. `details` mirrors whatever
 * the server put in `error.details` - e.g. POST /api/v1/check-ins puts the
 * already-existing check-in there on a same-day duplicate, which callers
 * need to render the "already recorded" state instead of a generic error.
 */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(message: string, status: number, code: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Response shape of GET /api/v1/me, per apps/web/src/app/api/v1/me/route.ts. */
export interface MeResponse {
  id: string;
  clerkUserId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors packages/db/src/schema/check-ins.ts's `checkIns` row shape. */
export interface CheckIn {
  id: string;
  userId: string;
  moodScore: number;
  capacityScore: number;
  notes: string | null;
  completedAt: string;
  completedDate: string;
  /** The first check-in of the day (drives the recommendation); further same-day check-ins are false. Absent from older servers. */
  isPrimary?: boolean;
  metadata: unknown;
  createdAt: string;
}

/** Request body for POST /api/v1/check-ins, per apps/web/src/lib/validation.ts's `checkInSchema`. */
export interface CheckInInput {
  moodScore: number;
  capacityScore: number;
  notes?: string;
  /** The device's IANA time zone identifier only; the server validates it and derives everything else. */
  timeZone?: string;
  /** The answer to the check-in follow-up question, only when the member gave one (see `@tnsi/core`). */
  followUp?: FollowUp;
}

/**
 * One entry from GET /api/v1/check-ins, per that route's `toCheckInSummary`
 * (apps/web/src/app/api/v1/check-ins/route.ts) - deliberately narrower than
 * `CheckIn` above (no `userId`, `metadata`, `createdAt`): this is read-only
 * history for display, not the full DB row.
 */
export interface CheckInSummary {
  id: string;
  completedDate: string;
  moodScore: number;
  capacityScore: number;
  notes: string | null;
  completedAt: string;
  /** false for a further check-in the same day; absent from older servers. */
  isPrimary?: boolean;
}

/** Response shape of GET /api/v1/check-ins, per that route. */
export interface CheckInsListResponse {
  checkIns: CheckInSummary[];
  pagination: { limit: number; offset: number; hasMore: boolean };
}

/** Mirrors packages/db/src/schema/practices.ts's `practices` row shape (fields this app uses). */
export type PracticeContentType =
  'audio' | 'video' | 'meditation' | 'breathwork' | 'movement' | 'journal' | 'interactive';

/**
 * This member's *current* relationship with a practice - the most
 * recently touched session, not their full history (see
 * PracticeHistoryEntry for that). `id` identifies that specific session -
 * needed to submit a reflection against it (see PracticeReflectionInput's
 * `completionId`). Practice History (see packages/db/src/schema/
 * practice-completions.ts's own comment) means a practice can have many
 * completion rows for this member now; this is always the current one.
 */
export interface PracticeProgress {
  id: string;
  progressPct: number | null;
  positionSeconds: number | null;
  completed: boolean;
  completedAt: string | null;
  playCount: number;
  lastPlayedAt: string | null;
}

/** Mirrors packages/db/src/schema/enums.ts's `postPracticeResponseEnum` - a purely self-reported, never-interpreted answer to "how do you feel now?". */
export type PostPracticeResponse = 'DIFFERENT' | 'SAME' | 'NOT_SURE';

/** This member's own saved post-practice reflection for one specific practice session (`completionId`), if they ever saved one for it - not "this practice" in general (see practice_reflections's own schema comment on why). */
export interface PracticeReflectionState {
  completionId: string | null;
  response: PostPracticeResponse | null;
  reflection: string | null;
  updatedAt: string;
}

/**
 * The practice fields safe to expose to the UI - deliberately excludes
 * `sanityId`/`sanityData` (internal Sanity-sync bookkeeping), which the
 * `/api/v1/practices*` routes return in the raw row but which must never
 * reach a screen. Used by Home's Today's Practice card, the Practices
 * library, and practice detail alike - one shape, one source of truth.
 */
export interface Practice {
  id: string;
  title: string;
  description: string | null;
  contentType: PracticeContentType;
  /** Set only when `contentType` is `interactive`: which native experience the practice screen renders (The Return Path is `the-return-path`). */
  interactiveKey?: string | null;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  category: string | null;
  tags: string[];
  difficulty: number;
  progress: PracticeProgress | null;
  /** Only ever populated by GET /api/v1/practices/[id] (the practice detail screen) - absent/undefined from the /today and list endpoints, which don't attach it. */
  reflection?: PracticeReflectionState | null;
  /** Whether the authenticated member currently has this practice saved. Populated by GET /api/v1/practices and GET /api/v1/practices/[id] - absent/undefined from /today, which doesn't attach it (Home doesn't show a save control). */
  saved?: boolean;
  /** Part of the free introductory selection (editorial flag). Informational - `locked` is what decides what the member can open. */
  isFree?: boolean;
  /** Decided by the server: true when this practice is in the paid library and the member lacks paid access. `mediaUrl` is then null - the server withholds it. Absent from older servers, i.e. treated as unlocked. */
  locked?: boolean;
  /** Which of Caroline's six titles it is listed under on the Practices page (see librarySectionOf in @tnsi/core). Set by GET /api/v1/practices and /api/v1/practices/[id]; absent from older servers and from /today. */
  section?: LibrarySection;
}

/**
 * One completed session in this member's Practice History - matches
 * apps/web/src/lib/practices.ts's `PracticeHistoryEntry` exactly. A
 * practice's own fields (title/category/etc.) are duplicated onto each
 * session rather than referenced by id, since GET /api/v1/practices/history
 * already returns them flattened - no second per-practice fetch needed to
 * render a history row.
 */
export interface PracticeHistoryEntry {
  id: string;
  title: string;
  description: string | null;
  contentType: PracticeContentType;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  category: string | null;
  tags: string[];
  difficulty: number;
  completionId: string;
  completedAt: string;
  reflection: { response: PostPracticeResponse | null; reflection: string | null } | null;
}

/** Response shape of GET /api/v1/practices/history. */
export interface PracticeHistoryResponse {
  history: PracticeHistoryEntry[];
  pagination: { limit: number; offset: number; hasMore: boolean };
}

/**
 * My Journey: this member's own recorded activity, newest first - a
 * completed practice session or a daily check-in. Mirrors
 * apps/web/src/lib/journey-presentation.ts's `JourneyEntry` union exactly
 * (`occurredAt` as an ISO string here, same as every other timestamp in
 * this file). Presentation-only: nothing here is a score, a trend, or an
 * interpretation - just what the member actually recorded.
 */
export interface JourneyPracticeEntry {
  kind: 'practice';
  id: string;
  occurredAt: string;
  practiceId: string;
  title: string;
  contentType: PracticeContentType;
  category: string | null;
  durationSeconds: number | null;
  reflection: { response: PostPracticeResponse | null; reflection: string | null } | null;
}

export interface JourneyCheckInEntry {
  kind: 'check_in';
  id: string;
  occurredAt: string;
  moodScore: number;
  capacityScore: number;
  notes: string | null;
}

export type JourneyEntry = JourneyPracticeEntry | JourneyCheckInEntry;

/** Response shape of GET /api/v1/journey. */
export interface JourneyResponse {
  entries: JourneyEntry[];
  pagination: { limit: number; offset: number; hasMore: boolean };
}

export type HomeSuggestionKind = 'practice' | 'powerDrop' | 'somaticCard';

export interface HomeSuggestion {
  kind: HomeSuggestionKind;
  id: string;
  /** PowerDrops and Somatic Cards open by slug; a guided practice by its id (slug is null). */
  slug: string | null;
  title: string;
  description: string | null;
}

export interface HomeSuggestions {
  /** The Developmental Condition the first item answers to, or null. */
  condition: string | null;
  items: HomeSuggestion[];
}

/** Response shape of GET /api/v1/today, per apps/web/src/app/api/v1/today/route.ts. */
export interface TodayResponse {
  date: string;
  checkIn: CheckIn | null;
  practices: Practice[];
  /**
   * Deterministic content-routing pick from the user's latest capacity
   * check-in (see apps/web/src/lib/practices.ts's getRecommendedPractice) -
   * not "the first practice in the list" like the old client-side pick was.
   * `null` when the user has no check-in yet, or no published practice is
   * tagged with the recommended category yet (no fallback is silently
   * substituted).
   */
  todayPractice: Practice | null;
  /** One optional alternative from the same category as `todayPractice`; absent from older servers. */
  alternativePractice?: Practice | null;
  /**
   * A short mixed set from the whole content library for the latest check-in: at most one guided
   * practice, PowerDrop and Somatic Card, in the order the member should see them (see
   * apps/web/src/lib/het-suggestions.ts). Absent from older servers; empty when nothing matched.
   */
  suggestions?: HomeSuggestions;
  /**
   * For a free member only: the best members-only match for today's check-in (answers 3-5), shown as one
   * quiet line. `null` for paid members, after a low answer, or when nothing applies; absent from older servers.
   */
  lockedMatch?: { id: string; title: string } | null;
  /** Observable engagement for Home's progress widget (completed sessions, latest one); absent from older servers. */
  progressSummary?: {
    completedSessions: number;
    lastCompleted: { practiceId: string; title: string; completedAt: string } | null;
  };
}

/** Response shape of GET /api/v1/practices, per apps/web/src/app/api/v1/practices/route.ts. */
export interface PracticesListResponse {
  practices: Practice[];
  pagination: { limit: number; offset: number };
}

/**
 * One entry from GET /api/v1/practices/saved, per
 * apps/web/src/lib/practices.ts's `getSavedPractices` - a plain practice
 * summary plus `savedAt`, never `progress`/`reflection` (this list isn't
 * about completion state, only "is it saved").
 */
export interface SavedPractice {
  id: string;
  title: string;
  description: string | null;
  contentType: PracticeContentType;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  category: string | null;
  tags: string[];
  difficulty: number;
  savedAt: string;
}

/** Response shape of GET /api/v1/practices/saved. */
export interface SavedPracticesResponse {
  practices: SavedPractice[];
}

/** Response shape of POST/DELETE /api/v1/practices/[id]/save. */
export interface SavePracticeResult {
  practiceId: string;
  saved: boolean;
}

/** Request body for POST /api/v1/practices/[id]/complete, per apps/web/src/lib/validation.ts's `practiceCompletionSchema`. */
export interface PracticeCompletionInput {
  progressPct?: number;
  positionSeconds?: number;
  completed?: boolean;
  playCount?: number;
}

/**
 * Response shape of POST /api/v1/practices/[id]/complete - the fields the
 * UI actually reads. The real response also nests a `practice` summary,
 * unused here since the detail screen already has the full `Practice`.
 */
export interface PracticeCompletionResult {
  id: string;
  progressPct: number;
  positionSeconds: number;
  completed: boolean;
  completedAt: string | null;
  playCount: number;
}

/** Mirrors packages/db/src/schema/enums.ts's `entitlement_tier`/`entitlement_status` enums. */
export type EntitlementTier = 'free' | 'monthly' | 'annual' | 'lifetime';
export type EntitlementStatus = 'active' | 'past_due' | 'canceled' | 'trialing' | 'expired';

/**
 * Response shape of GET /api/v1/me/entitlements, per
 * apps/web/src/app/api/v1/me/entitlements/route.ts - only the fields
 * meaningful to a member-facing account screen. The real response also
 * includes `stripeCustomerId`/`stripeSubscriptionId` (internal billing
 * ids) - deliberately not modeled here since nothing in this app should
 * ever display them.
 */
export type MembershipState = 'free' | 'trialing' | 'active' | 'grace' | 'inactive';

/**
 * The server's resolved membership (GET /api/v1/me/entitlements ->
 * `membership`). The app displays this; it never derives paid access from
 * `tier`/`status` itself, so what it shows is what the server enforces.
 * Optional so the app still works against a server without it.
 */
export interface MembershipSummary {
  state: MembershipState;
  /** Full Regulation Suite library (trialing, active, or inside the payment grace period). */
  hasPaidAccess: boolean;
  /** Only while `state` is `grace`: when access ends if the payment isn't resolved. */
  graceEndsAt: string | null;
  /** Cancelled but still inside the paid period - `currentPeriodEnd` is when access ends. */
  cancelsAtPeriodEnd: boolean;
  /** Whether free/paid locking is in force at all (false until membership opens). */
  contentLocking: boolean;
  /** Only while `state` is `grace`: a failed payment, or a renewal the server could not confirm. */
  graceReason?: 'payment_failed' | 'renewal_unconfirmed' | null;
  /** The end of the paid period, when known. */
  paidThrough?: string | null;
  /** Only while `state` is `trialing`: when the free trial ends. */
  trialEndsAt?: string | null;
  /** A free account whose trial has ended (it is Free again). */
  trialExpired?: boolean;
  /** Whether the account may start its free trial now (the server still decides). */
  trialAvailable?: boolean;
}

export interface Entitlements {
  tier: EntitlementTier;
  status: EntitlementStatus;
  programs: string[];
  certifications: string[];
  features: string[];
  currentPeriodEnd: string | null;
  /** Real field, already returned by the API - the account was canceled but access continues until `currentPeriodEnd`. */
  cancelAtPeriodEnd: boolean;
  /** Real field, already returned by the API - null unless the membership has actually been canceled. */
  canceledAt: string | null;
  membership?: MembershipSummary;
}

/** Mirrors apps/web/src/lib/assessment-api.ts's `ApiAssessmentChoice` - deliberately no score `value`, the server owns scoring. */
export interface AssessmentChoice {
  key: string;
  label: string;
}

/** Mirrors apps/web/src/lib/assessment-api.ts's `ApiAssessmentQuestion`. */
export interface AssessmentQuestion {
  key: string;
  text: string;
  choices: AssessmentChoice[];
}

/** Mirrors apps/web/src/lib/assessment-api.ts's `ApiAssessmentResultTier` - no `minScore`/`maxScore`, those never leave the server. */
export interface AssessmentResultTier {
  key: string;
  title: string;
  description: string | null;
}

/** Response shape of GET /api/v1/assessments/[slug], per apps/web/src/app/api/v1/assessments/[slug]/route.ts. */
export interface AssessmentDefinition {
  id: string;
  slug: string;
  title: string;
  questions: AssessmentQuestion[];
  resultTiers: AssessmentResultTier[];
}

/**
 * Response shape of POST /api/assessments/submit, per
 * apps/web/src/app/api/assessments/submit/route.ts. Deliberately NOT
 * wrapped in the `{data}`/`{error}` envelope every `/api/v1/*` route
 * uses - this is the pre-existing, unversioned submission endpoint the
 * web assessment already calls directly, returned exactly as-is here
 * rather than forced through a mismatched envelope.
 */
export interface AssessmentSubmitResult {
  key: string;
  title: string;
  description: string | null;
}

export interface AssessmentSubmitResponse {
  submitted: boolean;
  result: AssessmentSubmitResult | null;
}

/** Mirrors apps/web/src/lib/power-drop-api.ts's `ApiPowerDropImage`. */
export interface PowerDropImage {
  url: string;
  alt: string;
}

/**
 * PowerDrops are short, practical interventions for a specific moment -
 * conceptually distinct from `Practice` (a library to learn and practise
 * over time). Fields the library/card view needs, per
 * apps/web/src/app/api/v1/powerdrops/route.ts's response shape.
 */
export interface PowerDropSummary {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  description: string;
  cardImage: PowerDropImage | null;
  focus: string;
  featured: boolean;
  /** Part of the free introductory selection of three. */
  isFree?: boolean;
  /** Decided by the server: true when this PowerDrop is in the paid library and the member lacks paid access. `cardImage` is then null. Absent from older servers, i.e. treated as unlocked. */
  locked?: boolean;
}

/** Response shape of GET /api/v1/powerdrops, per that route. */
export interface PowerDropsListResponse {
  powerDrops: PowerDropSummary[];
  pagination: { limit: number; offset: number; total: number; hasMore: boolean };
}

/**
 * Response shape of GET /api/v1/powerdrops/[slug] - adds the fields only
 * the detail screen needs (instructions, anchor statement, duration) on
 * top of `PowerDropSummary`.
 */
export interface PowerDrop extends PowerDropSummary {
  duration: string | null;
  instructions: string[];
  anchorStatement: string;
}

/** Response shape of POST /api/v1/powerdrops/[slug]/usage, per that route. */
export interface PowerDropUsageResult {
  id: string;
  powerDropId: string;
  powerDropSlug: string;
  usedAt: string;
}

/**
 * Somatic Cards - a structured content library, genuinely separate from
 * both `Practice` and `PowerDrop` (no shared field, no shared table on
 * the server side either - see docs/TNSI_Somatic_Card_Sync_v1.md). Every
 * type below mirrors apps/web/src/lib/somatic-card-api.ts's `Api*` shapes
 * exactly, since GET /api/v1/somatic-cards* is the one and only source
 * for both the web and native UIs.
 */
export interface SomaticImage {
  url: string;
  alt: string;
}

/** Mirrors ApiSomaticSeriesListItem. */
export interface SomaticSeriesListItem {
  id: string;
  seriesNumber: number;
  title: string;
  slug: string;
  collection: string;
  description: string | null;
  coreQuestion: string | null;
  visualTreatment: string | null;
  defaultLayout: string | null;
  sortOrder: number;
}

/** Response shape of GET /api/v1/somatic-cards/series. */
export interface SomaticSeriesListResponse {
  series: SomaticSeriesListItem[];
  pagination: { limit: number; offset: number };
}

/** Mirrors ApiSomaticCardSummary - identity + presentation only, not full structured content (that's SomaticCardDetail, below). */
export interface SomaticCardSummary {
  id: string;
  cardNumber: number;
  title: string;
  slug: string;
  sortOrder: number;
  visualTreatment: string | null;
  cardArtwork: SomaticImage | null;
  /** Free/paid tag (the first Card of each Series is free). */
  isFree?: boolean;
  /** Decided by the server: this member cannot open the Card. Still tappable - the Card screen explains. */
  locked?: boolean;
}

/** Response shape of GET /api/v1/somatic-cards/series/[seriesSlug]. Mirrors ApiSomaticSeriesDetail. */
export interface SomaticSeriesDetail extends SomaticSeriesListItem {
  cards: SomaticCardSummary[];
}

/**
 * One Practice Step - `order` is explicit and authoritative for display
 * order (never inferred from array position; see
 * docs/TNSI_Somatic_Card_Read_API_v1.md §7). `label` is optional.
 */
export interface SomaticPracticeStep {
  order: number;
  label?: string;
  instruction: string;
}

/** One "What to Notice" prompt - a plain observation, never titled. */
export interface SomaticWhatToNoticeItem {
  order: number;
  text: string;
}

/** One supporting image - `imageAlt` is always present when the API returns the item at all (enforced upstream by the sync layer). */
export interface SomaticSupportingImage {
  order: number;
  imageUrl: string;
  imageAlt: string;
  caption?: string;
}

/** One demonstration-sequence frame - `label`/`instruction` are both optional; a wordless movement frame is a valid, real state. */
export interface SomaticDemonstrationFrame {
  order: number;
  imageUrl: string;
  imageAlt: string;
  label?: string;
  instruction?: string;
}

/** The Series a Card belongs to, embedded in SomaticCardDetail - not a full SomaticSeriesDetail (no nested Cards array; that would recurse). */
export interface SomaticCardSeriesRef {
  id: string;
  seriesNumber: number;
  title: string;
  slug: string;
  collection: string;
}

/** Response shape of GET /api/v1/somatic-cards/[cardSlug]. Mirrors ApiSomaticCardDetail. */
export interface SomaticCardDetail {
  id: string;
  cardNumber: number;
  title: string;
  slug: string;
  sortOrder: number;
  isFree?: boolean;
  /**
   * `true` when this member cannot open the Card: the server then withholds the practice itself
   * (description, orientation, gentle note, anchor, steps, images) and the screen shows the membership
   * notice instead.
   */
  locked?: boolean;
  series: SomaticCardSeriesRef;
  invitation: string | null;
  purpose: string | null;
  description: string | null;
  orientation: string | null;
  gentleNote: string | null;
  anchor: string | null;
  visualTreatment: string | null;
  cardArtwork: SomaticImage | null;
  heroImage: SomaticImage | null;
  practiceSteps: SomaticPracticeStep[];
  whatToNotice: SomaticWhatToNoticeItem[];
  supportingImages: SomaticSupportingImage[];
  demonstrationSequence: SomaticDemonstrationFrame[];
}

/**
 * The Return Path (interactive labyrinth practice). Mirrors
 * apps/web/src/components/return-path/content.ts's `ReturnPathContent` minus
 * its public-web-only `email` group, which GET /api/v1/return-path omits.
 * Hand-kept like the other API mirrors in this file; the copy and timings
 * come from the server (Sanity), never from the app. The labyrinth geometry
 * is generated on the device from `@tnsi/core`.
 */
export interface ReturnPathContent {
  intro: {
    eyebrow: string;
    title: string;
    description: string;
    instructions: string[];
    beginLabel: string;
    safetyNote: string;
  };
  settings: {
    gentlePauseLabel: string;
    gentlePauseHelp: string;
    noBreathLabel: string;
    noBreathHelp: string;
  };
  choose: {
    heading: string;
    /** `{level}` is replaced with the level's name. */
    lockedMessage: string;
    lockedLinkLabel: string;
  };
  practice: {
    firstHint: string;
    startHint: string;
    tracingHint: string;
    guideHint: string;
    guideFollowHint: string;
    centreLine: string;
    returnHint: string;
  };
  checkpoints: {
    breathLines: string[];
    noBreathLines: string[];
    cueIn: string;
    cuePause: string;
    cueOut: string;
    noBreathCue: string;
    continueLabel: string;
  };
  ending: {
    eyebrow: string;
    heading: string;
    line: string;
    assessmentLabel: string;
    practiseAgainLabel: string;
    memberSavedLabel: string;
    memberSaveFailedLabel: string;
    tryAnotherLabel: string;
    backToDashboardLabel: string;
  };
  timings: {
    inhaleSeconds: number;
    pauseSeconds: number;
    exhaleSeconds: number;
    centreCycles: number;
    noBreathMarkerSeconds: number;
    noBreathCentreSeconds: number;
  };
}

/** Response shape of GET /api/v1/return-path, per that route. */
export interface ReturnPathResponse {
  practiceId: string;
  /** Levels this member may start (1 spiral, 2 seven circuits, 3 eleven circuits). */
  allowedLevels: (1 | 2 | 3)[];
  content: ReturnPathContent;
}

/** Response shape of GET /api/v1/exercises/[slug]: the practice a guided exercise is recorded against, and its content. */
export interface ExerciseResponse {
  practiceId: string;
  /** The practice's own photo. Null when it has none; missing from servers older than this field. */
  thumbnailUrl?: string | null;
  exercise: GuidedExercise;
}

/**
 * My Reflections (the private journal). Hand-kept mirrors of apps/web/src/lib/journal.ts's
 * `JournalEntryDto` / `JournalEntryListItem` and the list envelope of GET /api/v1/journal/entries.
 * The server never returns the owner's id. Guided prompts, practice and theory links exist on the
 * server for later phases; this app does not create or show them yet.
 */
export type ReflectionStatus = 'draft' | 'saved';

export interface ReflectionEntry {
  id: string;
  title: string | null;
  content: string;
  status: ReflectionStatus;
  entryType: 'independent' | 'guided' | 'practice' | 'theory';
  promptId: string | null;
  promptText: string | null;
  practiceId: string | null;
  completionId: string | null;
  theoryCondition: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A row in the history: a short preview, never the full text. */
export interface ReflectionListItem {
  id: string;
  title: string | null;
  preview: string;
  previewTruncated: boolean;
  status: ReflectionStatus;
  entryType: ReflectionEntry['entryType'];
  createdAt: string;
  updatedAt: string;
}

export interface ReflectionsListResponse {
  entries: ReflectionListItem[];
  pagination: { limit: number; offset: number; hasMore: boolean };
}
