import './styles/main.css';
import math2Pack from './data/math2_pack.json';
import sample408Pack from './data/sample_408_pack.json';
import harmonyosQuizPack from './data/harmonyos_quiz_pack.json';
import { StudyDB } from './db/storage.js';
import { addDays, localTodayStr } from './db/schema.js';
import { DEFAULT_OTA_URL, applyOtaUrl, applyOtaZipFile, getOtaStatus, resetOtaBuiltin } from './ota.js';
import { renderMathHtml } from './mathRender.js';
import { createQuizController } from './quiz.js';

const db = new StudyDB();
const quizCtrl = createQuizController({
  db,
  esc,
  haptic,
  showToast,
  defaultQuizPack: harmonyosQuizPack,
});

let subjects = [];
let chaptersMap = new Map();
let allTasks = [];
let logMap = new Map();
let chapterGuides = {};
let activeSubjectId = 'math2';
let selectedDate = localTodayStr();
let activeView = 'today';
let todaySubpage = ''; // '', 'detail', 'reflection'
let detailStepField = '';
let calendarTab = 'month';
let calMonth = '';
let meSubpage = '';
let themeMode = 'auto';
let lastBackTs = 0;
let showPostponeMenu = false;

// Reflection mistake form state
let rfReason = '定义漏条件';

const BLOCKER_CHIPS = [
  '定义漏条件',
  '公式记错',
  '第一步没思路',
  '换元凑不出',
  '计算粗心',
  '概念混淆',
];

function haptic() {
  try {
    if (navigator.vibrate) navigator.vibrate(10);
  } catch (e) {}
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMd(s) {
  let out = esc(s);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

function cleanTodayTaskText(field, rawText, task = null) {
  if (field === 'step_hw' && task) {
    if (task.catchup_text && task.homework_text) return '习题补刷 + 今日作业';
    if (task.review_text && task.homework_text) return '滚动复习 + 今日作业';
  }
  let txt = String(rawText || '');
  for (const prefix of [
    '`02.基础精讲`: ', '`02 线代 / 01 基础精讲`: ', '`01 基础精讲`: ', '`08.强化剪辑版`: ',
    '`02 线代 / 04 强化剪辑版`: ', '`04 强化剪辑版`: ', '`04.保100分系列`: ',
    '`03.基础习题`: ', '`05 强化习题`: ', '`09 强化习题`: ', '`05.月考模考`: ',
    '`06.基础阶段小测`: ', '`03.基础小测`: ', '`01.导学班会`: ',
  ]) {
    txt = txt.replaceAll(prefix, '');
  }
  txt = txt.replace(/`/g, '');
  txt = txt.replace(/（[^）]*(?:已写过|错题看|不看解析|整章学完)[^）]*）/g, '');
  txt = txt.replace(/\*\([^)]*跳[^)]*\)\*/g, '');
  txt = txt.replace(/\b(\d+(?:-\d+)?)\.(?:高数|线代)?\d+(?:[-_.]\d+)+\s*(?=[\u4e00-\u9fa5A-Za-z])/g, '$1 ');
  txt = txt.replace(/\b(\d+(?:-\d+)?)\.(\d+(?:[-_.]\d+)+)/g, '$1 $2');
  txt = txt.replace(/\s{2,}/g, ' ').trim();
  let out = esc(txt);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<span style="color:var(--muted);font-size:13px">$1</span>');
  return out;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.style.display = 'none';
  }, 2400);
}

function applyTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = themeMode === 'dark' || (themeMode === 'auto' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0B1120' : '#F2F4F8');
}

function formatCnDate(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${m}月${d}日`;
}

function getAllDatesSorted() {
  return allTasks.map((t) => t.date).sort();
}

function clampSelectedDate() {
  const dates = getAllDatesSorted();
  if (!dates.length) return;
  if (selectedDate < dates[0]) selectedDate = dates[0];
  else if (selectedDate > dates[dates.length - 1]) selectedDate = dates[dates.length - 1];
  if (!calMonth) calMonth = selectedDate.slice(0, 7);
}

function getUnlockedChapters(dateStr) {
  const set = new Set();
  if (activeSubjectId === 'math2') {
    set.add('c1');
    set.add('c2');
  }
  for (const t of allTasks) {
    if (t.date <= dateStr && t.chapter_id) {
      set.add(t.chapter_id);
    }
  }
  return Array.from(set);
}

function computeStreak() {
  const today = localTodayStr();
  let streak = 0;
  const past = allTasks.filter((t) => t.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  for (let i = 0; i < past.length; i++) {
    const t = past[i];
    const done = !!logMap.get(t.id)?.done;
    if (i === 0 && t.date === today && !done) continue;
    if (done) streak++;
    else break;
  }
  return streak;
}

function daysToExam() {
  const curSub = subjects.find((s) => s.id === activeSubjectId) || subjects[0];
  const exDate = curSub?.exam_date || '2027-12-18';
  const c = new Date(localTodayStr() + 'T00:00:00');
  const e = new Date(exDate + 'T00:00:00');
  return Math.round((e - c) / 86400000);
}

function shortChapterName(chapterId) {
  return (chaptersMap.get(chapterId)?.name || '').replace(/^(?:高数|线代)/, '');
}

function renderSubjectBar() {
  const bar = document.getElementById('subjectBar');
  if (!bar) return;
  if (subjects.length <= 1 || todaySubpage || meSubpage || activeView === 'quiz') {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'inline-flex';
  bar.innerHTML = subjects
    .map(
      (s) =>
        `<button class="sub-pill${s.id === activeSubjectId ? ' active' : ''}" data-sub-pick="${esc(s.id)}">${esc(s.name)}</button>`
    )
    .join('');
  bar.querySelectorAll('[data-sub-pick]').forEach((b) => {
    b.onclick = async () => {
      haptic();
      activeSubjectId = b.dataset.subPick;
      await db.setMeta('activeSubjectId', activeSubjectId);
      await refreshCoreData();
      await renderAll();
    };
  });
}

async function refreshCoreData() {
  subjects = await db.getSubjects();
  if (!subjects.some((s) => s.id === activeSubjectId)) {
    activeSubjectId = subjects[0]?.id || 'math2';
  }
  const [chs, tasks, logs, guides] = await Promise.all([
    db.getChapters(activeSubjectId),
    db.getAllTasks(activeSubjectId),
    db.getTaskLogsMap(),
    db.getChapterGuides(activeSubjectId),
  ]);
  chaptersMap = new Map(chs.map((c) => [c.id, c]));
  allTasks = tasks;
  logMap = logs;
  chapterGuides = guides;
  clampSelectedDate();
}

function getVisibleSteps(task, log) {
  if (task.kind === 'rest' || task.kind === 'holiday') {
    return [
      {
        field: 'step_video',
        tagClass: 'tag-hw',
        tag: task.kind === 'rest' ? '休整' : '假期',
        mins: task.homework_text ? '1.5h' : '全天',
        text: task.homework_text ? `${task.main_text} · ${task.homework_text}` : task.main_text,
        checked: !!log.step_video || !!log.done,
      },
    ];
  }
  const steps = [];
  steps.push({
    field: 'step_video',
    tagClass: 'tag-vid',
    tag: task.kind === 'exam' ? '模考' : '网课',
    mins: task.kind === 'exam' ? '2~3h' : '70分',
    text: task.main_text,
    checked: !!log.step_video,
  });
  if (task.homework_text || task.catchup_text || task.review_text) {
    steps.push({
      field: 'step_hw',
      tagClass: 'tag-hw',
      tag: '刷题与复习',
      mins: task.catchup_text ? '70~90分' : '60~75分',
      text: task.homework_text || task.catchup_text || task.review_text,
      checked: !!log.step_hw,
    });
  }
  return steps;
}

async function renderDetailSubpage(el, task) {
  const log = logMap.get(task.id) || {};
  const isVideo = detailStepField === 'step_video';
  const stepDone = !!log[detailStepField];

  if (isVideo) {
    const chLabel = shortChapterName(task.chapter_id);
    el.innerHTML = `
      <div class="subpage-bar">
        <button class="back-btn" id="dtBackBtn">‹ 返回</button>
        <div class="subpage-title">${task.kind === 'exam' ? '今日模考安排' : '今日网课安排'}</div>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="card-label">${esc(task.subphase)}${chLabel ? ` · ${esc(chLabel)}` : ''}</span>
          ${stepDone ? '<span class="done-badge">已看完</span>' : ''}
        </div>
        <div style="font-size:15.5px;font-weight:700;line-height:1.65;margin-bottom:10px">${renderMathHtml(task.main_text)}</div>
        ${
          task.tip_text && task.tip_text !== '—'
            ? `<div class="archetype-box" style="margin-bottom:14px">
                 <div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:4px">🎓 老师课前抓重点</div>
                 <div style="font-size:13.5px;line-height:1.6">${renderMathHtml(task.tip_text)}</div>
               </div>`
            : ''
        }
        <button class="btn-primary" style="width:100%" id="dtCompleteBtn">
          ${stepDone ? '已完成（点击返回今日）' : task.kind === 'exam' ? '完成模考并勾选' : '听完本节网课并勾选'}
        </button>
      </div>
    `;

    document.getElementById('dtBackBtn').onclick = () => {
      todaySubpage = '';
      renderAll();
    };
    document.getElementById('dtCompleteBtn').onclick = async () => {
      haptic();
      const cur = logMap.get(task.id) || {};
      if (!cur[detailStepField]) {
        const patch = { [detailStepField]: 1 };
        const sim = { ...cur, ...patch };
        patch.done = getVisibleSteps(task, sim).every((s) => s.checked) ? 1 : 0;
        logMap.set(task.id, await db.upsertTaskLog(task.id, patch));
      }
      todaySubpage = '';
      renderAll();
    };
    return;
  }

  // Unified Practice & Review detail view (catch-up OR rolling review + today's homework, zero clutter)
  const hasCatchup = !!task.catchup_text;
  const revDone = !!log.step_review;
  const catchupDone = !!log.step_catchup;
  const hwDone = !!log.step_hw;

  el.innerHTML = `
    <div class="subpage-bar">
      <button class="back-btn" id="dtBackBtn">‹ 返回</button>
      <div class="subpage-title">今日刷题与复习</div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-label">${esc(task.subphase)}</span>
        ${stepDone ? '<span class="done-badge">已完成</span>' : ''}
      </div>

      ${
        hasCatchup
          ? `
        <div class="todo-item${catchupDone || stepDone ? ' done' : ''}" id="dtSubCatchup">
          <button class="circle-chk${catchupDone || stepDone ? ' done' : ''}" aria-label="勾选习题补刷">${catchupDone || stepDone ? '✓' : ''}</button>
          <div class="todo-body">
            <div class="todo-meta">
              <span class="tag tag-catch">习题补刷</span>
              <span class="time-hint">25~30分 · 写过跳过</span>
            </div>
            <div class="todo-text">${renderMd(task.catchup_text)}</div>
          </div>
        </div>
      `
          : task.review_text
            ? `
        <div class="todo-item${revDone || stepDone ? ' done' : ''}" id="dtSubReview">
          <button class="circle-chk${revDone || stepDone ? ' done' : ''}" aria-label="勾选滚动复习">${revDone || stepDone ? '✓' : ''}</button>
          <div class="todo-body">
            <div class="todo-meta">
              <span class="tag tag-rev">滚动复习</span>
              <span class="time-hint">20分</span>
            </div>
            <div class="todo-text">${renderMathHtml(task.review_text)}</div>
          </div>
        </div>
      `
            : ''
      }

      ${
        task.homework_text
          ? `
        <div class="todo-item${hwDone ? ' done' : ''}" id="dtSubHw">
          <button class="circle-chk${hwDone ? ' done' : ''}" aria-label="勾选今日作业">${hwDone ? '✓' : ''}</button>
          <div class="todo-body">
            <div class="todo-meta">
              <span class="tag tag-hw">今日作业</span>
              <span class="time-hint">45~60分</span>
            </div>
            <div class="todo-text">${renderMathHtml(task.homework_text)}</div>
            ${
              task.tip_text && task.tip_text !== '—'
                ? `<div style="font-size:12.5px;color:var(--muted);margin-top:4px">${renderMathHtml(task.tip_text)}</div>`
                : ''
            }
          </div>
        </div>
      `
          : ''
      }

      <button class="btn-primary" style="width:100%;margin-top:14px" id="dtCompleteBtn">
        ${stepDone ? '已完成（点击返回今日）' : '完成今日刷题与复习'}
      </button>
    </div>
  `;

  document.getElementById('dtBackBtn').onclick = () => {
    todaySubpage = '';
    renderAll();
  };

  const catchupRow = document.getElementById('dtSubCatchup');
  if (catchupRow) {
    catchupRow.onclick = async () => {
      haptic();
      const cur = logMap.get(task.id) || {};
      const nextVal = cur.step_catchup ? 0 : 1;
      logMap.set(task.id, await db.upsertTaskLog(task.id, { step_catchup: nextVal }));
      await renderDetailSubpage(el, task);
    };
  }

  const revRow = document.getElementById('dtSubReview');
  if (revRow) {
    revRow.onclick = async () => {
      haptic();
      const cur = logMap.get(task.id) || {};
      const nextVal = cur.step_review ? 0 : 1;
      logMap.set(task.id, await db.upsertTaskLog(task.id, { step_review: nextVal }));
      await renderDetailSubpage(el, task);
    };
  }

  const hwRow = document.getElementById('dtSubHw');
  if (hwRow) {
    hwRow.onclick = async () => {
      haptic();
      const cur = logMap.get(task.id) || {};
      const nextVal = cur.step_hw ? 0 : 1;
      const patch = { step_hw: nextVal };
      const sim = { ...cur, ...patch };
      patch.done = getVisibleSteps(task, sim).every((s) => s.checked) ? 1 : 0;
      logMap.set(task.id, await db.upsertTaskLog(task.id, patch));
      await renderDetailSubpage(el, task);
    };
  }

  document.getElementById('dtCompleteBtn').onclick = async () => {
    haptic();
    const cur = logMap.get(task.id) || {};
    if (!cur[detailStepField]) {
      const patch = { [detailStepField]: 1 };
      const sim = { ...cur, ...patch };
      patch.done = getVisibleSteps(task, sim).every((s) => s.checked) ? 1 : 0;
      logMap.set(task.id, await db.upsertTaskLog(task.id, patch));
    }
    todaySubpage = '';
    renderAll();
  };
}

async function renderReflectionSubpage(el, task) {
  const [existing, todayMistakes] = await Promise.all([
    db.getReflection(task.subject_id, task.date),
    db.getMistakeNotes(task.subject_id, task.date),
  ]);
  const log = logMap.get(task.id) || {};

  const feynman = {};
  let blockers = [];
  let takeaway = '';
  if (existing) {
    try { blockers = JSON.parse(existing.blockers_json || '[]'); } catch (e) {}
    takeaway = existing.takeaway || '';
  }

  const dates = getAllDatesSorted();
  const nextIdx = dates.indexOf(task.date) + 1;
  const nextTask = nextIdx < dates.length ? allTasks.find((t) => t.date === dates[nextIdx]) : null;

  el.innerHTML = `
    <div class="subpage-bar">
      <button class="back-btn" id="rfBackBtn">‹ 返回</button>
      <div class="subpage-title">🌙 晚间思考与错题本</div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-label">① 记错题与思考（自动存入错题反思本）</span>
        <span class="time-hint">${todayMistakes.length} 条</span>
      </div>
      <div class="chip-wrap" style="margin-bottom:10px">
        ${BLOCKER_CHIPS.map(
          (c) => `<button class="choice-chip${rfReason === c ? ' active' : ''}" data-mn-reason="${esc(c)}">${esc(c)}</button>`
        ).join('')}
      </div>
      <input class="text-input" style="margin-bottom:8px" id="mnRefInput" placeholder="题号 / 位置（可选，如：第1章选择5 或 例4）">
      <textarea class="text-input" style="min-height:74px;resize:vertical" id="mnNoteInput" placeholder="写下自己的思考、错在哪、下次怎么避坑"></textarea>
      <button class="btn-soft" style="width:100%;margin-top:8px;font-weight:700;color:var(--primary)" id="mnAddBtn">+ 记入错题反思本</button>

      ${
        todayMistakes.length
          ? todayMistakes
              .map(
                (m) => `
            <div class="mistake-item">
              <div class="mistake-top">
                <div>
                  ${m.reason ? `<span class="tag tag-catch">${esc(m.reason)}</span>` : ''}
                  ${m.problem_ref ? `<span style="font-weight:700;font-size:13px;margin-left:5px">${esc(m.problem_ref)}</span>` : ''}
                </div>
                <button class="mistake-del" data-mn-del="${esc(m.id)}">删除</button>
              </div>
              <div style="font-size:13.5px;line-height:1.55">${esc(m.note)}</div>
            </div>
          `
              )
              .join('')
          : ''
      }
    </div>

    ${
      nextTask
        ? `
      <div class="card">
        <div class="card-head"><span class="card-label">② 明日预告（${formatCnDate(nextTask.date)} ${nextTask.weekday}）</span></div>
        <div style="font-size:14px">${cleanTodayTaskText('step_video', nextTask.main_text)}</div>
      </div>
    `
        : ''
    }

    <div class="card">
      <div class="feeling-row" style="margin-top:0;padding-top:0;border-top:none">
        <span class="feeling-label">今日整体手感</span>
        <div class="feeling-pills">
          <button class="feel-btn${log.difficulty === 'easy' ? ' sel-easy' : ''}" data-rf-feel="easy">轻松</button>
          <button class="feel-btn${log.difficulty === 'ok' ? ' sel-ok' : ''}" data-rf-feel="ok">刚好</button>
          <button class="feel-btn${log.difficulty === 'hard' ? ' sel-hard' : ''}" data-rf-feel="hard">有点难</button>
        </div>
      </div>
      <input class="text-input" style="margin-top:10px" id="rfTakeaway" value="${esc(takeaway)}" placeholder="写一句今天的思考或卡点总结（可选）">
      <button class="btn-primary" style="width:100%;margin-top:12px" id="rfSaveBtn">保存今晚思考</button>
    </div>
  `;

  document.getElementById('rfBackBtn').onclick = () => {
    todaySubpage = '';
    renderAll();
  };

  el.querySelectorAll('[data-mn-reason]').forEach((b) => {
    b.onclick = () => {
      haptic();
      rfReason = b.dataset.mnReason;
      if (!blockers.includes(rfReason)) blockers.push(rfReason);
      el.querySelectorAll('[data-mn-reason]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mnReason === rfReason);
      });
    };
  });

  document.getElementById('mnAddBtn').onclick = async () => {
    haptic();
    const refVal = document.getElementById('mnRefInput').value.trim();
    const noteVal = document.getElementById('mnNoteInput').value.trim();
    if (!noteVal) {
      showToast('先写一句错因或避坑反思再保存');
      return;
    }
    await db.addMistakeNote({
      subjectId: task.subject_id,
      chapterId: task.chapter_id,
      date: task.date,
      problemRef: refVal,
      reason: rfReason,
      note: noteVal,
    });
    if (rfReason && !blockers.includes(rfReason)) blockers.push(rfReason);
    await db.saveReflection({
      subjectId: task.subject_id,
      date: task.date,
      feynman,
      blockers,
      takeaway: document.getElementById('rfTakeaway').value.trim(),
    });
    showToast('已记入错题反思本');
    await renderReflectionSubpage(el, task);
  };

  el.querySelectorAll('[data-mn-del]').forEach((b) => {
    b.onclick = async () => {
      haptic();
      await db.deleteMistakeNote(b.dataset.mnDel);
      await renderReflectionSubpage(el, task);
    };
  });

  el.querySelectorAll('[data-rf-feel]').forEach((b) => {
    b.onclick = async () => {
      haptic();
      const val = b.dataset.rfFeel;
      const next = log.difficulty === val ? '' : val;
      const updated = await db.setTaskDifficulty(task, next);
      logMap.set(task.id, updated);
      log.difficulty = next;
      if (next === 'hard') showToast('已自动安排 3 天后和 7 天后巩固');
      el.querySelectorAll('[data-rf-feel]').forEach((btn) => {
        const fv = btn.dataset.rfFeel;
        btn.className = 'feel-btn' + (next === fv ? ` sel-${fv}` : '');
      });
    };
  });

  document.getElementById('rfSaveBtn').onclick = async () => {
    haptic();
    const note = document.getElementById('rfTakeaway').value.trim();
    await db.saveReflection({
      subjectId: task.subject_id,
      date: task.date,
      feynman,
      blockers,
      takeaway: note,
    });
    showToast('今晚复盘已保存到本地数据库');
    todaySubpage = '';
    renderAll();
  };
}

async function renderTodayView() {
  const el = document.getElementById('view-today');
  const dates = getAllDatesSorted();
  const curIdx = dates.indexOf(selectedDate);
  const task = allTasks.find((t) => t.date === selectedDate);
  if (!task) {
    el.innerHTML = '<div class="card">暂无日程数据</div>';
    return;
  }

  if (todaySubpage === 'detail') return renderDetailSubpage(el, task);
  if (todaySubpage === 'reflection') return renderReflectionSubpage(el, task);

  const log = logMap.get(task.id) || {};
  const steps = getVisibleSteps(task, log);
  const [dueReviews, todayRef, todayNotes] = await Promise.all([
    db.getDueReviews(selectedDate, activeSubjectId),
    db.getReflection(task.subject_id, task.date),
    db.getMistakeNotes(task.subject_id, task.date),
  ]);
  const totalItems = steps.length + dueReviews.length;
  const doneItems =
    steps.filter((s) => s.checked).length + dueReviews.filter((r) => r.status === 'mastered').length;
  const pct = totalItems ? Math.round((doneItems * 100) / totalItems) : 0;
  const streak = computeStreak();
  const diff = daysToExam();
  const cdText = diff > 0 ? `距考 ${diff} 天` : diff === 0 ? '今日上考场' : '已完考';
  const isActualToday = selectedDate === localTodayStr();

  const chName = shortChapterName(task.chapter_id);
  const subParts = [task.subphase, chName, streak > 0 ? `连续 ${streak} 天` : ''].filter(Boolean);

  const reflectRightHtml = todayNotes.length
    ? `<span class="done-badge">已记 ${todayNotes.length} 道错题</span>`
    : todayRef
      ? '<span class="done-badge">已完成</span>'
      : '<span style="font-size:12.5px;color:var(--muted);font-weight:600">写思考 · 记错题 ›</span>';
  const canPostpone = (task.kind === 'study' || task.kind === 'exam') && !log.done;

  el.innerHTML = `
    <div class="today-header">
      <div class="today-top-row">
        <div class="date-nav">
          <button class="date-arrow" id="prevDayBtn" ${curIdx <= 0 ? 'disabled' : ''} aria-label="前一天">‹</button>
          <button class="date-title-btn" id="goTodayBtn">${formatCnDate(selectedDate)} ${task.weekday}</button>
          <button class="date-arrow" id="nextDayBtn" ${curIdx >= dates.length - 1 ? 'disabled' : ''} aria-label="后一天">›</button>
        </div>
        ${
          isActualToday
            ? `<span class="countdown-chip">${cdText}</span>`
            : `<button class="countdown-chip" style="border:none;cursor:pointer" id="backTodayChip">回今天</button>`
        }
      </div>
      <div class="today-sub">${esc(subParts.join(' · '))}</div>
      <div class="today-hairline"><div class="today-hairline-fill" style="width:${pct}%"></div></div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-label">今日任务</span>
        <div style="display:flex;align-items:center;gap:8px">
          ${canPostpone ? `<button class="postpone-trigger${showPostponeMenu ? ' active' : ''}" id="togglePostponeBtn">推迟</button>` : ''}
          ${
            task.kind === 'exam'
              ? '<span class="exam-badge">月考日</span>'
              : `<span style="font-size:12px;font-weight:700;color:var(--primary)">${doneItems}/${totalItems}</span>`
          }
        </div>
      </div>

      ${
        canPostpone && showPostponeMenu
          ? `
        <div class="postpone-bar">
          <div class="postpone-title">今天没做完？选一种方式调整：</div>
          <div class="postpone-actions">
            <button class="btn-soft" id="postponeTomorrowBtn">推到明天加强</button>
            <button class="btn-soft" id="shiftScheduleBtn">整体顺延 1 天</button>
          </div>
        </div>
      `
          : ''
      }

      ${dueReviews
        .map((r) => {
          const rDone = r.status === 'mastered';
          return `
            <div class="todo-item is-extra${rDone ? ' done' : ''}" data-rev-toggle="${esc(r.id)}">
              <button class="circle-chk${rDone ? ' done' : ''}" aria-label="勾选巩固">${rDone ? '✓' : ''}</button>
              <div class="todo-body">
                <div class="todo-meta">
                  <span class="tag tag-catch">加强</span>
                  <span class="time-hint">15分</span>
                </div>
                <div class="todo-text">${esc(r.title)}</div>
              </div>
            </div>
          `;
        })
        .join('')}

      ${steps
        .map(
          (st) => `
          <div class="todo-item${st.checked ? ' done' : ''}">
            <button class="circle-chk${st.checked ? ' done' : ''}" data-chk-field="${st.field}" aria-label="勾选">${st.checked ? '✓' : ''}</button>
            <div class="todo-body" data-open-field="${st.field}">
              <div class="todo-meta">
                <span class="tag ${st.tagClass}">${st.tag}</span>
                <span class="time-hint">${st.mins}</span>
                ${task.kind === 'study' || task.kind === 'exam' ? '<span class="enter-hint">›</span>' : ''}
              </div>
              <div class="todo-text">${cleanTodayTaskText(st.field, st.text, task)}</div>
            </div>
          </div>
        `
        )
        .join('')}

      ${
        task.kind === 'study' || task.kind === 'exam'
          ? `
        <div class="card-footer-row" id="openNightReflect">
          <div style="font-weight:700;font-size:14px">🌙 晚间思考与错题本</div>
          ${reflectRightHtml}
        </div>
      `
          : ''
      }
    </div>
  `;

  document.getElementById('prevDayBtn').onclick = () => {
    if (curIdx > 0) {
      haptic();
      showPostponeMenu = false;
      selectedDate = dates[curIdx - 1];
      calMonth = selectedDate.slice(0, 7);
      renderTodayView();
    }
  };
  document.getElementById('nextDayBtn').onclick = () => {
    if (curIdx < dates.length - 1) {
      haptic();
      showPostponeMenu = false;
      selectedDate = dates[curIdx + 1];
      calMonth = selectedDate.slice(0, 7);
      renderTodayView();
    }
  };
  const jumpToday = () => {
    haptic();
    showPostponeMenu = false;
    selectedDate = localTodayStr();
    clampSelectedDate();
    calMonth = selectedDate.slice(0, 7);
    renderTodayView();
  };
  document.getElementById('goTodayBtn').onclick = jumpToday;
  const backTodayChip = document.getElementById('backTodayChip');
  if (backTodayChip) backTodayChip.onclick = jumpToday;

  const togglePostBtn = document.getElementById('togglePostponeBtn');
  if (togglePostBtn) {
    togglePostBtn.onclick = () => {
      haptic();
      showPostponeMenu = !showPostponeMenu;
      renderTodayView();
    };
  }
  const postponeTomorrowBtn = document.getElementById('postponeTomorrowBtn');
  if (postponeTomorrowBtn) {
    postponeTomorrowBtn.onclick = async () => {
      haptic();
      const unfinished = steps
        .filter((s) => !s.checked)
        .map((s) => ({
          title:
            s.field === 'step_video'
              ? `补看昨日${s.tag}：${cleanTodayTaskText(s.field, s.text, task).replace(/<[^>]+>/g, '')}`
              : `补做昨日${s.tag}：${task.homework_text || task.catchup_text || task.review_text || ''}`,
        }));
      const res = await db.postponeUnfinishedToTomorrow(task, unfinished);
      logMap = await db.getTaskLogsMap();
      showPostponeMenu = false;
      showToast(`已推迟 ${res.count} 项到明天（${formatCnDate(res.tomorrow)}）`);
      await renderTodayView();
    };
  }
  const shiftScheduleBtn = document.getElementById('shiftScheduleBtn');
  if (shiftScheduleBtn) {
    shiftScheduleBtn.onclick = async () => {
      haptic();
      const res = await db.shiftScheduleForwardOneDay(task.subject_id, task.date);
      showPostponeMenu = false;
      if (!res.shiftedCount) {
        showToast(res.reason || '当前无法顺延');
        await renderTodayView();
        return;
      }
      await refreshCoreData();
      showToast(
        res.usedSundayBuffer
          ? `后续计划已顺延 1 天（已用 ${formatCnDate(res.absorbedDate)} 休整缓冲）`
          : `后续计划已顺延 1 天`
      );
      await renderTodayView();
    };
  }

  el.querySelectorAll('[data-chk-field]').forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      haptic();
      const field = btn.dataset.chkField;
      const cur = logMap.get(task.id) || {};
      const nextVal = cur[field] ? 0 : 1;
      const patch = { [field]: nextVal };
      const sim = { ...cur, ...patch };
      patch.done = getVisibleSteps(task, sim).every((s) => s.checked) ? 1 : 0;
      logMap.set(task.id, await db.upsertTaskLog(task.id, patch));
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-open-field]').forEach((body) => {
    body.onclick = async () => {
      if (task.kind === 'rest' || task.kind === 'holiday') {
        const cur = logMap.get(task.id) || {};
        const nextVal = cur.step_video ? 0 : 1;
        logMap.set(task.id, await db.upsertTaskLog(task.id, { step_video: nextVal, done: nextVal }));
        renderTodayView();
        return;
      }
      haptic();
      detailStepField = body.dataset.openField;
      todaySubpage = 'detail';
      renderSubjectBar();
      await renderTodayView();
    };
  });

  el.querySelectorAll('[data-rev-toggle]').forEach((row) => {
    row.onclick = async () => {
      haptic();
      await db.toggleReviewItemDone(row.dataset.revToggle);
      renderTodayView();
    };
  });

  const nightCard = document.getElementById('openNightReflect');
  if (nightCard) {
    nightCard.onclick = async () => {
      haptic();
      todaySubpage = 'reflection';
      renderSubjectBar();
      await renderTodayView();
    };
  }
}

function renderCalendarView() {
  const el = document.getElementById('view-calendar');
  const months = [...new Set(allTasks.map((t) => t.month))].sort();
  if (!months.includes(calMonth)) calMonth = months[0] || '2026-12';
  const mIdx = months.indexOf(calMonth);
  const taskByDate = new Map(allTasks.map((t) => [t.date, t]));

  let bodyHtml = '';
  if (calendarTab === 'month') {
    const [yr, mo] = calMonth.split('-').map(Number);
    const firstDt = new Date(Date.UTC(yr, mo - 1, 1));
    const daysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
    const leadEmpty = (firstDt.getUTCDay() + 6) % 7;
    const todayStr = localTodayStr();

    const cells = [];
    for (let i = 0; i < leadEmpty; i++) cells.push('<div class="cal-cell empty"></div>');
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = `${calMonth}-${String(day).padStart(2, '0')}`;
      const t = taskByDate.get(ds);
      const done = t ? !!logMap.get(t.id)?.done : false;
      let dotCls = 'dot-todo';
      if (t) {
        if (done) dotCls = 'dot-done';
        else if (t.kind === 'exam') dotCls = 'dot-exam';
        else if (t.kind === 'rest' || t.kind === 'holiday') dotCls = 'dot-rest';
      }
      const cls = [
        'cal-cell',
        !t ? 'out-range' : '',
        ds === todayStr ? 'is-today' : '',
        ds === selectedDate ? 'is-selected' : '',
      ]
        .filter(Boolean)
        .join(' ');
      cells.push(`
        <button class="${cls}" ${t ? `data-cal-date="${ds}"` : 'disabled'}>
          <span class="cal-num">${day}</span>
          ${t ? `<span class="cal-dot ${dotCls}"></span>` : ''}
        </button>
      `);
    }

    const selTask = taskByDate.get(selectedDate) || allTasks.find((t) => t.month === calMonth);
    const selDone = selTask ? !!logMap.get(selTask.id)?.done : false;

    bodyHtml = `
      <div class="card">
        <div class="cal-header">
          <button class="cal-nav-btn" id="calPrevM" ${mIdx <= 0 ? 'disabled' : ''}>‹</button>
          <span class="cal-month-title">${yr}年${mo}月</span>
          <button class="cal-nav-btn" id="calNextM" ${mIdx >= months.length - 1 ? 'disabled' : ''}>›</button>
        </div>
        <div class="cal-weekdays">
          <div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div><div>日</div>
        </div>
        <div class="cal-grid">${cells.join('')}</div>
        <div class="cal-legend">
          <span><i class="cal-dot dot-done"></i>已完成</span>
          <span><i class="cal-dot dot-todo"></i>待学</span>
          <span><i class="cal-dot dot-exam"></i>月考/模考</span>
          <span><i class="cal-dot dot-rest"></i>休整</span>
        </div>
      </div>

      ${
        selTask
          ? `
        <div class="card">
          <div class="card-head">
            <span style="font-weight:800">${formatCnDate(selTask.date)} ${selTask.weekday} · ${esc(selTask.subphase)}</span>
            <span class="exam-badge" style="${selDone ? 'background:var(--green-soft);color:var(--green)' : ''}">${selDone ? '已完成' : selTask.kind === 'exam' ? '模考' : '未完成'}</span>
          </div>
          <div style="font-size:14px;margin-bottom:8px">${cleanTodayTaskText('step_video', selTask.main_text)}</div>
          ${selTask.homework_text ? `<div style="font-size:13px;color:var(--muted);margin-bottom:10px">作业：${cleanTodayTaskText('step_hw', selTask.homework_text)}</div>` : ''}
          <button class="btn-primary" style="width:100%" id="jumpTodayBtn">去「今日」打开这一天</button>
        </div>
      `
          : ''
      }
    `;
  } else {
    const phases = [...new Set(allTasks.map((t) => t.phase))].sort((a, b) => a - b);
    bodyHtml = phases
      .map((p) => {
        const list = allTasks.filter((t) => t.phase === p);
        const done = list.filter((t) => logMap.get(t.id)?.done).length;
        const pct = Math.round((done * 100) / list.length);
        const name = list[0]?.phase_name || `阶段${p}`;
        return `
          <div class="stage-card" data-jump-month="${list[0].month}">
            <div class="progress-top">
              <span style="font-size:16px;font-weight:800">${esc(name)}</span>
              <span style="color:var(--primary)">${done}/${list.length} (${pct}%)</span>
            </div>
            <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">${list[0].date} ～ ${list[list.length - 1].date}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join('');
  }

  el.innerHTML = `
    <div class="page-head"><div class="head-title">日程</div></div>
    <div class="seg-control">
      <button class="seg-btn${calendarTab === 'month' ? ' active' : ''}" data-ctab="month">月历</button>
      <button class="seg-btn${calendarTab === 'stage' ? ' active' : ''}" data-ctab="stage">阶段总览</button>
    </div>
    ${bodyHtml}
  `;

  el.querySelectorAll('[data-ctab]').forEach((b) => {
    b.onclick = () => {
      haptic();
      calendarTab = b.dataset.ctab;
      renderCalendarView();
    };
  });

  const prevM = document.getElementById('calPrevM');
  if (prevM) {
    prevM.onclick = () => {
      if (mIdx > 0) {
        haptic();
        calMonth = months[mIdx - 1];
        renderCalendarView();
      }
    };
  }
  const nextM = document.getElementById('calNextM');
  if (nextM) {
    nextM.onclick = () => {
      if (mIdx < months.length - 1) {
        haptic();
        calMonth = months[mIdx + 1];
        renderCalendarView();
      }
    };
  }

  el.querySelectorAll('[data-cal-date]').forEach((b) => {
    b.onclick = () => {
      haptic();
      selectedDate = b.dataset.calDate;
      renderCalendarView();
    };
  });

  const jumpBtn = document.getElementById('jumpTodayBtn');
  if (jumpBtn) {
    jumpBtn.onclick = () => {
      haptic();
      switchTab('today');
    };
  }

  el.querySelectorAll('[data-jump-month]').forEach((c) => {
    c.onclick = () => {
      haptic();
      calMonth = c.dataset.jumpMonth;
      calendarTab = 'month';
      renderCalendarView();
    };
  });
}

async function renderMeView() {
  const el = document.getElementById('view-me');

  if (!meSubpage) {
    const totalDone = allTasks.filter((t) => logMap.get(t.id)?.done).length;
    const pct = allTasks.length ? Math.round((totalDone * 100) / allTasks.length) : 0;
    const streak = computeStreak();
    const themeLabel = themeMode === 'auto' ? '跟随系统' : themeMode === 'dark' ? '深色' : '浅色';
    const allMistakes = await db.getMistakeNotes(activeSubjectId);

    el.innerHTML = `
      <div class="page-head"><div class="head-title">我的</div></div>
      <div class="card">
        <div class="stats-grid">
          <div><div class="stat-num">${streak}</div><div class="stat-lbl">连续打卡(天)</div></div>
          <div><div class="stat-num">${totalDone}</div><div class="stat-lbl">已完成(天)</div></div>
          <div><div class="stat-num">${pct}%</div><div class="stat-lbl">总进度</div></div>
        </div>
      </div>

      <div class="menu-group">
        <button class="menu-row" data-sub="mistakes"><span class="menu-title">📓 错题反思本</span><span class="menu-right">${allMistakes.length} 条 ›</span></button>
        <button class="menu-row" data-sub="weekly"><span class="menu-title">📝 每周复盘汇总</span><span class="menu-right">近7天记录 ›</span></button>
        <button class="menu-row" data-sub="exams"><span class="menu-title">月考成绩记录</span><span class="menu-right">10次月考 ›</span></button>
        <button class="menu-row" data-sub="prints"><span class="menu-title">打印与资料清单</span><span class="menu-right">分批自查 ›</span></button>
        <button class="menu-row" data-sub="tips"><span class="menu-title">数二避坑指南</span><span class="menu-right">不看/必看 ›</span></button>
      </div>

      <div class="menu-group">
        <button class="menu-row" data-sub="ota"><span class="menu-title">⚡ 界面与计划热更新</span><span class="menu-right">v3.7 ›</span></button>
        <button class="menu-row" data-sub="subjects"><span class="menu-title">学科扩展（408 等）</span><span class="menu-right">${subjects.length} 科 ›</span></button>
        <button class="menu-row" data-sub="theme"><span class="menu-title">外观模式</span><span class="menu-right">${themeLabel} ›</span></button>
        <button class="menu-row" data-sub="backup"><span class="menu-title">数据备份与恢复</span><span class="menu-right">${db.storageMode} ›</span></button>
      </div>
    `;

    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.onclick = () => {
        haptic();
        meSubpage = b.dataset.sub;
        renderSubjectBar();
        renderMeView();
      };
    });
    return;
  }

  let title = '';
  let body = '';

  if (meSubpage === 'mistakes') {
    title = '错题反思本';
    const notes = await db.getMistakeNotes(activeSubjectId);
    body = notes.length
      ? notes
          .map(
            (m) => `
          <div class="card">
            <div class="card-head">
              <div>
                <span style="font-weight:800;font-size:13.5px">${esc(m.date)}</span>
                ${m.chapter_id ? `<span class="time-hint" style="margin-left:6px">${esc(shortChapterName(m.chapter_id))}</span>` : ''}
              </div>
              <button class="mistake-del" data-nb-del="${esc(m.id)}">删除</button>
            </div>
            <div style="margin-bottom:6px">
              ${m.reason ? `<span class="tag tag-catch">${esc(m.reason)}</span>` : ''}
              ${m.problem_ref ? `<span style="font-weight:700;font-size:13.5px;margin-left:5px">${esc(m.problem_ref)}</span>` : ''}
            </div>
            <div style="font-size:14px;line-height:1.6">${esc(m.note)}</div>
          </div>
        `
          )
          .join('')
      : `<div class="card" style="text-align:center;color:var(--muted);padding:26px 16px;font-size:13.5px">还没有错题反思记录。<br>晚上在「今日 → 🌙 晚间思考与错题本」里随手记一道，考前直接翻这里最提分。</div>`;
  } else if (meSubpage === 'weekly') {
    title = '每周复盘汇总';
    const refs = await db.getRecentReflections(activeSubjectId, 7);
    const freq = new Map();
    for (const r of refs) {
      try {
        const arr = JSON.parse(r.blockers_json || '[]');
        for (const c of arr) freq.set(c, (freq.get(c) || 0) + 1);
      } catch (e) {}
    }
    const sortedFreq = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]);
    body = `
      <div class="card">
        <div class="card-head"><span class="card-label">近 7 天最高频卡点</span></div>
        ${
          sortedFreq.length
            ? `<div class="chip-wrap">${sortedFreq.map(([k, n]) => `<span class="choice-chip active">${esc(k)} (${n}次)</span>`).join('')}</div>`
            : '<div style="font-size:13px;color:var(--muted)">暂无复盘记录，在「今日」底部点「🌙 晚间思考与错题本」即可自动沉淀。</div>'
        }
      </div>
      ${refs
        .map((r) => {
          let blks = [];
          try { blks = JSON.parse(r.blockers_json || '[]'); } catch (e) {}
          return `
            <div class="card">
              <div class="card-head"><span style="font-weight:800">${esc(r.date)}</span><span class="tag tag-rev">${blks.length ? esc(blks.join(' · ')) : '无明显卡点'}</span></div>
              ${r.takeaway ? `<div style="font-size:13.5px">${esc(r.takeaway)}</div>` : '<div style="font-size:12.5px;color:var(--muted)">已完成晚间复盘</div>'}
            </div>
          `;
        })
        .join('')}
    `;
  } else if (meSubpage === 'ota') {
    title = '界面与计划热更新';
    const st = await getOtaStatus();
    const savedUrl = (await db.getMeta('otaUrl', DEFAULT_OTA_URL)) || DEFAULT_OTA_URL;
    body = `
      <div class="card">
        <div class="card-head">
          <span class="card-label">版本状态</span>
          <span class="done-badge">界面包 v3.7 · 底座 v${esc(st.appVersion || '3.4')} · ${st.mode === 'ota' ? '热更新生效中' : st.mode === 'web' ? '网页预览' : '内置版'}</span>
        </div>
        <div style="font-size:13px;color:var(--muted)">以后改界面、加复盘或调整计划，无需再重编和重装 APK，3 秒更新生效（SQLite 数据不丢失）。</div>
      </div>

      <div class="card">
        <div style="font-weight:800;margin-bottom:6px">方式 1：在线 / 局域网 Wi-Fi 一键更新</div>
        <input class="text-input" id="otaUrlInput" value="${esc(savedUrl)}" placeholder="输入 update.zip 下载地址">
        <div class="btn-row">
          <button class="btn-primary" id="otaApplyUrlBtn">检查并热更新</button>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:800;margin-bottom:6px">方式 2：导入本地 update.zip（免代理零流量）</div>
        <div style="font-size:12.5px;color:var(--muted)">把电脑打好的 update.zip 发到手机微信/文件管理，直接选择即可 3 秒更新。</div>
        <div class="btn-row">
          <button class="btn-soft" id="otaPickZipBtn">选择本地 update.zip</button>
          <input type="file" id="otaZipInput" accept=".zip,application/zip" style="display:none">
          <button class="btn-danger" id="otaRollbackBtn">恢复内置兜底版本</button>
        </div>
      </div>
    `;
  } else if (meSubpage === 'exams') {
    title = '月考成绩记录';
    const exams = await db.getExams(activeSubjectId);
    body = `
      <div class="card">
        ${exams
          .map(
            (ex) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">
            <div style="min-width:0">
              <div style="font-weight:700;font-size:14px">${esc(ex.name)}</div>
              <div style="font-size:12px;color:var(--muted)">计划日期：${esc(ex.scheduled_date || '')}</div>
            </div>
            <input class="score-input" type="number" step="0.5" placeholder="分数" value="${ex.score ?? ''}" data-ex-score="${esc(ex.id)}">
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (meSubpage === 'prints') {
    title = '打印与资料清单';
    const items = await db.getChecklists(activeSubjectId);
    let lastBatch = '';
    body = `
      <div class="card">
        ${items
          .map((p) => {
            const hdr =
              p.batch !== lastBatch
                ? `<div style="font-size:12px;font-weight:700;color:var(--primary);margin:10px 0 4px">${esc(p.batch)}</div>`
                : '';
            lastBatch = p.batch;
            return `
              ${hdr}
              <div class="todo-item${p.done ? ' done' : ''}" data-print-id="${esc(p.id)}">
                <button class="circle-chk${p.done ? ' done' : ''}">${p.done ? '✓' : ''}</button>
                <div class="todo-body">
                  <div class="todo-text" style="font-weight:600">${esc(p.name)}</div>
                  <div style="font-size:12px;color:var(--muted)">${esc(p.note)}</div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else if (meSubpage === 'tips') {
    title = '数二避坑指南';
    body = `
      <div class="card">
        <div style="font-weight:800;margin-bottom:8px">🚫 数二完全不看（省下40%时间）</div>
        <div style="font-size:13.5px;color:var(--muted)">
          • 高数基础：跳过 <code>59</code>(伯努利)、<code>64</code>(欧拉)、<code>73-74</code> &amp; <code>78-82</code>(级数)、<code>83-101</code>(数一专项)；基础习题跳过 <code>34-46</code>。<br>
          • 高数强化剪辑版：跳过 <code>56-71</code>；强化习题跳过 <code>26-30</code> 及整个 <code>10 强化习题(数一专项)</code>。<br>
          • 线代：跳过基础 <code>32</code>(向量空间)、强化剪辑版 <code>23, 24, 36</code>；概率论全跳。
        </div>
      </div>
      <div class="card">
        <div style="font-weight:800;margin-bottom:8px">⭐ 数二必看防漏专项</div>
        <div style="font-size:13.5px;color:var(--muted)">
          • 基础必看：<code>60</code>(可降阶)、<code>75</code>(曲率)、<code>76</code>(弧长旋转面)、<code>77</code>(物理应用)。<br>
          • 强化必看：<code>14</code>(曲率)、<code>33</code>(几何应用)、<code>34</code>(物理应用)、<code>35</code>(微分方程物理应用)。<br>
          • 资料原则：所有<code>板书</code>、<code>答案解析</code>、<code>做题本</code>全部看电子版，基础阶段不硬磕《1000题》。
        </div>
      </div>
    `;
  } else if (meSubpage === 'subjects') {
    title = '学科扩展（408 等）';
    const has408 = subjects.some((s) => s.id === 'cs408');
    body = `
      <div class="card">
        <div style="font-size:13.5px;color:var(--muted);margin-bottom:10px">无需重装 APK！以后生成好 408 完整计划 JSON 包，点导入即可与数学二同屏使用。</div>
        ${subjects
          .map(
            (s) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
            <div><b>${esc(s.name)}</b><div style="font-size:12px;color:var(--muted)">目标考期：${esc(s.exam_date)}</div></div>
            ${s.id === 'math2' ? '<span class="countdown-chip">核心学科</span>' : `<button class="btn-danger" data-del-sub="${esc(s.id)}">移除</button>`}
          </div>
        `
          )
          .join('')}
        <div class="btn-row">
          <button class="btn-primary" id="toggle408Btn">${has408 ? '移除 408 示例包' : '体验载入 408 示例包'}</button>
          <button class="btn-soft" id="importPackBtn">导入学科包 (.json)</button>
          <input type="file" id="packFileInput" accept=".json,application/json" style="display:none">
        </div>
      </div>
    `;
  } else if (meSubpage === 'theme') {
    title = '外观模式';
    body = `
      <div class="menu-group">
        ${[
          ['auto', '跟随系统（推荐）'],
          ['light', '浅色模式'],
          ['dark', '深色模式'],
        ]
          .map(
            ([m, lbl]) => `
          <button class="menu-row" data-theme-pick="${m}">
            <span class="menu-title">${lbl}</span>
            <span class="menu-right" style="color:var(--primary)">${themeMode === m ? '✓ 当前' : ''}</span>
          </button>
        `
          )
          .join('')}
      </div>
    `;
  } else if (meSubpage === 'backup') {
    title = '数据备份与恢复';
    body = `
      <div class="card">
        <div style="font-size:13px;color:var(--muted)">当前本地数据库引擎：<b>${db.storageMode}</b>（数据持久化保存在手机本地）</div>
        <div class="btn-row">
          <button class="btn-primary" id="exportJsonBtn">导出备份文件</button>
          <button class="btn-soft" id="importJsonBtn">导入备份恢复</button>
          <input type="file" id="backupFileInput" accept=".json,application/json" style="display:none">
        </div>
        <textarea class="backup-box" id="backupText" placeholder="或点击生成备份码复制保存 / 粘贴恢复"></textarea>
        <div class="btn-row">
          <button class="btn-soft" id="copyBackupBtn">生成复制备份码</button>
          <button class="btn-soft" id="restoreBackupBtn">从备份码恢复</button>
        </div>
      </div>
      <div class="card">
        <button class="btn-danger" style="width:100%" id="resetAllBtn">重置全部本地数据库</button>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="subpage-bar">
      <button class="back-btn" id="meBackBtn">‹ 返回</button>
      <div class="subpage-title">${title}</div>
    </div>
    ${body}
  `;

  document.getElementById('meBackBtn').onclick = () => {
    haptic();
    meSubpage = '';
    renderSubjectBar();
    renderMeView();
  };

  el.querySelectorAll('[data-nb-del]').forEach((b) => {
    b.onclick = async () => {
      haptic();
      await db.deleteMistakeNote(b.dataset.nbDel);
      renderMeView();
    };
  });

  // OTA bindings
  const otaUrlBtn = document.getElementById('otaApplyUrlBtn');
  if (otaUrlBtn) {
    otaUrlBtn.onclick = async () => {
      const url = document.getElementById('otaUrlInput').value.trim();
      if (!url) return showToast('请输入更新包 URL');
      await db.setMeta('otaUrl', url);
      otaUrlBtn.disabled = true;
      otaUrlBtn.textContent = '正在下载并校验…';
      try {
        await applyOtaUrl(url);
        showToast('热更新成功！正在刷新界面…');
      } catch (err) {
        showToast(err.message || '更新失败');
        otaUrlBtn.disabled = false;
        otaUrlBtn.textContent = '检查并热更新';
      }
    };
    document.getElementById('otaPickZipBtn').onclick = () => document.getElementById('otaZipInput').click();
    document.getElementById('otaZipInput').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        showToast('正在安装本地更新包…');
        await applyOtaZipFile(f);
      } catch (err) {
        showToast(err.message || '安装失败');
      }
      e.target.value = '';
    };
    document.getElementById('otaRollbackBtn').onclick = async () => {
      try {
        await resetOtaBuiltin();
        showToast('已恢复内置兜底版本');
      } catch (err) {
        showToast(err.message || '操作失败');
      }
    };
  }

  el.querySelectorAll('[data-ex-score]').forEach((inp) => {
    inp.onchange = async () => {
      const val = inp.value === '' ? null : Number(inp.value);
      await db.updateExam(inp.dataset.exScore, { score: val });
      showToast('成绩已保存');
    };
  });

  el.querySelectorAll('[data-print-id]').forEach((row) => {
    row.onclick = async () => {
      haptic();
      await db.toggleChecklist(row.dataset.printId);
      renderMeView();
    };
  });

  el.querySelectorAll('[data-theme-pick]').forEach((b) => {
    b.onclick = async () => {
      haptic();
      themeMode = b.dataset.themePick;
      await db.setMeta('themeMode', themeMode);
      applyTheme();
      renderMeView();
    };
  });

  const t408 = document.getElementById('toggle408Btn');
  if (t408) {
    t408.onclick = async () => {
      haptic();
      if (subjects.some((s) => s.id === 'cs408')) {
        await db.removeSubject('cs408');
        showToast('已移除 408 示例包');
      } else {
        await db.importSubjectPack(sample408Pack);
        showToast('已载入 408 示例包，顶部可切换学科');
      }
      await refreshCoreData();
      renderSubjectBar();
      renderMeView();
    };
  }

  el.querySelectorAll('[data-del-sub]').forEach((b) => {
    b.onclick = async () => {
      await db.removeSubject(b.dataset.delSub);
      await refreshCoreData();
      renderSubjectBar();
      renderMeView();
    };
  });

  const impPack = document.getElementById('importPackBtn');
  if (impPack) {
    impPack.onclick = () => document.getElementById('packFileInput').click();
    document.getElementById('packFileInput').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        try {
          const p = JSON.parse(String(r.result));
          await db.importSubjectPack(p);
          await refreshCoreData();
          renderSubjectBar();
          renderMeView();
          showToast(`成功导入：${p.subject.name}`);
        } catch (err) {
          showToast('导入失败：' + err.message);
        }
      };
      r.readAsText(f, 'utf-8');
    };
  }

  const expBtn = document.getElementById('exportJsonBtn');
  if (expBtn) {
    expBtn.onclick = async () => {
      const json = JSON.stringify(await db.exportFullBackup(), null, 2);
      document.getElementById('backupText').value = json;
      try {
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `考研自查备份_${localTodayStr()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('已导出备份文件');
      } catch (e) {
        showToast('已生成在下方文本框');
      }
    };
    document.getElementById('importJsonBtn').onclick = () => document.getElementById('backupFileInput').click();
    document.getElementById('backupFileInput').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        try {
          await db.importFullBackup(JSON.parse(String(r.result)));
          await refreshCoreData();
          renderAll();
          showToast('备份恢复成功');
        } catch (err) {
          showToast('恢复失败：' + err.message);
        }
      };
      r.readAsText(f, 'utf-8');
    };
    document.getElementById('copyBackupBtn').onclick = async () => {
      const json = JSON.stringify(await db.exportFullBackup());
      const box = document.getElementById('backupText');
      box.value = json;
      try {
        await navigator.clipboard.writeText(json);
        showToast('已复制备份码');
      } catch (e) {
        box.select();
        showToast('已生成备份码，请长按复制');
      }
    };
    document.getElementById('restoreBackupBtn').onclick = async () => {
      const raw = document.getElementById('backupText').value.trim();
      if (!raw) return showToast('请先粘贴备份码');
      try {
        await db.importFullBackup(JSON.parse(raw));
        await refreshCoreData();
        renderAll();
        showToast('已从备份码恢复');
      } catch (err) {
        showToast('恢复失败：' + err.message);
      }
    };
    let armed = false;
    document.getElementById('resetAllBtn').onclick = async () => {
      const btn = document.getElementById('resetAllBtn');
      if (!armed) {
        armed = true;
        btn.textContent = '再次点击确认重置全部数据';
        setTimeout(() => {
          armed = false;
          btn.textContent = '重置全部本地数据库';
        }, 3500);
        return;
      }
      await db.resetAll(math2Pack, harmonyosQuizPack);
      activeSubjectId = 'math2';
      await refreshCoreData();
      meSubpage = '';
      renderAll();
      showToast('数据库已重置');
    };
  }
}

async function switchTab(viewName) {
  if (activeView === 'quiz' && viewName !== 'quiz') {
    quizCtrl.resetView();
  }
  activeView = viewName;
  todaySubpage = '';
  if (viewName !== 'me') meSubpage = '';
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
  await renderAll();
  if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

async function renderAll() {
  applyTheme();
  renderSubjectBar();
  try {
    if (activeView === 'today') await renderTodayView();
    else if (activeView === 'calendar') renderCalendarView();
    else if (activeView === 'quiz') await quizCtrl.render(document.getElementById('view-quiz'));
    else if (activeView === 'me') await renderMeView();
  } catch (err) {
    console.error('Render error:', err);
    const target = document.getElementById(`view-${activeView}`) || document.getElementById('view-today');
    if (target) {
      target.innerHTML = `
        <div class="error-fallback-card">
          <div style="font-weight:800;font-size:15px;margin-bottom:6px">页面渲染异常（已启动安全保护）</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">${esc(err?.message || String(err))}</div>
          <div class="btn-row">
            <button class="btn-primary" id="errBackToday">返回今日</button>
            <button class="btn-soft" id="errOpenOta">⚡ 打开热更新</button>
            <button class="btn-danger" id="errRollbackOta">恢复内置版</button>
          </div>
        </div>
      `;
      const b1 = document.getElementById('errBackToday');
      if (b1) b1.onclick = () => switchTab('today');
      const b2 = document.getElementById('errOpenOta');
      if (b2) b2.onclick = async () => {
        activeView = 'me';
        meSubpage = 'ota';
        await switchTab('me');
      };
      const b3 = document.getElementById('errRollbackOta');
      if (b3) b3.onclick = async () => {
        try { await resetOtaBuiltin(); } catch (e) {}
      };
    }
  }
}

async function bootstrap() {
  await db.init(math2Pack, harmonyosQuizPack);
  themeMode = await db.getMeta('themeMode', 'auto');
  activeSubjectId = await db.getMeta('activeSubjectId', 'math2');
  await refreshCoreData();
  await renderAll();

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.onclick = () => {
      haptic();
      switchTab(btn.dataset.view);
    };
  });
}

// Expose test hooks for automated full-screen DOM smoke verification
function handleHardwareBack() {
  if (activeView === 'today' && todaySubpage) {
    todaySubpage = '';
    renderAll();
    return true;
  }
  if (activeView === 'me' && meSubpage) {
    meSubpage = '';
    renderAll();
    return true;
  }
  if (activeView === 'quiz' && quizCtrl.handleBack()) {
    return true;
  }
  if (activeView !== 'today') {
    switchTab('today');
    return true;
  }
  const now = Date.now();
  if (now - lastBackTs < 2000) {
    return false;
  }
  lastBackTs = now;
  showToast('再滑一次退出应用');
  return true;
}

if (typeof window !== 'undefined') {
  window.__kaoyanHandleBack = handleHardwareBack;
  window.__kaoyanTest = {
    getReady: () => readyPromise,
    db,
    switchTab,
    handleBack: handleHardwareBack,
    showPostpone: async () => {
      showPostponeMenu = true;
      todaySubpage = '';
      activeView = 'today';
      await renderTodayView();
    },
    openDetail: async (field) => {
      detailStepField = field;
      todaySubpage = 'detail';
      await renderTodayView();
    },
    openReflection: async () => {
      todaySubpage = 'reflection';
      await renderTodayView();
    },
    openCalendarTab: (tab) => {
      activeView = 'calendar';
      calendarTab = tab;
      renderCalendarView();
    },
    openMeSub: async (sub) => {
      activeView = 'me';
      meSubpage = sub;
      await renderMeView();
    },
    setDate: async (ds) => {
      selectedDate = ds;
      todaySubpage = '';
      activeView = 'today';
      await renderTodayView();
    },
  };
}

const readyPromise = bootstrap();
