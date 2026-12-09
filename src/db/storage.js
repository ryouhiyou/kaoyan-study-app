import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { DB_NAME, IDB_NAME, REVIEW_INTERVALS, SCHEMA_SQL, addDays } from './schema.js';

const STORE_KEYS = {
  subjects: 'id',
  chapters: 'id',
  daily_tasks: 'id',
  task_logs: 'task_id',
  review_queue: 'id',
  exam_records: 'id',
  checklists: 'id',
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
    const tables = Object.keys(STORE_KEYS);
    for (const t of tables) {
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
        const req = indexedDB.open(IDB_NAME, 1);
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

  async init(defaultMath2Pack) {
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
    if (!existing) {
      await this.importSubjectPack(defaultMath2Pack);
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
      meta_json: JSON.stringify({ schemaVersion: pack.schemaVersion || 1 }),
    });

    // Preserve manual_light & manual_note if chapter already exists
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
      homework_text: String(t.homework || ''),
      tip_text: String(t.tip || ''),
    }));
    await this.backend.upsertMany('daily_tasks', taskRows);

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
    const delTaskIds = tasks.filter((t) => t.subject_id === subjectId).map((t) => t.id);
    for (const tid of delTaskIds) {
      await this.backend.remove('task_logs', tid);
    }
    await this.backend.removeWhereSubject('daily_tasks', subjectId);
    await this.backend.removeWhereSubject('chapters', subjectId);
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

  async getAllTasks(subjectId = 'all') {
    const rows = await this.backend.getAll('daily_tasks');
    const filtered = subjectId === 'all' ? rows : rows.filter((r) => r.subject_id === subjectId);
    return filtered.sort((a, b) => a.date.localeCompare(b.date) || a.subject_id.localeCompare(b.subject_id));
  }

  async getTaskLogsMap() {
    const rows = await this.backend.getAll('task_logs');
    const map = new Map();
    for (const r of rows) map.set(r.task_id, r);
    return map;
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

  async getChaptersWithStats(subjectId = 'all') {
    const [chapters, tasks, logs] = await Promise.all([
      this.backend.getAll('chapters'),
      this.backend.getAll('daily_tasks'),
      this.backend.getAll('task_logs'),
    ]);
    const logMap = new Map(logs.map((l) => [l.task_id, l]));
    const chTotals = new Map();

    for (const t of tasks) {
      if (!t.chapter_id) continue;
      const log = logMap.get(t.id);
      if (!log) continue;
      const tot = Number(log.solved_total || 0);
      const cor = Number(log.solved_correct || 0);
      if (tot > 0) {
        const cur = chTotals.get(t.chapter_id) || { total: 0, correct: 0 };
        cur.total += tot;
        cur.correct += Math.min(cor, tot);
        chTotals.set(t.chapter_id, cur);
      }
    }

    const filtered = subjectId === 'all' ? chapters : chapters.filter((c) => c.subject_id === subjectId);
    return filtered
      .sort((a, b) => a.subject_id.localeCompare(b.subject_id) || a.sort_order - b.sort_order)
      .map((c) => {
        const stat = chTotals.get(c.id) || { total: 0, correct: 0 };
        const autoAcc = stat.total > 0 ? Math.round((stat.correct * 100) / stat.total) : null;
        const autoLight = autoAcc === null ? '' : autoAcc >= 80 ? 'g' : autoAcc >= 60 ? 'y' : 'r';
        const effectiveLight = c.manual_light || autoLight;
        return {
          ...c,
          solvedTotal: stat.total,
          solvedCorrect: stat.correct,
          autoAcc,
          autoLight,
          effectiveLight,
        };
      });
  }

  async updateChapterManual(chapterId, patch) {
    const prev = await this.backend.getOne('chapters', chapterId);
    if (!prev) return;
    await this.backend.upsert('chapters', { ...prev, ...patch });
  }

  async getAllReviews(subjectId = 'all') {
    const rows = await this.backend.getAll('review_queue');
    const filtered = subjectId === 'all' ? rows : rows.filter((r) => r.subject_id === subjectId);
    return filtered.sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
  }

  async getDueReviews(todayStr, subjectId = 'all') {
    const all = await this.getAllReviews(subjectId);
    return all.filter((r) => r.status === 'active' && r.next_due_date <= todayStr);
  }

  async addReviewItem({ subjectId, chapterId = '', title, sourceDate }) {
    const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const row = {
      id,
      subject_id: subjectId,
      chapter_id: chapterId,
      title: title.trim(),
      source_date: sourceDate,
      stage: 0,
      next_due_date: addDays(sourceDate, REVIEW_INTERVALS[0]),
      status: 'active',
      created_at: new Date().toISOString(),
    };
    await this.backend.upsert('review_queue', row);
    return row;
  }

  async advanceReviewItem(id, mastered, todayStr) {
    const item = await this.backend.getOne('review_queue', id);
    if (!item) return null;
    if (mastered) {
      const nextStage = Number(item.stage || 0) + 1;
      if (nextStage >= REVIEW_INTERVALS.length) {
        const updated = { ...item, stage: nextStage, status: 'mastered' };
        await this.backend.upsert('review_queue', updated);
        return updated;
      }
      const updated = {
        ...item,
        stage: nextStage,
        next_due_date: addDays(todayStr, REVIEW_INTERVALS[nextStage]),
      };
      await this.backend.upsert('review_queue', updated);
      return updated;
    } else {
      const updated = {
        ...item,
        stage: 0,
        next_due_date: addDays(todayStr, 1),
      };
      await this.backend.upsert('review_queue', updated);
      return updated;
    }
  }

  async deleteReviewItem(id) {
    await this.backend.remove('review_queue', id);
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
    const backup = { exportedAt: new Date().toISOString(), schemaVersion: 1, tables: {} };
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

  async resetAll(defaultMath2Pack) {
    await this.backend.clearAll();
    await this.importSubjectPack(defaultMath2Pack);
  }
}
