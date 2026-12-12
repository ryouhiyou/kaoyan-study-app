export const DB_NAME = 'kaoyan_study_db';
export const IDB_NAME = 'kaoyan_study_idb_v1';
export const PACK_SEED_VERSION = 'v3.3';
export const QUIZ_SEED_VERSION = 'v1.0';
export const FORMULA_INTERVALS = [3, 7, 15, 30];

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT,
  daily_hours REAL,
  exam_date TEXT,
  description TEXT,
  meta_json TEXT
);

CREATE TABLE IF NOT EXISTS chapters (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  manual_light TEXT DEFAULT '',
  manual_note TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS daily_tasks (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  date TEXT NOT NULL,
  weekday TEXT,
  month TEXT,
  phase INTEGER DEFAULT 1,
  phase_name TEXT,
  subphase TEXT,
  chapter_id TEXT,
  kind TEXT DEFAULT 'study',
  main_text TEXT NOT NULL,
  catchup_text TEXT DEFAULT '',
  review_text TEXT DEFAULT '',
  homework_text TEXT DEFAULT '',
  tip_text TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS task_logs (
  task_id TEXT PRIMARY KEY,
  step_review INTEGER DEFAULT 0,
  step_catchup INTEGER DEFAULT 0,
  step_video INTEGER DEFAULT 0,
  step_hw INTEGER DEFAULT 0,
  done INTEGER DEFAULT 0,
  solved_total INTEGER DEFAULT 0,
  solved_correct INTEGER DEFAULT 0,
  difficulty TEXT DEFAULT '',
  reflection TEXT DEFAULT '',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS review_queue (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  chapter_id TEXT DEFAULT '',
  title TEXT NOT NULL,
  source_date TEXT,
  stage INTEGER DEFAULT 0,
  next_due_date TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS exam_records (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  name TEXT NOT NULL,
  scheduled_date TEXT,
  score REAL,
  max_score REAL DEFAULT 150,
  light TEXT DEFAULT '',
  note TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS checklists (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  batch TEXT,
  name TEXT NOT NULL,
  note TEXT DEFAULT '',
  done INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS formulas (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  card_type TEXT DEFAULT 'formula',
  is_true INTEGER DEFAULT -1,
  unlock_date TEXT DEFAULT '',
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,
  answer TEXT NOT NULL,
  condition_text TEXT DEFAULT '',
  pitfall_text TEXT DEFAULT '',
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS formula_progress (
  formula_id TEXT PRIMARY KEY,
  stage INTEGER DEFAULT 0,
  next_due_date TEXT NOT NULL,
  last_reviewed TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS daily_reflections (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  date TEXT NOT NULL,
  feynman_json TEXT DEFAULT '{}',
  blockers_json TEXT DEFAULT '[]',
  takeaway TEXT DEFAULT '',
  updated_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS mistake_notes (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  chapter_id TEXT DEFAULT '',
  date TEXT NOT NULL,
  problem_ref TEXT DEFAULT '',
  reason TEXT DEFAULT '',
  note TEXT NOT NULL,
  created_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS quiz_packs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT DEFAULT '',
  version TEXT DEFAULT '1.0.0',
  description TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  builtin INTEGER DEFAULT 0,
  updated_at TEXT DEFAULT '',
  payload_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_progress (
  pack_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  updated_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
`;

/** Pure UTC date arithmetic so local DST never shifts a calendar day. */
export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function localTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function cleanTopicTitle(mainText) {
  let txt = String(mainText || '').replace(/[`*]/g, '');
  for (const prefix of [
    '02.基础精讲:', '02 线代 / 01 基础精讲:', '01 基础精讲:', '08.强化剪辑版:',
    '02 线代 / 04 强化剪辑版:', '04 强化剪辑版:', '04.保100分系列:',
    '03.基础习题:', '05 强化习题:', '09 强化习题:', '05.月考模考:'
  ]) {
    txt = txt.replace(prefix, '');
  }
  txt = txt.replace(/\s*\([^)]*\)/g, '').trim();
  return txt.length > 26 ? txt.slice(0, 25) + '…' : txt;
}
