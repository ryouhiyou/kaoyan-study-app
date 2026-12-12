import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import {
  DB_NAME,
  FORMULA_INTERVALS,
  IDB_NAME,
  PACK_SEED_VERSION,
  QUIZ_SEED_VERSION,
  SCHEMA_SQL,
  addDays,
  cleanTopicTitle,
} from './schema.js';

const STORE_KEYS = {
  subjects: 'id',
  chapters: 'id',
  daily_tasks: 'id',
  task_logs: 'task_id',
  review_queue: 'id',
  exam_records: 'id',
  checklists: 'id',
  formulas: 'id',
  formula_progress: 'formula_id',
  daily_reflections: 'id',
  mistake_notes: 'id',
  quiz_packs: 'id',
  quiz_progress: 'pack_id',
  app_meta: 'key',
};

class SQLiteBackend {
  constructor() {
    this.mode = 'SQLite';
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
    this.db = null;
  }

  async open() {
    const isConn = (await this.sqlite.isConnection(DB_NAME, false)).result;
    if (isConn) {
      this.db = await this.sqlite.retrieveConnection(DB_NAME, false);
    } else {
      this.db = await this.sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
    }
    await this.db.open();
    await this.db.execute(SCHEMA_SQL);
    for (const stmt of [
      "ALTER TABLE daily_tasks ADD COLUMN review_text TEXT DEFAULT '';",
      "ALTER TABLE task_logs ADD COLUMN difficulty TEXT DEFAULT '';",
      "ALTER TABLE formulas ADD COLUMN card_type TEXT DEFAULT 'formula';",
      "ALTER TABLE formulas ADD COLUMN is_true INTEGER DEFAULT -1;",
      "ALTER TABLE formulas ADD COLUMN unlock_date TEXT DEFAULT '';",
    ]) {
      try {
        await this.db.execute(stmt);
      } catch (e) {
        // Column already exists
      }
    }
  }

  async getAll(table) {
    const res = await this.db.query(`SELECT * FROM ${table}`);
    return res.values || [];
  }

  async getOne(table, pkVal) {
    const pk = STORE_KEYS[table];
    const res = await this.db.query(`SELECT * FROM ${table} WHERE ${pk} = ?`, [pkVal]);
    return res.values && res.values.length ? res.values[0] : null;
  }

  async upsert(table, row) {
    const cols = Object.keys(row);
    const placeholders = cols.map(() => '?').join(',');
    const vals = cols.map((c) => (row[c] === undefined ? null : row[c]));
    await this.db.run(
      `INSERT OR REPLACE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`,
      vals
    );
  }

  async upsertMany(table, rows) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const placeholders = cols.map(() => '?').join(',');
    const sql = `INSERT OR REPLACE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`;
    const set = rows.map((r) => ({
      statement: sql,
      values: cols.map((c) => (r[c] === undefined ? null : r[c])),
    }));
    await this.db.executeSet(set);
  }

  async remove(table, pkVal) {
    const pk = STORE_KEYS[table];
    await this.db.run(`DELETE FROM ${table} WHERE ${pk} = ?`, [pkVal]);
  }

  async removeWhereSubject(table, subjectId) {
    await this.db.run(`DELETE FROM ${table} WHERE subject_id = ?`, [subjectId]);
  }

  async clearAll() {
    for (const t of Object.keys(STORE_KEYS)) {
      await this.db.execute(`DELETE FROM ${t};`);
    }
  }
}

class IndexedDBBackend {
  constructor() {
    this.mode = 'IndexedDB';
    this.db = null;
    this.mem = null;
  }

  async open() {
    if (typeof indexedDB === 'undefined') {
      this._enableMemoryFallback();
      return;
    }
    try {
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, 4);
        req.onupgradeneeded = (e) => {
          const idb = e.target.result;
          for (const [store, keyPath] of Object.entries(STORE_KEYS)) {
            if (!idb.objectStoreNames.contains(store)) {
              idb.createObjectStore(store, { keyPath });
            }
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      this._enableMemoryFallback();
    }
  }

  _enableMemoryFallback() {
    this.mode = 'Memory';
    this.mem = {};
    for (const k of Object.keys(STORE_KEYS)) this.mem[k] = new Map();
  }

  async getAll(table) {
    if (this.mem) return Array.from(this.mem[table].values());
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readonly');
      const req = tx.objectStore(table).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getOne(table, pkVal) {
    if (this.mem) return this.mem[table].get(pkVal) || null;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readonly');
      const req = tx.objectStore(table).get(pkVal);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async upsert(table, row) {
    const pk = STORE_KEYS[table];
    if (this.mem) {
      this.mem[table].set(row[pk], { ...row });
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readwrite');
      tx.objectStore(table).put({ ...row });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async upsertMany(table, rows) {
    if (!rows.length) return;
    const pk = STORE_KEYS[table];
    if (this.mem) {
      for (const r of rows) this.mem[table].set(r[pk], { ...r });
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readwrite');
      const store = tx.objectStore(table);
      for (const r of rows) store.put({ ...r });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async remove(table, pkVal) {
    if (this.mem) {
      this.mem[table].delete(pkVal);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readwrite');
      tx.objectStore(table).delete(pkVal);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async removeWhereSubject(table, subjectId) {
    const rows = await this.getAll(table);
    const pk = STORE_KEYS[table];
    const toDelete = rows.filter((r) => r.subject_id === subjectId).map((r) => r[pk]);
    if (!toDelete.length) return;
    if (this.mem) {
      for (const k of toDelete) this.mem[table].delete(k);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(table, 'readwrite');
      const store = tx.objectStore(table);
      for (const k of toDelete) store.delete(k);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearAll() {
    if (this.mem) {
      for (const k of Object.keys(STORE_KEYS)) this.mem[k].clear();
      return;
    }
    const tables = Object.keys(STORE_KEYS);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(tables, 'readwrite');
      for (const t of tables) tx.objectStore(t).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export class StudyDB {
  constructor() {
    this.backend = null;
  }

  get storageMode() {
    return this.backend ? this.backend.mode : 'Unknown';
  }

  async init(defaultMath2Pack, defaultQuizPack = null) {
    if (Capacitor.isNativePlatform()) {
      try {
        this.backend = new SQLiteBackend();
        await this.backend.open();
      } catch (err) {
        console.warn('SQLite init failed, falling back to IndexedDB:', err);
        this.backend = new IndexedDBBackend();
        await this.backend.open();
      }
    } else {
      this.backend = new IndexedDBBackend();
      await this.backend.open();
    }

    const existing = await this.backend.getOne('subjects', defaultMath2Pack.subject.id);
    const seedVer = await this.getMeta('seed_version', '');
    if (!existing || seedVer !== PACK_SEED_VERSION) {
      await this.importSubjectPack(defaultMath2Pack);
      await this.setMeta('seed_version', PACK_SEED_VERSION);
    }

    if (defaultQuizPack && defaultQuizPack.pack) {
      const existingQuiz = await this.backend.getOne('quiz_packs', defaultQuizPack.pack.id);
      const quizSeedVer = await this.getMeta('quiz_seed_version', '');
      if (!existingQuiz || quizSeedVer !== QUIZ_SEED_VERSION) {
        await this.saveQuizPack(defaultQuizPack, { builtin: true });
        await this.setMeta('quiz_seed_version', QUIZ_SEED_VERSION);
      }
    }
  }

  async importSubjectPack(pack) {
    if (!pack || !pack.subject || !pack.subject.id || !pack.subject.name) {
      throw new Error('学科计划包格式无效：缺少 subject.id 或 subject.name');
    }
    if (!Array.isArray(pack.chapters) || !Array.isArray(pack.tasks)) {
      throw new Error('学科计划包格式无效：缺少 chapters 或 tasks 数组');
    }

    const sid = String(pack.subject.id);
    await this.backend.upsert('subjects', {
      id: sid,
      name: String(pack.subject.name),
      color: pack.subject.color || '#2563EB',
      daily_hours: Number(pack.subject.dailyHours || 2),
      exam_date: pack.subject.examDate || '2027-12-18',
      description: pack.subject.description || '',
      meta_json: JSON.stringify({
        schemaVersion: pack.schemaVersion || 3,
        chapterGuides: pack.chapterGuides || {},
      }),
    });

    const existingCh = await this.backend.getAll('chapters');
    const chMap = new Map(existingCh.map((c) => [c.id, c]));
    const chRows = pack.chapters.map((c, idx) => {
      const prev = chMap.get(c.id);
      return {
        id: String(c.id),
        subject_id: sid,
        name: String(c.name),
        sort_order: Number(c.sortOrder ?? idx + 1),
        manual_light: prev ? prev.manual_light : '',
        manual_note: prev ? prev.manual_note : '',
      };
    });
    await this.backend.upsertMany('chapters', chRows);

    await this.backend.removeWhereSubject('daily_tasks', sid);
    const taskRows = pack.tasks.map((t) => ({
      id: String(t.id || `${sid}:${t.date}`),
      subject_id: sid,
      date: String(t.date),
      weekday: t.weekday || '',
      month: t.month || String(t.date).slice(0, 7),
      phase: Number(t.phase || 1),
      phase_name: t.phaseName || `阶段${t.phase || 1}`,
      subphase: t.subphase || '',
      chapter_id: t.chapterId || '',
      kind: t.kind || 'study',
      main_text: String(t.main || ''),
      catchup_text: String(t.catchup || ''),
      review_text: String(t.review || ''),
      homework_text: String(t.homework || ''),
      tip_text: String(t.tip || ''),
    }));
    await this.backend.upsertMany('daily_tasks', taskRows);

    if (Array.isArray(pack.formulas)) {
      await this.backend.removeWhereSubject('formulas', sid);
      const fRows = pack.formulas.map((f, idx) => ({
        id: String(f.id),
        subject_id: sid,
        chapter_id: String(f.chapterId || ''),
        card_type: String(f.cardType || 'formula'),
        is_true: f.cardType === 'concept' ? (f.isTrue ? 1 : 0) : -1,
        unlock_date: String(f.unlockDate || ''),
        title: String(f.title || ''),
        prompt: String(f.prompt || ''),
        answer: String(f.answer || ''),
        condition_text: String(f.condition || ''),
        pitfall_text: String(f.pitfall || ''),
        sort_order: idx + 1,
      }));
      await this.backend.upsertMany('formulas', fRows);
    }

    if (Array.isArray(pack.exams) && pack.exams.length) {
      const existingEx = await this.backend.getAll('exam_records');
      const exMap = new Map(existingEx.map((e) => [e.id, e]));
      const exRows = pack.exams.map((e) => {
        const prev = exMap.get(e.id);
        return {
          id: String(e.id),
          subject_id: sid,
          name: String(e.name),
          scheduled_date: e.scheduledDate || '',
          score: prev ? prev.score : null,
          max_score: Number(e.maxScore || 150),
          light: prev ? prev.light : '',
          note: prev ? prev.note : '',
        };
      });
      await this.backend.upsertMany('exam_records', exRows);
    }

    if (Array.isArray(pack.checklists) && pack.checklists.length) {
      const existingCl = await this.backend.getAll('checklists');
      const clMap = new Map(existingCl.map((c) => [c.id, c]));
      const clRows = pack.checklists.map((c, idx) => {
        const prev = clMap.get(c.id);
        return {
          id: String(c.id),
          subject_id: sid,
          batch: c.batch || '资料清单',
          name: String(c.name),
          note: c.note || '',
          done: prev ? prev.done : Number(c.done ? 1 : 0),
          sort_order: Number(c.sortOrder ?? idx),
        };
      });
      await this.backend.upsertMany('checklists', clRows);
    }
  }

  async removeSubject(subjectId) {
    const tasks = await this.backend.getAll('daily_tasks');
    for (const t of tasks.filter((x) => x.subject_id === subjectId)) {
      await this.backend.remove('task_logs', t.id);
    }
    const forms = await this.backend.getAll('formulas');
    for (const f of forms.filter((x) => x.subject_id === subjectId)) {
      await this.backend.remove('formula_progress', f.id);
    }
    await this.backend.removeWhereSubject('daily_tasks', subjectId);
    await this.backend.removeWhereSubject('chapters', subjectId);
    await this.backend.removeWhereSubject('formulas', subjectId);
    await this.backend.removeWhereSubject('daily_reflections', subjectId);
    await this.backend.removeWhereSubject('mistake_notes', subjectId);
    await this.backend.removeWhereSubject('review_queue', subjectId);
    await this.backend.removeWhereSubject('exam_records', subjectId);
    await this.backend.removeWhereSubject('checklists', subjectId);
    await this.backend.remove('subjects', subjectId);
  }

  async getMeta(key, fallback = null) {
    const row = await this.backend.getOne('app_meta', key);
    return row ? row.value : fallback;
  }

  async setMeta(key, value) {
    await this.backend.upsert('app_meta', { key, value: String(value) });
  }

  async getSubjects() {
    return this.backend.getAll('subjects');
  }

  async getChapters(subjectId) {
    const rows = await this.backend.getAll('chapters');
    return rows
      .filter((r) => r.subject_id === subjectId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }

  async getChapterGuides(subjectId) {
    const sub = await this.backend.getOne('subjects', subjectId);
    if (!sub || !sub.meta_json) return {};
    try {
      const parsed = JSON.parse(sub.meta_json);
      return parsed.chapterGuides || {};
    } catch (e) {
      return {};
    }
  }

  async getAllTasks(subjectId = 'all') {
    const rows = await this.backend.getAll('daily_tasks');
    const filtered = subjectId === 'all' ? rows : rows.filter((r) => r.subject_id === subjectId);
    return filtered.sort((a, b) => a.date.localeCompare(b.date) || a.subject_id.localeCompare(b.subject_id));
  }

  async getTaskLogsMap() {
    const rows = await this.backend.getAll('task_logs');
    return new Map(rows.map((r) => [r.task_id, r]));
  }

  async upsertTaskLog(taskId, patch) {
    const prev = (await this.backend.getOne('task_logs', taskId)) || {
      task_id: taskId,
      step_review: 0,
      step_catchup: 0,
      step_video: 0,
      step_hw: 0,
      done: 0,
      solved_total: 0,
      solved_correct: 0,
      difficulty: '',
      reflection: '',
      updated_at: '',
    };
    const next = {
      ...prev,
      ...patch,
      task_id: taskId,
      updated_at: new Date().toISOString(),
    };
    await this.backend.upsert('task_logs', next);
    return next;
  }

  async setTaskDifficulty(task, difficulty) {
    const updated = await this.upsertTaskLog(task.id, { difficulty });
    const id3 = `auto_${task.id}_3`;
    const id7 = `auto_${task.id}_7`;
    if (difficulty === 'hard') {
      const topic = cleanTopicTitle(task.main_text);
      const nowIso = new Date().toISOString();
      await this.backend.upsertMany('review_queue', [
        {
          id: id3,
          subject_id: task.subject_id,
          chapter_id: task.chapter_id || '',
          title: `巩固「${topic}」错题（第1轮加强）`,
          source_date: task.date,
          stage: 1,
          next_due_date: addDays(task.date, 3),
          status: 'active',
          created_at: nowIso,
        },
        {
          id: id7,
          subject_id: task.subject_id,
          chapter_id: task.chapter_id || '',
          title: `巩固「${topic}」错题（第2轮加强）`,
          source_date: task.date,
          stage: 2,
          next_due_date: addDays(task.date, 7),
          status: 'active',
          created_at: nowIso,
        },
      ]);
    } else {
      for (const rid of [id3, id7]) {
        const cur = await this.backend.getOne('review_queue', rid);
        if (cur && cur.status === 'active') {
          await this.backend.remove('review_queue', rid);
        }
      }
    }
    return updated;
  }

  async getDueReviews(dateStr, subjectId = 'all') {
    const rows = await this.backend.getAll('review_queue');
    return rows
      .filter(
        (r) =>
          (subjectId === 'all' || r.subject_id === subjectId) &&
          r.next_due_date <= dateStr &&
          (r.status === 'active' || r.next_due_date === dateStr)
      )
      .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
  }

  async toggleReviewItemDone(id) {
    const item = await this.backend.getOne('review_queue', id);
    if (!item) return null;
    const nextStatus = item.status === 'mastered' ? 'active' : 'mastered';
    const next = { ...item, status: nextStatus };
    await this.backend.upsert('review_queue', next);
    return next;
  }

  async getSubjectFormulas(subjectId) {
    const rows = await this.backend.getAll('formulas');
    return rows
      .filter((r) => r.subject_id === subjectId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }

  async getDueFormulas(
    dateStr,
    subjectId,
    unlockedChapterIds,
    currentChapterId = '',
    limit = 6,
    allowExtra = false,
    mode = 'mix'
  ) {
    const [allForms, progRows] = await Promise.all([
      this.getSubjectFormulas(subjectId),
      this.backend.getAll('formula_progress'),
    ]);
    const progMap = new Map(progRows.map((p) => [p.formula_id, p]));
    const unlockedSet = new Set(unlockedChapterIds);
    const pool = allForms.filter((f) =>
      f.unlock_date ? f.unlock_date <= dateStr : unlockedSet.has(f.chapter_id)
    );

    const classify = (items) => {
      const due = [];
      const unseen = [];
      const future = [];
      for (const f of items) {
        const p = progMap.get(f.id);
        if (!p) {
          unseen.push({ ...f, _prog: null });
        } else if (p.next_due_date <= dateStr) {
          due.push({ ...f, _prog: p });
        } else {
          future.push({ ...f, _prog: p });
        }
      }
      due.sort(
        (a, b) =>
          (a._prog.stage || 0) - (b._prog.stage || 0) ||
          a._prog.next_due_date.localeCompare(b._prog.next_due_date)
      );
      unseen.sort((a, b) => {
        const uDiff = (b.unlock_date || '').localeCompare(a.unlock_date || '');
        if (uDiff !== 0) return uDiff;
        const aCur = a.chapter_id === currentChapterId ? 0 : 1;
        const bCur = b.chapter_id === currentChapterId ? 0 : 1;
        return aCur - bCur || (a.sort_order || 0) - (b.sort_order || 0);
      });
      future.sort((a, b) => a._prog.next_due_date.localeCompare(b._prog.next_due_date));
      const ordered = [...due, ...unseen, ...(allowExtra ? future : [])];
      return { due, unseen, ordered };
    };

    const formulaPool = pool.filter((f) => (f.card_type || 'formula') !== 'concept');
    const conceptPool = pool.filter((f) => f.card_type === 'concept');

    let picked = [];
    let dueCount = 0;
    let unseenCount = 0;

    if (mode === 'formula') {
      const res = classify(formulaPool);
      picked = res.ordered.slice(0, limit);
      dueCount = res.due.length;
      unseenCount = res.unseen.length;
    } else if (mode === 'concept') {
      const res = classify(conceptPool);
      picked = res.ordered.slice(0, limit);
      dueCount = res.due.length;
      unseenCount = res.unseen.length;
    } else {
      const fRes = classify(formulaPool);
      const cRes = classify(conceptPool);
      dueCount = fRes.due.length + cRes.due.length;
      unseenCount = fRes.unseen.length + cRes.unseen.length;

      const fTarget = Math.ceil(limit / 2);
      const cTarget = Math.floor(limit / 2);
      const fSlice = fRes.ordered.slice(0, fTarget);
      const cSlice = cRes.ordered.slice(0, cTarget);

      // Interleave [formula, concept, formula, concept, ...]
      const maxPair = Math.max(fSlice.length, cSlice.length);
      for (let i = 0; i < maxPair; i++) {
        if (i < fSlice.length) picked.push(fSlice[i]);
        if (i < cSlice.length) picked.push(cSlice[i]);
      }

      // Backfill if one bucket had fewer available cards than target
      if (picked.length < limit) {
        const usedIds = new Set(picked.map((x) => x.id));
        const extra = [...fRes.ordered, ...cRes.ordered].filter((x) => !usedIds.has(x.id));
        picked.push(...extra.slice(0, limit - picked.length));
      }
    }

    return {
      items: picked.slice(0, limit),
      totalUnlocked: pool.length,
      formulaCount: formulaPool.length,
      conceptCount: conceptPool.length,
      dueCount,
      unseenCount,
    };
  }

  async getReviewBuckets(
    dateStr,
    subjectId,
    unlockedChapterIds,
    scope = 'recent',
    cardType = 'concept',
    limit = 6,
    allowExtra = false
  ) {
    const [allForms, progRows] = await Promise.all([
      this.getSubjectFormulas(subjectId),
      this.backend.getAll('formula_progress'),
    ]);
    const progMap = new Map(progRows.map((p) => [p.formula_id, p]));
    const unlockedSet = new Set(unlockedChapterIds);
    const unlockedPool = allForms.filter((f) =>
      f.unlock_date ? f.unlock_date <= dateStr : unlockedSet.has(f.chapter_id)
    );

    const cutoff = addDays(dateStr, -2);
    let recentPool = unlockedPool.filter((f) => f.unlock_date && f.unlock_date >= cutoff);
    if (!recentPool.length && unlockedPool.length) {
      const distinctDates = [...new Set(unlockedPool.map((f) => f.unlock_date).filter(Boolean))].sort((a, b) =>
        b.localeCompare(a)
      );
      if (distinctDates.length) {
        const topDates = new Set(distinctDates.slice(0, 2));
        recentPool = unlockedPool.filter((f) => f.unlock_date && topDates.has(f.unlock_date));
      } else {
        recentPool = unlockedPool.slice(0, Math.min(4, unlockedPool.length));
      }
    }
    const recentIds = new Set(recentPool.map((f) => f.id));
    const rollingPool = unlockedPool.filter((f) => !recentIds.has(f.id));

    const targetPool = scope === 'rolling' ? rollingPool : recentPool;
    const conceptCount = targetPool.filter((f) => f.card_type === 'concept').length;
    const formulaCount = targetPool.filter((f) => (f.card_type || 'formula') !== 'concept').length;

    const filtered = targetPool.filter((f) =>
      cardType === 'concept' ? f.card_type === 'concept' : (f.card_type || 'formula') !== 'concept'
    );

    const due = [];
    const unseen = [];
    const future = [];
    for (const f of filtered) {
      const p = progMap.get(f.id);
      if (!p) {
        unseen.push({ ...f, _prog: null });
      } else if (p.next_due_date <= dateStr) {
        due.push({ ...f, _prog: p });
      } else {
        future.push({ ...f, _prog: p });
      }
    }

    due.sort(
      (a, b) =>
        (a._prog.stage || 0) - (b._prog.stage || 0) ||
        a._prog.next_due_date.localeCompare(b._prog.next_due_date)
    );
    unseen.sort((a, b) => {
      if (scope === 'rolling') {
        return (a.sort_order || 0) - (b.sort_order || 0);
      }
      const uDiff = (b.unlock_date || '').localeCompare(a.unlock_date || '');
      return uDiff !== 0 ? uDiff : (a.sort_order || 0) - (b.sort_order || 0);
    });
    future.sort((a, b) => a._prog.next_due_date.localeCompare(b._prog.next_due_date));

    const ordered = [...due, ...unseen, ...(allowExtra ? future : [])];
    return {
      items: ordered.slice(0, limit),
      conceptCount,
      formulaCount,
      recentTotal: recentPool.length,
      rollingTotal: rollingPool.length,
      dueCount: due.length,
      unseenCount: unseen.length,
    };
  }

  async rateFormula(formulaId, remembered, todayStr) {
    const prev = await this.backend.getOne('formula_progress', formulaId);
    if (remembered) {
      const curStage = prev ? Number(prev.stage || 0) : 0;
      const interval = FORMULA_INTERVALS[Math.min(curStage, FORMULA_INTERVALS.length - 1)];
      const nextStage = Math.min(curStage + 1, FORMULA_INTERVALS.length - 1);
      const row = {
        formula_id: formulaId,
        stage: nextStage,
        next_due_date: addDays(todayStr, interval),
        last_reviewed: todayStr,
      };
      await this.backend.upsert('formula_progress', row);
      return row;
    } else {
      const row = {
        formula_id: formulaId,
        stage: 0,
        next_due_date: addDays(todayStr, 1),
        last_reviewed: todayStr,
      };
      await this.backend.upsert('formula_progress', row);
      return row;
    }
  }

  async scheduleFormulaTomorrow(formulaId, todayStr) {
    const row = {
      formula_id: formulaId,
      stage: 0,
      next_due_date: addDays(todayStr, 1),
      last_reviewed: todayStr,
    };
    await this.backend.upsert('formula_progress', row);
    return row;
  }

  async getReflection(subjectId, dateStr) {
    return this.backend.getOne('daily_reflections', `${subjectId}:${dateStr}`);
  }

  async saveReflection({ subjectId, date, feynman, blockers, takeaway }) {
    const row = {
      id: `${subjectId}:${date}`,
      subject_id: subjectId,
      date,
      feynman_json: JSON.stringify(feynman || {}),
      blockers_json: JSON.stringify(blockers || []),
      takeaway: String(takeaway || ''),
      updated_at: new Date().toISOString(),
    };
    await this.backend.upsert('daily_reflections', row);
    return row;
  }

  async getRecentReflections(subjectId, limit = 7) {
    const rows = await this.backend.getAll('daily_reflections');
    return rows
      .filter((r) => r.subject_id === subjectId)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit);
  }

  async addMistakeNote({ subjectId, chapterId, date, problemRef, reason, note }) {
    const cleanNote = String(note || '').trim();
    if (!cleanNote) throw new Error('反思内容不能为空');
    const row = {
      id: `mn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      subject_id: subjectId,
      chapter_id: String(chapterId || ''),
      date: String(date),
      problem_ref: String(problemRef || '').trim(),
      reason: String(reason || '').trim(),
      note: cleanNote,
      created_at: new Date().toISOString(),
    };
    await this.backend.upsert('mistake_notes', row);
    return row;
  }

  async getMistakeNotes(subjectId, dateStr = '') {
    const rows = await this.backend.getAll('mistake_notes');
    return rows
      .filter((r) => r.subject_id === subjectId && (!dateStr || r.date === dateStr))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || ''));
  }

  async deleteMistakeNote(id) {
    await this.backend.remove('mistake_notes', id);
  }

  /**
   * Postpone unfinished items from a day into tomorrow's review_queue,
   * and mark the source task closed with a postpone note.
   */
  async postponeUnfinishedToTomorrow(task, unfinishedItems = []) {
    const tomorrow = addDays(task.date, 1);
    const now = new Date().toISOString();
    const items = unfinishedItems.filter((it) => it && it.title);
    const queueRows = items.map((item, idx) => ({
      id: `post_${task.date}_${idx}`,
      subject_id: task.subject_id,
      chapter_id: task.chapter_id || '',
      title: item.title,
      source_date: task.date,
      stage: 1,
      next_due_date: tomorrow,
      status: 'active',
      created_at: now,
    }));
    if (queueRows.length) {
      await this.backend.upsertMany('review_queue', queueRows);
    }
    await this.upsertTaskLog(task.id, {
      done: 1,
      reflection: '未完成项已推迟至明日',
    });
    return { tomorrow, count: queueRows.length };
  }

  /**
   * Shift a day's study schedule forward by 1 day into the nearest upcoming rest buffer
   * (or next non-holiday day), turning fromDate into a rest/catch-up buffer day.
   */
  async shiftScheduleForwardOneDay(subjectId, fromDate) {
    const tasks = await this.getAllTasks(subjectId);
    const startIdx = tasks.findIndex((t) => t.date === fromDate);
    if (startIdx < 0) {
      return { shiftedCount: 0, reason: '未找到当天计划' };
    }
    const startTask = tasks[startIdx];
    if (startTask.kind === 'rest' || startTask.kind === 'holiday') {
      return { shiftedCount: 0, reason: '休整/节假日无需顺延' };
    }

    // Look for earliest rest buffer strictly after fromDate within 14 days
    let endIdx = -1;
    let usedSundayBuffer = false;
    const maxLookaheadDate = addDays(fromDate, 14);
    for (let i = startIdx + 1; i < tasks.length; i++) {
      if (tasks[i].date > maxLookaheadDate) break;
      if (tasks[i].kind === 'rest') {
        endIdx = i;
        usedSundayBuffer = true;
        break;
      }
    }
    // Fallback: stop before the final exam day (second-to-last day)
    if (endIdx < 0) {
      endIdx = Math.max(startIdx + 1, tasks.length - 2);
    }
    if (endIdx <= startIdx) {
      return { shiftedCount: 0, reason: '后续已无顺延空间' };
    }

    const movable = tasks.slice(startIdx, endIdx + 1).filter((t) => t.kind !== 'holiday');
    if (movable.length < 2) {
      return { shiftedCount: 0, reason: '后续已无顺延空间' };
    }

    const absorbedDate = movable[movable.length - 1].date;
    const copyFields = [
      'phase',
      'phase_name',
      'subphase',
      'chapter_id',
      'kind',
      'main_text',
      'catchup_text',
      'review_text',
      'homework_text',
      'tip_text',
    ];
    const snapshots = movable.map((row) => {
      const snap = {};
      for (const f of copyFields) snap[f] = row[f] || '';
      return snap;
    });

    const updated = movable.map((row, idx) => {
      if (idx === 0) {
        return {
          ...row,
          kind: 'rest',
          main_text: '**今日已顺延 · 休整调整**',
          catchup_text: '',
          review_text: '',
          homework_text: '',
          tip_text: usedSundayBuffer
            ? `原计划顺延 1 天，已占用 ${absorbedDate} 周日缓冲日`
            : `原计划顺延 1 天至 ${movable[1].date}`,
        };
      }
      return {
        ...row,
        ...snapshots[idx - 1],
      };
    });

    await this.backend.upsertMany('daily_tasks', updated);
    return {
      shiftedCount: updated.length - 1,
      absorbedDate,
      usedSundayBuffer,
    };
  }

  async getExams(subjectId = 'all') {
    const rows = await this.backend.getAll('exam_records');
    const filtered = subjectId === 'all' ? rows : rows.filter((r) => r.subject_id === subjectId);
    return filtered.sort((a, b) => (a.scheduled_date || '').localeCompare(b.scheduled_date || ''));
  }

  async updateExam(id, patch) {
    const prev = await this.backend.getOne('exam_records', id);
    if (!prev) return;
    await this.backend.upsert('exam_records', { ...prev, ...patch });
  }

  async getChecklists(subjectId = 'all') {
    const rows = await this.backend.getAll('checklists');
    const filtered = subjectId === 'all' ? rows : rows.filter((r) => r.subject_id === subjectId);
    return filtered.sort((a, b) => a.subject_id.localeCompare(b.subject_id) || a.sort_order - b.sort_order);
  }

  async toggleChecklist(id) {
    const prev = await this.backend.getOne('checklists', id);
    if (!prev) return;
    await this.backend.upsert('checklists', { ...prev, done: prev.done ? 0 : 1 });
  }

  async exportFullBackup() {
    const backup = { exportedAt: new Date().toISOString(), schemaVersion: 3, tables: {} };
    for (const t of Object.keys(STORE_KEYS)) {
      backup.tables[t] = await this.backend.getAll(t);
    }
    return backup;
  }

  async importFullBackup(backup) {
    if (!backup || !backup.tables || !Array.isArray(backup.tables.subjects)) {
      throw new Error('备份数据格式无效');
    }
    await this.backend.clearAll();
    for (const t of Object.keys(STORE_KEYS)) {
      const rows = backup.tables[t];
      if (Array.isArray(rows) && rows.length) {
        await this.backend.upsertMany(t, rows);
      }
    }
  }

  async resetAll(defaultMath2Pack, defaultQuizPack = null) {
    await this.backend.clearAll();
    await this.importSubjectPack(defaultMath2Pack);
    await this.setMeta('seed_version', PACK_SEED_VERSION);
    if (defaultQuizPack && defaultQuizPack.pack) {
      await this.saveQuizPack(defaultQuizPack, { builtin: true });
      await this.setMeta('quiz_seed_version', QUIZ_SEED_VERSION);
    }
  }

  async getQuizPacks() {
    const rows = await this.backend.getAll('quiz_packs');
    return rows
      .map((r) => {
        let payload = null;
        try {
          payload = JSON.parse(r.payload_json);
        } catch (e) {
          payload = null;
        }
        return {
          id: r.id,
          name: r.name,
          short_name: r.short_name || r.name,
          version: r.version || '1.0.0',
          description: r.description || '',
          source_url: r.source_url || '',
          builtin: !!r.builtin,
          updated_at: r.updated_at || '',
          payload,
        };
      })
      .filter((x) => x.payload)
      .sort((a, b) => (b.builtin ? 1 : 0) - (a.builtin ? 1 : 0) || a.name.localeCompare(b.name));
  }

  async saveQuizPack(packData, opts = {}) {
    if (!packData || packData.schemaType !== 'kaoyan-quiz-pack') {
      throw new Error('复习资料包格式无效：缺少 schemaType: "kaoyan-quiz-pack"');
    }
    if (!packData.pack || !packData.pack.id || !packData.pack.name) {
      throw new Error('复习资料包格式无效：缺少 pack.id 或 pack.name');
    }
    const id = String(packData.pack.id);
    const prev = await this.backend.getOne('quiz_packs', id);
    const sourceUrl = opts.sourceUrl ?? packData.pack.sourceUrl ?? prev?.source_url ?? '';
    const mergedPayload = {
      ...packData,
      pack: {
        ...packData.pack,
        sourceUrl,
      },
    };
    await this.backend.upsert('quiz_packs', {
      id,
      name: String(packData.pack.name),
      short_name: String(packData.pack.shortName || packData.pack.name),
      version: String(packData.pack.version || '1.0.0'),
      description: String(packData.pack.description || ''),
      source_url: String(sourceUrl),
      builtin: opts.builtin !== undefined ? (opts.builtin ? 1 : 0) : prev?.builtin ? 1 : 0,
      updated_at: String(packData.pack.updatedAt || new Date().toISOString().slice(0, 10)),
      payload_json: JSON.stringify(mergedPayload),
    });
    return id;
  }

  async removeQuizPack(packId) {
    await this.backend.remove('quiz_packs', packId);
    await this.backend.remove('quiz_progress', packId);
  }

  async getQuizProgress(packId) {
    const row = await this.backend.getOne('quiz_progress', packId);
    if (!row || !row.state_json) return null;
    try {
      return JSON.parse(row.state_json);
    } catch (e) {
      return null;
    }
  }

  async saveQuizProgress(packId, stateObj) {
    await this.backend.upsert('quiz_progress', {
      pack_id: packId,
      state_json: JSON.stringify(stateObj),
      updated_at: new Date().toISOString(),
    });
  }
}
