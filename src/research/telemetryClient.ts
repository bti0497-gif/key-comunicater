const FIREBASE_API_KEY = 'AIzaSyAYRbKU1w4kcrJzOhCQFpACXOeWL_g9Yco';
const FIREBASE_PROJECT_ID = 'antigravity-soft-web';

const OPT_IN_KEY = 'ag_telemetry_opt_in_v1';
const PROMPT_SHOWN_KEY = 'ag_telemetry_prompt_shown_v1';
const QUEUE_KEY = 'ag_telemetry_queue_v1';
const SENT_COUNT_KEY = 'ag_telemetry_sent_v1';
const MAX_QUEUE = 200;

export type TelemetrySource = 'web_simulator' | 'desktop_simulator';
export type TelemetryLanguage = 'ja' | 'zh' | 'mn' | 'ko';
export type TelemetryInputMethod =
  | 'cheonjiin'
  | 'flick_12key'
  | 't9_pinyin'
  | 'cyrillic_35key'
  | 'dubeolsik_2set'
  | 'qwerty_native';
export type TelemetryConditionMode =
  | 'basic'
  | 'prediction'
  | 'abbreviation'
  | 't1_cycle'
  | 'omit'
  | 'free';

export interface TypingTelemetryInput {
  language: TelemetryLanguage;
  scriptId: string;
  inputMethod: TelemetryInputMethod;
  conditionMode: TelemetryConditionMode;
  keystrokes: number;
  outputChars: number;
  activeDurationMs: number;
  backspaceCount: number;
  candidateSelectCount: number;
  toneCycleCount: number;
  distanceMmTenths: number;
  exactMatch: boolean;
}

export interface QueuedTelemetryRecord extends TypingTelemetryInput {
  docId: string;
  source: TelemetrySource;
  appVersion: string;
}

export interface TelemetryStatusSnapshot {
  optIn: boolean;
  promptShown: boolean;
  pendingCount: number;
  sentCount: number;
  lastError: string | null;
  lastPayload: QueuedTelemetryRecord | null;
}

export interface TelemetryAggregateSummary {
  groupKey: string;
  source: string;
  language: string;
  inputMethod: string;
  conditionMode: string;
  scriptId: string;
  sampleSessions: number;
  distinctParticipants: number;
  totalKeystrokes: number;
  totalOutputChars: number;
  meanKspc: number;
  meanCpm: number;
  backspaceRate: number;
  candidateSelectRate: number;
  exactMatchRate: number;
}

const KNOWN_SCRIPT_IDS = new Set([
  'ja-chat-1', 'ja-chat-2', 'ja-chat-3',
  'ja-prose-1', 'ja-prose-2', 'ja-prose-3',
  'ja-acad-1', 'ja-acad-2', 'ja-acad-3',
  'zh-chat-1', 'zh-chat-2', 'zh-chat-3',
  'zh-prose-1', 'zh-prose-2', 'zh-prose-3',
  'zh-acad-1', 'zh-acad-2', 'zh-acad-3',
  'mn-chat-1', 'mn-chat-2', 'mn-chat-3',
  'mn-prose-1', 'mn-prose-2', 'mn-prose-3',
  'mn-acad-1', 'mn-acad-2', 'mn-acad-3',
  'ja_daily_01', 'ja_prose_01', 'ja_academic_01',
  'zh_daily_01', 'zh_prose_01', 'zh_academic_01',
  'mn_daily_01', 'mn_prose_01', 'mn_academic_01',
  'greeting_basic', 'weather_chat', 'thank_you', 'efficiency_test', 'tongue_twister',
  'daily', 'challenge', 'tech',
  'ja-min-pilot-2', 'ja-min-pilot-4', 'ja-topic-wa-1',
  'ja-b0-candidate-1', 'ja-b0-coda-candidate-1', 'ja-phonetic-development-1',
  'practice_ja_0', 'practice_ja_1', 'practice_ja_2', 'practice_ja_3', 'practice_ja_4',
  'practice_zh_0', 'practice_zh_1', 'practice_zh_2', 'practice_zh_3', 'practice_zh_4',
  'practice_mn_0', 'practice_mn_1', 'practice_mn_2', 'practice_mn_3', 'practice_mn_4',
  'practice_ko_0', 'practice_ko_1', 'practice_ko_2', 'practice_ko_3', 'practice_ko_4',
  'free_typing', 'custom_script',
]);

let cachedAuth: { uid: string; token: string; expiresAtMs: number } | null = null;
let consentEpoch = 0;
let flushInFlight: Promise<TelemetryStatusSnapshot> | null = null;
let lastErrorMsg: string | null = null;
let lastPayloadRecord: QueuedTelemetryRecord | null = null;
const committedDocIds = new Set<string>();

declare const __KC_OFFICIAL_RELEASE__: boolean | undefined;

const OFFICIAL_TELEMETRY_HOSTS = new Set([
  'antigravity-soft-web.web.app',
  'antigravity-soft-web.firebaseapp.com',
  'key-comunicater.local',
]);

export function isOfficialTelemetryEnv(): boolean {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.__KC_OFFICIAL_TELEMETRY_OVERRIDE_FOR_TEST__ === 'boolean') {
    return g.__KC_OFFICIAL_TELEMETRY_OVERRIDE_FOR_TEST__;
  }
  if (typeof window === 'undefined') {
    return true;
  }
  const officialBundle =
    typeof __KC_OFFICIAL_RELEASE__ !== 'undefined' && __KC_OFFICIAL_RELEASE__ === true;
  if (!officialBundle) return false;
  const host = window.location?.hostname ?? '';
  return OFFICIAL_TELEMETRY_HOSTS.has(host);
}

export function isAutomatedTelemetryEnv(): boolean {
  if (typeof navigator !== 'undefined' && navigator.webdriver === true) return true;
  if (typeof window !== 'undefined' && window.location?.search?.includes('selfTest')) return true;
  return false;
}

export function sanitizeScriptId(raw: string): string {
  const trimmed = raw.trim();
  return KNOWN_SCRIPT_IDS.has(trimmed) ? trimmed : 'custom_script';
}

export function detectClientSource(): { source: TelemetrySource; appVersion: string } {
  const isDesktop =
    typeof window !== 'undefined' && window.location.hostname === 'key-comunicater.local';
  return isDesktop
    ? { source: 'desktop_simulator', appVersion: 'desktop-0.2.1' }
    : { source: 'web_simulator', appVersion: 'web-0.2.1' };
}

function readBool(key: string): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function writeBool(key: string, val: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, val ? 'true' : 'false');
    }
  } catch {
    // Ignore storage error
  }
}

function loadQueue(): QueuedTelemetryRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedTelemetryRecord[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(rows: QueuedTelemetryRecord[]): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const serialized = JSON.stringify(rows.slice(-MAX_QUEUE));
    localStorage.setItem(QUEUE_KEY, serialized);
    return localStorage.getItem(QUEUE_KEY) === serialized;
  } catch {
    return false;
  }
}

function loadSentCount(): number {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const n = Number(localStorage.getItem(SENT_COUNT_KEY) || '0');
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function saveSentCount(n: number): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SENT_COUNT_KEY, String(Math.max(0, Math.floor(n))));
    }
  } catch {
    // Ignore storage error
  }
}

export function getTelemetryStatus(): TelemetryStatusSnapshot {
  return {
    optIn: readBool(OPT_IN_KEY),
    promptShown: readBool(PROMPT_SHOWN_KEY),
    pendingCount: loadQueue().length,
    sentCount: loadSentCount(),
    lastError: lastErrorMsg,
    lastPayload: lastPayloadRecord,
  };
}

function emitUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ag-telemetry-updated'));
  }
}

export function dismissTelemetryPrompt(): TelemetryStatusSnapshot {
  writeBool(PROMPT_SHOWN_KEY, true);
  emitUpdated();
  return getTelemetryStatus();
}

export async function setTelemetryOptIn(enabled: boolean): Promise<TelemetryStatusSnapshot> {
  writeBool(OPT_IN_KEY, enabled);
  writeBool(PROMPT_SHOWN_KEY, true);
  if (!enabled) {
    // Only withdrawal clears shared state. A suspended flush may resume after re-consent.
    consentEpoch += 1;
    flushInFlight = null;
    committedDocIds.clear();
    saveQueue([]);
    lastPayloadRecord = null;
    lastErrorMsg = null;
    cachedAuth = null;
  }
  emitUpdated();
  if (enabled) {
    return flushTelemetryQueue();
  }
  return getTelemetryStatus();
}

function buildRecord(input: TypingTelemetryInput): QueuedTelemetryRecord | null {
  const keystrokes = Math.round(input.keystrokes);
  const outputChars = Math.round(input.outputChars);
  if (keystrokes < 1 || outputChars < 1) return null;
  const clampedKs = Math.min(100_000, Math.max(1, keystrokes));
  const meta = detectClientSource();
  return {
    docId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    source: meta.source,
    appVersion: meta.appVersion,
    language: input.language,
    scriptId: sanitizeScriptId(input.scriptId),
    inputMethod: input.inputMethod,
    conditionMode: input.conditionMode,
    keystrokes: clampedKs,
    outputChars: Math.min(100_000, Math.max(1, outputChars)),
    activeDurationMs: Math.min(36_000_000, Math.max(1, Math.round(input.activeDurationMs))),
    backspaceCount: Math.min(clampedKs, Math.max(0, Math.round(input.backspaceCount))),
    candidateSelectCount: Math.min(clampedKs, Math.max(0, Math.round(input.candidateSelectCount))),
    toneCycleCount: Math.min(clampedKs, Math.max(0, Math.round(input.toneCycleCount))),
    distanceMmTenths: Math.min(10_000_000, Math.max(0, Math.round(input.distanceMmTenths))),
    exactMatch: Boolean(input.exactMatch),
  };
}

export async function submitTelemetrySession(
  input: TypingTelemetryInput
): Promise<{ queued: boolean; sent: boolean; status: TelemetryStatusSnapshot }> {
  if (!readBool(OPT_IN_KEY) || isAutomatedTelemetryEnv() || !isOfficialTelemetryEnv()) {
    return { queued: false, sent: false, status: getTelemetryStatus() };
  }
  const record = buildRecord(input);
  if (!record) {
    return { queued: false, sent: false, status: getTelemetryStatus() };
  }
  const q = loadQueue();
  q.push(record);
  if (!saveQueue(q)) {
    lastErrorMsg = 'STORAGE_WRITE_FAILED';
    emitUpdated();
    return { queued: false, sent: false, status: getTelemetryStatus() };
  }
  lastPayloadRecord = record;
  lastErrorMsg = null;
  const status = await flushTelemetryQueue();
  const wasCommitted = committedDocIds.has(record.docId);
  committedDocIds.delete(record.docId);
  const stillQueued = loadQueue().some((item) => item.docId === record.docId);
  return { queued: true, sent: wasCommitted && !stillQueued && !status.lastError, status };
}

function hasConsent(epoch: number): boolean {
  return epoch === consentEpoch && readBool(OPT_IN_KEY);
}

function requireConsent(epoch: number): void {
  if (!hasConsent(epoch)) throw new Error('OPT_OUT_ABORTED');
}

async function ensureAnonymousAuth(epoch: number): Promise<{ uid: string; token: string }> {
  requireConsent(epoch);
  const now = Date.now();
  if (cachedAuth && now < cachedAuth.expiresAtMs - 60_000) {
    return { uid: cachedAuth.uid, token: cachedAuth.token };
  }
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ returnSecureToken: true }),
    }
  );
  if (!resp.ok) {
    throw new Error(`AUTH_HTTP_${resp.status}`);
  }
  const data = (await resp.json()) as { localId: string; idToken: string; expiresIn?: string };
  requireConsent(epoch);
  const sec = Number(data.expiresIn || '3600');
  cachedAuth = {
    uid: data.localId,
    token: data.idToken,
    expiresAtMs: Date.now() + (Number.isFinite(sec) ? sec : 3600) * 1000,
  };
  return { uid: cachedAuth.uid, token: cachedAuth.token };
}

async function commitDoc(epoch: number, uid: string, token: string, item: QueuedTelemetryRecord): Promise<void> {
  requireConsent(epoch);
  const docName = `projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/telemetryStaging/${item.docId}`;
  const payload = {
    writes: [
      {
        update: {
          name: docName,
          fields: {
            authorUid: { stringValue: uid },
            source: { stringValue: item.source },
            language: { stringValue: item.language },
            scriptId: { stringValue: item.scriptId },
            inputMethod: { stringValue: item.inputMethod },
            conditionMode: { stringValue: item.conditionMode },
            keystrokes: { integerValue: String(item.keystrokes) },
            outputChars: { integerValue: String(item.outputChars) },
            activeDurationMs: { integerValue: String(item.activeDurationMs) },
            backspaceCount: { integerValue: String(item.backspaceCount) },
            candidateSelectCount: { integerValue: String(item.candidateSelectCount) },
            toneCycleCount: { integerValue: String(item.toneCycleCount) },
            distanceMmTenths: { integerValue: String(item.distanceMmTenths) },
            exactMatch: { booleanValue: item.exactMatch },
            appVersion: { stringValue: item.appVersion },
          },
        },
        updateTransforms: [
          {
            fieldPath: 'createdAt',
            setToServerValue: 'REQUEST_TIME',
          },
        ],
      },
    ],
  };

  const resp = await fetch(
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`HTTP_${resp.status}:${errText.slice(0, 120)}`);
  }
  requireConsent(epoch);
  committedDocIds.add(item.docId);
}

export async function flushTelemetryQueue(): Promise<TelemetryStatusSnapshot> {
  if (flushInFlight) return flushInFlight;
  if (!readBool(OPT_IN_KEY) || isAutomatedTelemetryEnv() || !isOfficialTelemetryEnv()) {
    return getTelemetryStatus();
  }
  const initialSnapshot = loadQueue();
  if (!initialSnapshot.length) return getTelemetryStatus();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getTelemetryStatus();
  }

  const epoch = consentEpoch;
  let run!: Promise<TelemetryStatusSnapshot>;
  run = (async () => {
    await Promise.resolve();
    try {
      if (isAutomatedTelemetryEnv() || !isOfficialTelemetryEnv() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        return getTelemetryStatus();
      }
      requireConsent(epoch);
      const snapshot = loadQueue();
      let auth = await ensureAnonymousAuth(epoch);
      const remaining: QueuedTelemetryRecord[] = [];
      let sentDelta = 0;
      let err: string | null = null;
      for (const item of snapshot) {
        if (err) {
          remaining.push(item);
          continue;
        }
        try {
          try {
            await commitDoc(epoch, auth.uid, auth.token, item);
          } catch (firstError) {
            requireConsent(epoch);
            if (!(firstError instanceof Error && firstError.message.startsWith('HTTP_401'))) throw firstError;
            cachedAuth = null;
            auth = await ensureAnonymousAuth(epoch);
            await commitDoc(epoch, auth.uid, auth.token, item);
          }
          sentDelta += 1;
        } catch (e) {
          requireConsent(epoch);
          err = e instanceof Error ? e.message : String(e);
          if (!err.startsWith('HTTP_400') && !err.startsWith('HTTP_403')) {
            remaining.push(item);
          }
        }
      }
      requireConsent(epoch);
      const processedIds = new Set(snapshot.map((s) => s.docId));
      const latest = loadQueue().filter((x) => !processedIds.has(x.docId));
      saveQueue([...remaining, ...latest]);
      saveSentCount(loadSentCount() + sentDelta);
      lastErrorMsg = err;
    } catch (e) {
      if (hasConsent(epoch)) lastErrorMsg = e instanceof Error ? e.message : String(e);
    } finally {
      if (flushInFlight === run) {
        flushInFlight = null;
        emitUpdated();
      }
    }
    return getTelemetryStatus();
  })();
  flushInFlight = run;
  return run;
}

function strF(fields: Record<string, any>, k: string): string {
  return String(fields?.[k]?.stringValue ?? '');
}
function numF(fields: Record<string, any>, k: string): number {
  const f = fields?.[k];
  if (!f) return 0;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return Number(f.doubleValue);
  return 0;
}

export async function fetchTelemetryAggregates(): Promise<TelemetryAggregateSummary[]> {
  const out: TelemetryAggregateSummary[] = [];
  let pageToken = '';
  for (;;) {
    const qs = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const resp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/telemetryAggregates?pageSize=100${qs}`
    );
    if (!resp.ok) {
      throw new Error(`HTTP_${resp.status}`);
    }
    const data = (await resp.json()) as {
      documents?: Array<{ fields?: Record<string, any> }>;
      nextPageToken?: string;
    };
    for (const doc of data.documents ?? []) {
      const f = doc.fields ?? {};
      const sampleSessions = numF(f, 'sampleSessions');
      const distinctParticipants = numF(f, 'distinctParticipants');
      if (sampleSessions < 3 || distinctParticipants < 3) continue;
      out.push({
        groupKey: strF(f, 'groupKey'),
        source: strF(f, 'source'),
        language: strF(f, 'language'),
        inputMethod: strF(f, 'inputMethod'),
        conditionMode: strF(f, 'conditionMode'),
        scriptId: strF(f, 'scriptId'),
        sampleSessions,
        distinctParticipants,
        totalKeystrokes: numF(f, 'totalKeystrokes'),
        totalOutputChars: numF(f, 'totalOutputChars'),
        meanKspc: numF(f, 'meanKspc'),
        meanCpm: numF(f, 'meanCpm'),
        backspaceRate: numF(f, 'backspaceRate'),
        candidateSelectRate: numF(f, 'candidateSelectRate'),
        exactMatchRate: numF(f, 'exactMatchRate'),
      });
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return out;
}
