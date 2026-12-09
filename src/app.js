import './styles/main.css';
import math2Pack from './data/math2_pack.json';
import sample408Pack from './data/sample_408_pack.json';
import { StudyDB } from './db/storage.js';
import { localTodayStr } from './db/schema.js';

const db = new StudyDB();

let subjects = [];
let allTasks = [];
let logMap = new Map();
let activeSubjectId = 'math2';
let selectedDate = localTodayStr();
let activeView = 'today';
let calendarTab = 'month';
let calMonth = '';
let meSubpage = '';
let themeMode = 'auto';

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

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    el.style.display = 'none';
  }, 2200);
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

function renderSubjectBar() {
  const bar = document.getElementById('subjectBar');
  if (subjects.length <= 1) {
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
  allTasks = await db.getAllTasks(activeSubjectId);
  logMap = await db.getTaskLogsMap();
  clampSelectedDate();
}

function getVisibleSteps(task, log) {
  if (task.kind === 'rest' || task.kind === 'holiday') {
    return [
      {
        field: 'step_video',
        tagClass: 'tag-hw',
        tag: task.kind === 'rest' ? '休整' : '假期',
        mins: task.homework_text ? '1.5小时' : '全天',
        text: task.homework_text ? `${task.main_text} · ${task.homework_text}` : task.main_text,
        checked: !!log.step_video || !!log.done,
      },
    ];
  }
  const steps = [];
  if (task.review_text) {
    steps.push({
      field: 'step_review',
      tagClass: 'tag-rev',
      tag: '复习',
      mins: '20分',
      text: task.review_text,
      checked: !!log.step_review,
    });
  }
  if (task.catchup_text) {
    steps.push({
      field: 'step_catchup',
      tagClass: 'tag-catch',
      tag: '补刷',
      mins: '35分',
      text: task.catchup_text,
      checked: !!log.step_catchup,
    });
  }
  steps.push({
    field: 'step_video',
    tagClass: 'tag-vid',
    tag: task.kind === 'exam' ? '模考' : '网课',
    mins: task.kind === 'exam' ? '2~3小时' : task.catchup_text ? '65分' : '85分',
    text: task.main_text,
    checked: !!log.step_video,
  });
  if (task.homework_text) {
    steps.push({
      field: 'step_hw',
      tagClass: 'tag-hw',
      tag: '作业',
      mins: task.catchup_text ? '55分' : '70分',
      text: task.homework_text,
      checked: !!log.step_hw,
    });
  }
  return steps;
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

  const log = logMap.get(task.id) || {};
  const steps = getVisibleSteps(task, log);
  const dueReviews = await db.getDueReviews(selectedDate, activeSubjectId);
  const totalItems = steps.length + dueReviews.length;
  const doneItems =
    steps.filter((s) => s.checked).length + dueReviews.filter((r) => r.status === 'mastered').length;
  const pct = totalItems ? Math.round((doneItems * 100) / totalItems) : 0;
  const streak = computeStreak();
  const diff = daysToExam();
  const cdText = diff > 0 ? `距考 ${diff} 天` : diff === 0 ? '今日上考场' : '已完考';
  const isActualToday = selectedDate === localTodayStr();

  el.innerHTML = `
    <div class="page-head">
      <div>
        <div class="head-title">${formatCnDate(selectedDate)} ${task.weekday}</div>
        <div class="head-sub">${esc(task.subphase)}${isActualToday ? ' · 今天' : ''}</div>
      </div>
      <span class="countdown-chip">${cdText}</span>
    </div>

    <div class="stepper-row">
      <button class="step-chip" id="prevDayBtn" ${curIdx <= 0 ? 'disabled' : ''}>‹ 前一天</button>
      <button class="step-chip" id="goTodayBtn">回到今天</button>
      <button class="step-chip" id="nextDayBtn" ${curIdx >= dates.length - 1 ? 'disabled' : ''}>后一天 ›</button>
    </div>

    <div class="progress-line">
      <div class="progress-top">
        <span>今日完成 ${doneItems}/${totalItems} 项</span>
        <span style="color:var(--primary)">连续打卡 ${streak} 天</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-label">今日待办清单</span>
        ${task.kind === 'exam' ? '<span class="exam-badge">月考 / 模考日</span>' : ''}
      </div>

      ${dueReviews
        .map((r) => {
          const rDone = r.status === 'mastered';
          return `
            <div class="todo-item is-extra${rDone ? ' done' : ''}" data-rev-toggle="${esc(r.id)}">
              <button class="circle-chk${rDone ? ' done' : ''}" aria-label="勾选巩固">${rDone ? '✓' : ''}</button>
              <div class="todo-body">
                <div class="todo-meta">
                  <span class="tag tag-catch">额外巩固</span>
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
          <div class="todo-item${st.checked ? ' done' : ''}" data-step-field="${st.field}">
            <button class="circle-chk${st.checked ? ' done' : ''}" aria-label="勾选">${st.checked ? '✓' : ''}</button>
            <div class="todo-body">
              <div class="todo-meta">
                <span class="tag ${st.tagClass}">${st.tag}</span>
                <span class="time-hint">${st.mins}</span>
              </div>
              <div class="todo-text">${renderMd(st.text)}</div>
            </div>
          </div>
        `
        )
        .join('')}

      ${
        task.kind === 'study' || task.kind === 'exam'
          ? `
        <div class="feeling-row">
          <span class="feeling-label">今天学完感觉</span>
          <div class="feeling-pills">
            <button class="feel-btn${log.difficulty === 'easy' ? ' sel-easy' : ''}" data-feel="easy">轻松</button>
            <button class="feel-btn${log.difficulty === 'ok' ? ' sel-ok' : ''}" data-feel="ok">刚好</button>
            <button class="feel-btn${log.difficulty === 'hard' ? ' sel-hard' : ''}" data-feel="hard">有点难</button>
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;

  document.getElementById('prevDayBtn').onclick = () => {
    if (curIdx > 0) {
      haptic();
      selectedDate = dates[curIdx - 1];
      calMonth = selectedDate.slice(0, 7);
      renderTodayView();
    }
  };
  document.getElementById('nextDayBtn').onclick = () => {
    if (curIdx < dates.length - 1) {
      haptic();
      selectedDate = dates[curIdx + 1];
      calMonth = selectedDate.slice(0, 7);
      renderTodayView();
    }
  };
  document.getElementById('goTodayBtn').onclick = () => {
    haptic();
    selectedDate = localTodayStr();
    clampSelectedDate();
    calMonth = selectedDate.slice(0, 7);
    renderTodayView();
  };

  el.querySelectorAll('[data-step-field]').forEach((row) => {
    row.onclick = async () => {
      haptic();
      const field = row.dataset.stepField;
      const cur = logMap.get(task.id) || {};
      const nextVal = cur[field] ? 0 : 1;
      const patch = { [field]: nextVal };
      const simulated = { ...cur, ...patch };
      const simSteps = getVisibleSteps(task, simulated);
      patch.done = simSteps.every((s) => s.checked) ? 1 : 0;
      const updated = await db.upsertTaskLog(task.id, patch);
      logMap.set(task.id, updated);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-rev-toggle]').forEach((row) => {
    row.onclick = async () => {
      haptic();
      await db.toggleReviewItemDone(row.dataset.revToggle);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-feel]').forEach((btn) => {
    btn.onclick = async () => {
      haptic();
      const val = btn.dataset.feel;
      const cur = logMap.get(task.id)?.difficulty || '';
      const next = cur === val ? '' : val;
      const updated = await db.setTaskDifficulty(task, next);
      logMap.set(task.id, updated);
      if (next === 'hard') showToast('已自动安排 3 天后和 7 天后巩固复习');
      renderTodayView();
    };
  });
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
    const leadEmpty = (firstDt.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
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
          <div style="font-size:14px;margin-bottom:8px">${renderMd(selTask.main_text)}</div>
          ${selTask.homework_text ? `<div style="font-size:13px;color:var(--muted);margin-bottom:10px">作业：${renderMd(selTask.homework_text)}</div>` : ''}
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
              <span style="font-size:16px;font-weight:800">阶段${p} · ${esc(name)}</span>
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
    <div class="page-head">
      <div class="head-title">日程</div>
    </div>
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
        <button class="menu-row" data-sub="exams"><span class="menu-title">月考成绩记录</span><span class="menu-right">10次月考 ›</span></button>
        <button class="menu-row" data-sub="prints"><span class="menu-title">打印与资料清单</span><span class="menu-right">分批自查 ›</span></button>
        <button class="menu-row" data-sub="tips"><span class="menu-title">数二避坑指南</span><span class="menu-right">不看/必看 ›</span></button>
      </div>

      <div class="menu-group">
        <button class="menu-row" data-sub="subjects"><span class="menu-title">学科扩展（408 等）</span><span class="menu-right">${subjects.length} 科 ›</span></button>
        <button class="menu-row" data-sub="theme"><span class="menu-title">外观模式</span><span class="menu-right">${themeLabel} ›</span></button>
        <button class="menu-row" data-sub="backup"><span class="menu-title">数据备份与恢复</span><span class="menu-right">${db.storageMode} ›</span></button>
      </div>
    `;

    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.onclick = () => {
        haptic();
        meSubpage = b.dataset.sub;
        renderMeView();
      };
    });
    return;
  }

  let title = '';
  let body = '';

  if (meSubpage === 'exams') {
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
    renderMeView();
  };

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
      await db.resetAll(math2Pack);
      activeSubjectId = 'math2';
      await refreshCoreData();
      meSubpage = '';
      renderAll();
      showToast('数据库已重置');
    };
  }
}

async function switchTab(viewName) {
  activeView = viewName;
  if (viewName !== 'me') meSubpage = '';
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
  await renderAll();
  window.scrollTo(0, 0);
}

async function renderAll() {
  applyTheme();
  renderSubjectBar();
  if (activeView === 'today') await renderTodayView();
  else if (activeView === 'calendar') renderCalendarView();
  else if (activeView === 'me') await renderMeView();
}

async function bootstrap() {
  await db.init(math2Pack);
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

bootstrap();
