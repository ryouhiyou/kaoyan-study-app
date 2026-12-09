import './styles/main.css';
import math2Pack from './data/math2_pack.json';
import sample408Pack from './data/sample_408_pack.json';
import { StudyDB } from './db/storage.js';
import { REVIEW_INTERVALS, addDays, localTodayStr } from './db/schema.js';

const db = new StudyDB();

let subjects = [];
let allTasks = [];
let logMap = new Map();
let activeSubjectId = 'all';
let selectedDate = localTodayStr();
let activeView = 'today';
let activePhase = 1;
let activeMonth = '';
let planFilter = 'all';
let planQuery = '';
let checkSubTab = 'chapters';
let darkMode = false;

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
  document.documentElement.classList.toggle('dark', darkMode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', darkMode ? '#0F172A' : '#F6F7FB');
}

function getAllDatesSorted() {
  const set = new Set(allTasks.map((t) => t.date));
  return Array.from(set).sort();
}

function clampSelectedDate() {
  const dates = getAllDatesSorted();
  if (!dates.length) return;
  if (selectedDate < dates[0]) selectedDate = dates[0];
  else if (selectedDate > dates[dates.length - 1]) selectedDate = dates[dates.length - 1];
}

function updateTopbar() {
  const sel = document.getElementById('subjectSelect');
  const opts = ['<option value="all">全部学科</option>'].concat(
    subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
  );
  sel.innerHTML = opts.join('');
  if (activeSubjectId !== 'all' && !subjects.some((s) => s.id === activeSubjectId)) {
    activeSubjectId = 'all';
  }
  sel.value = activeSubjectId;

  document.getElementById('storagePill').textContent = db.storageMode;

  const targetExam =
    (activeSubjectId !== 'all'
      ? subjects.find((s) => s.id === activeSubjectId)?.exam_date
      : subjects[0]?.exam_date) || '2027-12-18';
  const cur = new Date(localTodayStr() + 'T00:00:00');
  const ex = new Date(targetExam + 'T00:00:00');
  const diff = Math.round((ex - cur) / 86400000);
  const pill = document.getElementById('countdownPill');
  if (diff > 0) pill.textContent = `距考 ${diff} 天`;
  else if (diff === 0) pill.textContent = '今日上考场';
  else pill.textContent = '已完考';
}

function subjectMap() {
  return new Map(subjects.map((s) => [s.id, s]));
}

function kindBadge(kind) {
  if (kind === 'exam') return '<span class="badge exam">月考/模考</span>';
  if (kind === 'rest') return '<span class="badge">休整/补缺</span>';
  if (kind === 'holiday') return '<span class="badge">节假日</span>';
  return '<span class="badge primary">学习日</span>';
}

async function refreshCoreData() {
  subjects = await db.getSubjects();
  allTasks = await db.getAllTasks(activeSubjectId);
  logMap = await db.getTaskLogsMap();
  clampSelectedDate();
}

async function renderTodayView() {
  const el = document.getElementById('view-today');
  const dates = getAllDatesSorted();
  const curIdx = dates.indexOf(selectedDate);
  const todayStr = localTodayStr();
  const isToday = selectedDate === todayStr;

  const dayTasks = allTasks.filter((t) => t.date === selectedDate);
  const dueReviews = await db.getDueReviews(selectedDate, activeSubjectId);
  const sMap = subjectMap();
  const chapters = await db.getChaptersWithStats(activeSubjectId);
  const chNameMap = new Map(chapters.map((c) => [c.id, c.name]));

  // Date nav bar
  let html = `
    <div class="date-bar">
      <div>
        <div class="date-title">${selectedDate} · ${dayTasks[0]?.weekday || ''}${isToday ? ' <span class="badge primary" style="vertical-align:middle">今天</span>' : ''}</div>
      </div>
      <span class="badge">${curIdx + 1} / ${dates.length} 天</span>
    </div>
    <div class="nav-day-row">
      <button class="btn-ghost" id="prevDayBtn" ${curIdx <= 0 ? 'disabled' : ''}>← 前一天</button>
      <button class="btn-ghost" id="goTodayBtn">回到今天</button>
      <button class="btn-ghost" id="nextDayBtn" ${curIdx >= dates.length - 1 ? 'disabled' : ''}>后一天 →</button>
    </div>
  `;

  // Due Spaced-Repetition Reviews
  if (dueReviews.length) {
    html += `
      <div class="card review-card">
        <div class="card-title">
          <span>🔁 到期艾宾浩斯复盘（${dueReviews.length} 题）</span>
          <span class="badge exam">优先重算再学新课</span>
        </div>
        ${dueReviews
          .map((r) => {
            const iv = REVIEW_INTERVALS[r.stage] || 14;
            const sName = sMap.get(r.subject_id)?.name || r.subject_id;
            return `
              <div class="rev-item">
                <div class="rev-head">
                  <span class="rev-title">${esc(r.title)}</span>
                  <span class="badge">${esc(sName)} · 第${(r.stage || 0) + 1}轮(+${iv}天)</span>
                </div>
                <div style="font-size:12px;color:var(--muted)">记录日期：${esc(r.source_date)}${r.chapter_id && chNameMap.has(r.chapter_id) ? ' · ' + esc(chNameMap.get(r.chapter_id)) : ''}</div>
                <div class="rev-actions">
                  <button class="btn-mastered" data-rev-ok="${esc(r.id)}">✓ 已掌握 → 下轮</button>
                  <button class="btn-retry" data-rev-fail="${esc(r.id)}">✕ 仍卡壳 → 明天再练</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // Per-subject task cards for selectedDate
  for (const t of dayTasks) {
    const sub = sMap.get(t.subject_id);
    const log = logMap.get(t.id) || {};
    const done = !!log.done;
    const cls = `card hero-card${t.kind === 'exam' ? ' is-exam' : ''}${done ? ' is-done' : ''}`;

    const steps = [];
    if (t.kind === 'study' || t.kind === 'exam') {
      steps.push({
        field: 'step_review',
        label: '🔁 1. 昨日复盘（20min）',
        text: '不看答案重算昨日标星错题 2-3 道 + 过核心公式',
        checked: !!log.step_review,
        extraCls: '',
      });
    }
    if (t.catchup_text) {
      steps.push({
        field: 'step_catchup',
        label: '🔄 2. 1-2章温和补漏（写过的跳过）',
        text: t.catchup_text,
        checked: !!log.step_catchup,
        extraCls: 'step-catchup',
      });
    }
    steps.push({
      field: 'step_video',
      label: t.kind === 'rest' || t.kind === 'holiday' ? '🌿 休整 / 缓冲安排' : '🎬 3. 听新课 / 核心任务',
      text: t.main_text,
      checked: !!log.step_video,
      extraCls: '',
    });
    if (t.homework_text) {
      steps.push({
        field: 'step_hw',
        label: '✏️ 4. 今日作业（书课同步）',
        text: t.homework_text,
        checked: !!log.step_hw,
        extraCls: '',
      });
    }

    html += `
      <div class="${cls}" data-task-card="${esc(t.id)}">
        <div class="card-title">
          <span class="badge primary" style="background:${esc(sub?.color || '#2563EB')}18;color:${esc(sub?.color || '#2563EB')}">${esc(sub?.name || t.subject_id)}</span>
          ${kindBadge(t.kind)}
        </div>
        <div class="hero-sub">阶段${t.phase} · ${esc(t.subphase)}${t.chapter_id && chNameMap.has(t.chapter_id) ? ' · ' + esc(chNameMap.get(t.chapter_id)) : ''}</div>

        ${steps
          .map(
            (st) => `
          <div class="step-row ${st.extraCls}${st.checked ? ' step-done' : ''}" data-step-task="${esc(t.id)}" data-step-field="${st.field}">
            <button class="check-dot${st.checked ? ' done' : ''}" aria-label="勾选步骤">${st.checked ? '✓' : ''}</button>
            <div class="step-body">
              <div class="step-label">${st.label}</div>
              <div class="step-text">${renderMd(st.text)}</div>
            </div>
          </div>
        `
          )
          .join('')}

        ${t.tip_text ? `<div class="day-card-muted">🎯 <b>复盘提示：</b>${renderMd(t.tip_text)}</div>` : ''}

        ${
          t.kind !== 'rest'
            ? `
          <div class="score-strip">
            <span>📊 今日题数录入：做对</span>
            <input class="mini-num" type="number" min="0" inputmode="numeric" value="${log.solved_correct || ''}" placeholder="0" data-cor="${esc(t.id)}">
            <span>/ 共做</span>
            <input class="mini-num" type="number" min="0" inputmode="numeric" value="${log.solved_total || ''}" placeholder="0" data-tot="${esc(t.id)}">
            <span>题</span>
            <span class="badge" style="margin-left:auto">${log.solved_total > 0 ? Math.round((log.solved_correct * 100) / log.solved_total) + '%' : '自动算章节正确率'}</span>
          </div>
          <div class="inline-add">
            <input class="text-input" type="text" placeholder="登记错题进+1/+3/+7/+14天复盘（如：3章解答T12）" data-rev-input="${esc(t.id)}">
            <button class="btn-primary" data-rev-add="${esc(t.id)}" data-rev-sub="${esc(t.subject_id)}" data-rev-ch="${esc(t.chapter_id || '')}">+ 复盘</button>
          </div>
        `
            : ''
        }

        <button class="btn-check-big${done ? ' done' : ''}" data-done-btn="${esc(t.id)}">
          ${done ? '✓ 本日任务已完成（点击取消）' : '完成本日打卡'}
        </button>
      </div>
    `;
  }

  // Overall progress card
  const totalDone = allTasks.filter((t) => logMap.get(t.id)?.done).length;
  const pct = allTasks.length ? Math.round((totalDone * 100) / allTasks.length) : 0;
  const examAll = allTasks.filter((t) => t.kind === 'exam');
  const examDone = examAll.filter((t) => logMap.get(t.id)?.done).length;

  html += `
    <div class="card">
      <div class="card-title"><span>总体进度</span><span class="badge primary">${pct}%</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="stat-row">
        <span>已完成 ${totalDone} / ${allTasks.length} 条任务</span>
        <span>模考 ${examDone} / ${examAll.length} 场</span>
      </div>
    </div>
  `;

  // This week 7 days (focused on primary/first task of each day in current scope)
  const wkOrder = { '周一': 0, '周二': 1, '周三': 2, '周四': 3, '周五': 4, '周六': 5, '周日': 6 };
  const curWk = dayTasks[0]?.weekday || '周一';
  const offset = wkOrder[curWk] ?? 0;
  const startIdx = Math.max(0, curIdx - offset);
  const endIdx = Math.min(dates.length - 1, startIdx + 6);
  const weekDates = dates.slice(startIdx, endIdx + 1);

  html += `
    <div class="card">
      <div class="card-title">
        <span>本周 7 天</span>
        <span class="badge">${weekDates[0].slice(5)} ~ ${weekDates[weekDates.length - 1].slice(5)}</span>
      </div>
      ${weekDates
        .map((ds) => {
          const list = allTasks.filter((t) => t.date === ds);
          const allDone = list.length > 0 && list.every((t) => logMap.get(t.id)?.done);
          const first = list[0];
          const plain = list.map((x) => x.main_text.replace(/[`*]/g, '')).join(' | ');
          return `
            <div class="week-item${ds === selectedDate ? ' active-day' : ''}" data-pick-date="${ds}">
              <div class="week-date">${ds.slice(5)} ${first?.weekday || ''}</div>
              <div class="week-summary">${list.some((x) => x.kind === 'exam') ? '★ ' : ''}${esc(plain)}</div>
              <button class="check-dot${allDone ? ' done' : ''}" data-week-toggle="${ds}" aria-label="打卡">${allDone ? '✓' : ''}</button>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  el.innerHTML = html;

  // Bind events
  document.getElementById('prevDayBtn').onclick = () => {
    if (curIdx > 0) {
      selectedDate = dates[curIdx - 1];
      renderTodayView();
    }
  };
  document.getElementById('nextDayBtn').onclick = () => {
    if (curIdx < dates.length - 1) {
      selectedDate = dates[curIdx + 1];
      renderTodayView();
    }
  };
  document.getElementById('goTodayBtn').onclick = () => {
    selectedDate = localTodayStr();
    clampSelectedDate();
    renderTodayView();
  };

  el.querySelectorAll('[data-step-task]').forEach((row) => {
    row.onclick = async () => {
      const tid = row.dataset.stepTask;
      const field = row.dataset.stepField;
      const cur = logMap.get(tid) || {};
      const nextVal = cur[field] ? 0 : 1;
      const updated = await db.upsertTaskLog(tid, { [field]: nextVal });
      logMap.set(tid, updated);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-done-btn]').forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.doneBtn;
      const cur = logMap.get(tid) || {};
      const updated = await db.upsertTaskLog(tid, { done: cur.done ? 0 : 1 });
      logMap.set(tid, updated);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-cor], [data-tot]').forEach((inp) => {
    inp.onchange = async () => {
      const tid = inp.dataset.cor || inp.dataset.tot;
      const card = el.querySelector(`[data-task-card="${CSS.escape(tid)}"]`);
      const cor = Math.max(0, Number(card.querySelector('[data-cor]').value || 0));
      const tot = Math.max(0, Number(card.querySelector('[data-tot]').value || 0));
      const updated = await db.upsertTaskLog(tid, {
        solved_correct: Math.min(cor, tot || cor),
        solved_total: tot,
      });
      logMap.set(tid, updated);
      renderTodayView();
      showToast('已记录题数，章节正确率已同步更新');
    };
  });

  el.querySelectorAll('[data-rev-add]').forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.revAdd;
      const inp = el.querySelector(`[data-rev-input="${CSS.escape(tid)}"]`);
      const title = inp.value.trim();
      if (!title) {
        showToast('请先输入错题名称或题号');
        return;
      }
      await db.addReviewItem({
        subjectId: btn.dataset.revSub,
        chapterId: btn.dataset.revCh,
        title,
        sourceDate: selectedDate,
      });
      inp.value = '';
      showToast(`已加入复盘队列（明天 ${addDays(selectedDate, 1)} 首次提醒）`);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-rev-ok]').forEach((btn) => {
    btn.onclick = async () => {
      const res = await db.advanceReviewItem(btn.dataset.revOk, true, selectedDate);
      showToast(res?.status === 'mastered' ? '已彻底掌握！移出队列' : `已安排第${res.stage + 1}轮复盘：${res.next_due_date}`);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-rev-fail]').forEach((btn) => {
    btn.onclick = async () => {
      const res = await db.advanceReviewItem(btn.dataset.revFail, false, selectedDate);
      showToast(`已重排至明天 ${res.next_due_date} 继续巩固`);
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-pick-date]').forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest('[data-week-toggle]')) return;
      selectedDate = row.dataset.pickDate;
      renderTodayView();
    };
  });

  el.querySelectorAll('[data-week-toggle]').forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const ds = btn.dataset.weekToggle;
      const list = allTasks.filter((t) => t.date === ds);
      const targetDone = list.every((t) => logMap.get(t.id)?.done) ? 0 : 1;
      for (const t of list) {
        const updated = await db.upsertTaskLog(t.id, { done: targetDone });
        logMap.set(t.id, updated);
      }
      renderTodayView();
    };
  });
}

function renderPlanView() {
  const el = document.getElementById('view-plan');
  const sMap = subjectMap();
  const phases = [...new Set(allTasks.map((t) => t.phase))].sort((a, b) => a - b);
  if (!phases.includes(activePhase)) activePhase = phases[0] || 1;

  const phaseTasks = allTasks.filter((t) => t.phase === activePhase);
  const months = [...new Set(phaseTasks.map((t) => t.month))].sort();
  if (!months.includes(activeMonth)) activeMonth = months[0] || '';

  const q = planQuery.trim().toLowerCase();
  let list = q
    ? allTasks.filter((t) =>
        `${t.date} ${t.subphase} ${t.main_text} ${t.catchup_text} ${t.homework_text} ${t.tip_text}`
          .toLowerCase()
          .includes(q)
      )
    : allTasks.filter((t) => t.month === activeMonth);

  if (planFilter === 'todo') list = list.filter((t) => !logMap.get(t.id)?.done);
  else if (planFilter === 'exam') list = list.filter((t) => t.kind === 'exam');

  const phaseTabsHtml = phases
    .map((p) => {
      const items = allTasks.filter((t) => t.phase === p);
      const done = items.filter((t) => logMap.get(t.id)?.done).length;
      const pName = items[0]?.phase_name || `阶段${p}`;
      return `
        <button class="seg-tab${activePhase === p && !q ? ' active' : ''}" data-phase="${p}">
          ${esc(pName)}
          <span class="sub-cnt">${done}/${items.length}</span>
        </button>
      `;
    })
    .join('');

  const monthPillsHtml = q
    ? '<span class="badge primary">全学科搜索结果</span>'
    : months
        .map((m) => {
          const mItems = phaseTasks.filter((t) => t.month === m);
          const mDone = mItems.filter((t) => logMap.get(t.id)?.done).length;
          return `<button class="pill${activeMonth === m ? ' active' : ''}" data-month="${m}">${Number(m.slice(5))}月 (${mDone}/${mItems.length})</button>`;
        })
        .join('');

  el.innerHTML = `
    <div class="seg-tabs" style="grid-template-columns:repeat(${Math.max(phases.length, 1)}, 1fr)">${phaseTabsHtml}</div>
    <div class="scroll-pills">${monthPillsHtml}</div>
    <input type="search" class="search-input" id="planSearchInput" value="${esc(planQuery)}" placeholder="搜索全计划关键词（如：补第1章、泰勒、线代、2024）">
    <div class="filter-bar">
      <button class="pill${planFilter === 'all' ? ' active' : ''}" data-pfilter="all">全部</button>
      <button class="pill${planFilter === 'todo' ? ' active' : ''}" data-pfilter="todo">未完成</button>
      <button class="pill${planFilter === 'exam' ? ' active' : ''}" data-pfilter="exam">月考/模考</button>
      <span class="badge" style="margin-left:auto">${list.length} 条</span>
    </div>
    <div>
      ${
        list.length
          ? list
              .map((t) => {
                const done = !!logMap.get(t.id)?.done;
                const sName = sMap.get(t.subject_id)?.name || t.subject_id;
                if (t.kind === 'rest') {
                  return `
                    <div class="day-card kind-rest${done ? ' is-done' : ''}">
                      <button class="check-dot${done ? ' done' : ''}" data-plan-toggle="${esc(t.id)}">${done ? '✓' : ''}</button>
                      <div class="day-card-body">
                        <div class="day-card-head"><span class="day-card-date">${t.date} ${t.weekday}</span><span class="badge">${esc(sName)} · 休整</span></div>
                        <div class="day-card-muted">${renderMd(t.main_text)}</div>
                      </div>
                    </div>
                  `;
                }
                return `
                  <div class="day-card kind-${t.kind}${done ? ' is-done' : ''}">
                    <button class="check-dot${done ? ' done' : ''}" data-plan-toggle="${esc(t.id)}">${done ? '✓' : ''}</button>
                    <div class="day-card-body">
                      <div class="day-card-head">
                        <span class="day-card-date">${t.date} ${t.weekday}</span>
                        <div style="display:flex;gap:4px"><span class="badge">${esc(sName)}</span>${kindBadge(t.kind)}</div>
                      </div>
                      <div class="day-card-muted">${esc(t.subphase)}</div>
                      <div class="day-card-line"><b>主线：</b>${renderMd(t.main_text)}</div>
                      ${t.catchup_text ? `<div class="day-card-line" style="color:var(--amber)"><b>补漏：</b>${renderMd(t.catchup_text)}</div>` : ''}
                      ${t.homework_text ? `<div class="day-card-line"><b>作业：</b>${renderMd(t.homework_text)}</div>` : ''}
                      ${t.tip_text ? `<div class="day-card-muted"><b>要点：</b>${renderMd(t.tip_text)}</div>` : ''}
                    </div>
                  </div>
                `;
              })
              .join('')
          : '<div class="card" style="text-align:center;color:var(--muted)">当前筛选条件下没有计划条目</div>'
      }
    </div>
  `;

  el.querySelectorAll('[data-phase]').forEach((b) => {
    b.onclick = () => {
      planQuery = '';
      activePhase = Number(b.dataset.phase);
      const ms = [...new Set(allTasks.filter((t) => t.phase === activePhase).map((t) => t.month))].sort();
      activeMonth = ms[0] || '';
      renderPlanView();
    };
  });
  el.querySelectorAll('[data-month]').forEach((b) => {
    b.onclick = () => {
      activeMonth = b.dataset.month;
      renderPlanView();
    };
  });
  el.querySelectorAll('[data-pfilter]').forEach((b) => {
    b.onclick = () => {
      planFilter = b.dataset.pfilter;
      renderPlanView();
    };
  });
  const searchInp = document.getElementById('planSearchInput');
  searchInp.oninput = (e) => {
    planQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderPlanView();
    const nextInp = document.getElementById('planSearchInput');
    nextInp.focus();
    nextInp.setSelectionRange(pos, pos);
  };
  el.querySelectorAll('[data-plan-toggle]').forEach((btn) => {
    btn.onclick = async () => {
      const tid = btn.dataset.planToggle;
      const cur = logMap.get(tid) || {};
      const updated = await db.upsertTaskLog(tid, { done: cur.done ? 0 : 1 });
      logMap.set(tid, updated);
      renderPlanView();
    };
  });
}

async function renderCheckView() {
  const el = document.getElementById('view-check');
  const [chapters, exams, reviews] = await Promise.all([
    db.getChaptersWithStats(activeSubjectId),
    db.getExams(activeSubjectId),
    db.getAllReviews(activeSubjectId),
  ]);
  const sMap = subjectMap();

  let g = 0, y = 0, r = 0;
  chapters.forEach((c) => {
    if (c.effectiveLight === 'g') g++;
    else if (c.effectiveLight === 'y') y++;
    else if (c.effectiveLight === 'r') r++;
  });

  let bodyHtml = '';
  if (checkSubTab === 'chapters') {
    bodyHtml = `
      <div class="stat-row" style="margin-bottom:8px">
        <span>🟢 ≥80%推进</span><span>🟡 60~79%周末补强</span><span>🔴 &lt;60%回炉</span>
      </div>
      ${chapters
        .map((c) => {
          const statText =
            c.autoAcc !== null ? `自动累计：${c.solvedCorrect}/${c.solvedTotal} (${c.autoAcc}%)` : '尚无刷题数录入';
          return `
            <div class="mastery-row">
              <div class="mastery-top">
                <span class="mastery-name">${esc(c.name)}</span>
                <span class="badge">${esc(sMap.get(c.subject_id)?.name || '')}</span>
              </div>
              <div style="font-size:12px;color:var(--muted)">${statText}${c.manual_light ? ' · 已手动覆盖' : ''}</div>
              <div class="mastery-controls">
                <button class="light-btn${c.effectiveLight === 'g' ? ' sel-g' : ''}" data-ch-light="${esc(c.id)}" data-val="g">🟢 绿</button>
                <button class="light-btn${c.effectiveLight === 'y' ? ' sel-y' : ''}" data-ch-light="${esc(c.id)}" data-val="y">🟡 黄</button>
                <button class="light-btn${c.effectiveLight === 'r' ? ' sel-r' : ''}" data-ch-light="${esc(c.id)}" data-val="r">🔴 红</button>
                ${c.manual_light ? `<button class="light-btn" data-ch-light="${esc(c.id)}" data-val="">恢复自动</button>` : ''}
              </div>
            </div>
          `;
        })
        .join('')}
    `;
  } else if (checkSubTab === 'exams') {
    bodyHtml = exams.length
      ? exams
          .map(
            (ex) => `
          <div class="mastery-row">
            <div class="mastery-top">
              <span class="mastery-name">${esc(ex.name)}</span>
              <span class="badge">${esc(ex.scheduled_date || '')}</span>
            </div>
            <div class="mastery-controls">
              <button class="light-btn${ex.light === 'g' ? ' sel-g' : ''}" data-ex-light="${esc(ex.id)}" data-val="g">🟢 达标</button>
              <button class="light-btn${ex.light === 'y' ? ' sel-y' : ''}" data-ex-light="${esc(ex.id)}" data-val="y">🟡 补漏</button>
              <button class="light-btn${ex.light === 'r' ? ' sel-r' : ''}" data-ex-light="${esc(ex.id)}" data-val="r">🔴 预警</button>
              <input class="mini-num" style="margin-left:auto;width:72px" type="number" step="0.5" placeholder="得分" value="${ex.score ?? ''}" data-ex-score="${esc(ex.id)}">
            </div>
          </div>
        `
          )
          .join('')
      : '<div style="color:var(--muted);font-size:13px">当前学科暂无考试记录</div>';
  } else {
    bodyHtml = `
      <div class="inline-add" style="margin-bottom:10px">
        <input class="text-input" id="manualRevInput" placeholder="手动添加错题进复盘队列（+1/+3/+7/+14天）">
        <button class="btn-primary" id="manualRevAdd">添加</button>
      </div>
      ${
        reviews.length
          ? reviews
              .map(
                (rv) => `
              <div class="mastery-row">
                <div class="mastery-top">
                  <span class="mastery-name">${esc(rv.title)}</span>
                  <span class="badge ${rv.status === 'mastered' ? 'green' : 'exam'}">${rv.status === 'mastered' ? '已彻底掌握' : '下次 ' + rv.next_due_date}</span>
                </div>
                <div class="stat-row">
                  <span>第 ${(rv.stage || 0) + 1} 轮 · 来源 ${esc(rv.source_date)}</span>
                  <button class="light-btn" data-rev-del="${esc(rv.id)}" style="color:var(--red)">删除</button>
                </div>
              </div>
            `
              )
              .join('')
          : '<div style="color:var(--muted);font-size:13px">复盘队列为空。在「今日」写题后可一键登记错题。</div>'
      }
    `;
  }

  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>掌握度自测与复盘队列</span>
        <span style="display:flex;gap:4px">
          <span class="badge green">绿 ${g}</span>
          <span class="badge yellow">黄 ${y}</span>
          <span class="badge red">红 ${r}</span>
        </span>
      </div>
      <div class="sub-seg-3">
        <button class="${checkSubTab === 'chapters' ? 'active' : ''}" data-ctab="chapters">章节体检 (${chapters.length})</button>
        <button class="${checkSubTab === 'exams' ? 'active' : ''}" data-ctab="exams">月考记录 (${exams.length})</button>
        <button class="${checkSubTab === 'reviews' ? 'active' : ''}" data-ctab="reviews">复盘队列 (${reviews.length})</button>
      </div>
      ${bodyHtml}
    </div>
  `;

  el.querySelectorAll('[data-ctab]').forEach((b) => {
    b.onclick = () => {
      checkSubTab = b.dataset.ctab;
      renderCheckView();
    };
  });

  el.querySelectorAll('[data-ch-light]').forEach((b) => {
    b.onclick = async () => {
      const cid = b.dataset.chLight;
      await db.updateChapterManual(cid, { manual_light: b.dataset.val });
      renderCheckView();
    };
  });

  el.querySelectorAll('[data-ex-light]').forEach((b) => {
    b.onclick = async () => {
      const eid = b.dataset.exLight;
      const cur = exams.find((x) => x.id === eid);
      await db.updateExam(eid, { light: cur?.light === b.dataset.val ? '' : b.dataset.val });
      renderCheckView();
    };
  });

  el.querySelectorAll('[data-ex-score]').forEach((inp) => {
    inp.onchange = async () => {
      const eid = inp.dataset.exScore;
      const val = inp.value === '' ? null : Number(inp.value);
      await db.updateExam(eid, { score: val });
      showToast('月考成绩已保存到本地数据库');
    };
  });

  const addBtn = document.getElementById('manualRevAdd');
  if (addBtn) {
    addBtn.onclick = async () => {
      const title = document.getElementById('manualRevInput').value.trim();
      if (!title) return;
      const sid = activeSubjectId === 'all' ? subjects[0]?.id || 'math2' : activeSubjectId;
      await db.addReviewItem({ subjectId: sid, title, sourceDate: localTodayStr() });
      showToast('已加入复盘队列');
      renderCheckView();
    };
  }

  el.querySelectorAll('[data-rev-del]').forEach((b) => {
    b.onclick = async () => {
      await db.deleteReviewItem(b.dataset.revDel);
      renderCheckView();
    };
  });
}

async function renderListView() {
  const el = document.getElementById('view-list');
  const items = await db.getChecklists(activeSubjectId);
  const sMap = subjectMap();
  const doneCnt = items.filter((i) => i.done).length;

  let lastGroup = '';
  const listHtml = items
    .map((p) => {
      const grp = `${sMap.get(p.subject_id)?.name || ''} · ${p.batch}`;
      const header =
        grp !== lastGroup
          ? `<div style="font-size:12px;font-weight:700;color:var(--primary);margin:10px 0 4px">${esc(grp)}</div>`
          : '';
      lastGroup = grp;
      return `
        ${header}
        <div class="print-item${p.done ? ' done' : ''}" data-print-id="${esc(p.id)}">
          <button class="check-dot${p.done ? ' done' : ''}">${p.done ? '✓' : ''}</button>
          <div>
            <div class="print-name">${esc(p.name)}</div>
            <div class="print-note">${esc(p.note)}</div>
          </div>
        </div>
      `;
    })
    .join('');

  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>分批打印 / 资料清单</span>
        <span class="badge primary">${doneCnt} / ${items.length}</span>
      </div>
      ${listHtml || '<div style="color:var(--muted)">暂无清单</div>'}
    </div>

    <div class="card">
      <div class="card-title"><span>《1000题》取舍 &amp; 书课同步原则</span></div>
      <div style="font-size:13.5px">
        <p style="margin:0 0 6px">1. <b>新课日不盲刷题号</b>：新课当天重算讲义例题 + 挑做已讲定理对应题，未讲知识点留到<b>章末拉通日</b>全刷。</p>
        <p style="margin:0 0 6px">2. <b>基础期高数先搁置《1000题》</b>：先把 Kira《基础必刷习题集》刷透；仅在某章正确率 ≥80% 时挑《1000题》A组加餐。</p>
        <p style="margin:0">3. <b>强化期更稳替代</b>：可配《李林880题》或《660题》，切勿同时跟两套全程班视频。</p>
      </div>
    </div>

    <details class="acc">
      <summary>🚫 数二完全不看（省下 40% 无效时间）</summary>
      <div class="acc-body">
        <ul>
          <li>高数基础：跳过 <code>59</code>(伯努利)、<code>64</code>(欧拉)、<code>73-74</code> &amp; <code>78-82</code>(级数)、<code>83-101</code>(数一专项)；基础习题跳过 <code>34-46</code>。</li>
          <li>高数强化剪辑版：跳过 <code>56-71</code>；强化习题跳过 <code>26-30</code> 及整个 <code>10 强化习题(数一专项)</code>。</li>
          <li>线代：跳过基础 <code>32</code>(向量空间)、强化剪辑版 <code>23, 24, 36</code>；概率论全跳。</li>
        </ul>
      </div>
    </details>

    <details class="acc">
      <summary>⭐ 数二必看防漏专项 &amp; 网盘排雷</summary>
      <div class="acc-body">
        <ul>
          <li>必看数一二专项：基础 <code>60, 75, 76, 77</code>；强化 <code>14, 33, 34, 35</code>；切片 <code>考点45-47</code>。</li>
          <li>高数基础 <code>66</code> 与 <code>67</code> 同名只看 <code>66</code>；强化统一看<code>剪辑版</code>不看冗长<code>07.强化突破</code>（本App已按正确章节顺序编排）。</li>
          <li>所有<code>板书</code>、<code>答案解析</code>、<code>做题本</code>直接看电子版，一页都别打印。</li>
        </ul>
      </div>
    </details>
  `;

  el.querySelectorAll('[data-print-id]').forEach((row) => {
    row.onclick = async () => {
      await db.toggleChecklist(row.dataset.printId);
      renderListView();
    };
  });
}

async function renderAdminView() {
  const el = document.getElementById('view-admin');
  const has408 = subjects.some((s) => s.id === 'cs408');

  const statsHtml = subjects
    .map((s) => {
      const sTasks = allTasks.filter((t) => t.subject_id === s.id);
      const sDone = sTasks.filter((t) => logMap.get(t.id)?.done).length;
      return `
        <div class="subject-item">
          <div>
            <b>${esc(s.name)}</b> <span class="badge">${sDone}/${sTasks.length} 天</span>
            <div style="font-size:12px;color:var(--muted)">目标考期：${esc(s.exam_date)}</div>
          </div>
          ${
            s.id === 'math2'
              ? '<span class="badge primary">核心学科</span>'
              : `<button class="btn-danger" data-del-sub="${esc(s.id)}">移除</button>`
          }
        </div>
      `;
    })
    .join('');

  el.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>多学科扩展中心（408 / 英语 / 政治热插拔）</span>
        <span class="badge teal">${db.storageMode} 引擎</span>
      </div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:8px">无需重装 APK！以后制定好 408 逐日 JSON 计划包，直接在这里导入即可与数学二同屏管理。</div>
      ${statsHtml}
      <div class="btn-row">
        <button class="btn-primary" id="toggle408Btn">${has408 ? '移除 408 示例包' : '体验载入 408 示例包'}</button>
        <button class="btn-ghost" id="importPackFileBtn">导入学科包 (.json)</button>
        <input type="file" id="packFileInput" accept=".json,application/json" style="display:none">
      </div>
    </div>

    <div class="card">
      <div class="card-title"><span>全量数据库备份与换机同步</span></div>
      <div style="font-size:13px;color:var(--muted)">包含全部学科计划、每日步数打卡、做对题数、艾宾浩斯复盘队列与月考成绩。</div>
      <div class="btn-row">
        <button class="btn-primary" id="exportJsonBtn">导出 JSON 备份</button>
        <button class="btn-ghost" id="importJsonBtn">导入 JSON 恢复</button>
        <input type="file" id="backupFileInput" accept=".json,application/json" style="display:none">
      </div>
      <textarea class="backup-box" id="backupText" placeholder="点击「生成复制备份码」，或在此粘贴备份码/学科计划包 JSON"></textarea>
      <div class="btn-row">
        <button class="btn-primary" id="copyBackupBtn">生成复制备份码</button>
        <button class="btn-ghost" id="restoreBackupBtn">从备份码恢复</button>
        <button class="btn-ghost" id="importPackTextBtn">从文本导入学科包</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title"><span>数据重置</span></div>
      <button class="btn-danger" id="resetAllBtn">重置全部本地数据库</button>
    </div>
  `;

  el.querySelectorAll('[data-del-sub]').forEach((b) => {
    b.onclick = async () => {
      await db.removeSubject(b.dataset.delSub);
      await refreshCoreData();
      showToast('已移除该学科');
      renderAll();
    };
  });

  document.getElementById('toggle408Btn').onclick = async () => {
    if (has408) {
      await db.removeSubject('cs408');
      showToast('已移除 408 示例包');
    } else {
      await db.importSubjectPack(sample408Pack);
      showToast('已热载入 408 示例包！切到「今日」即可同屏查看');
    }
    await refreshCoreData();
    renderAll();
  };

  document.getElementById('importPackFileBtn').onclick = () => document.getElementById('packFileInput').click();
  document.getElementById('packFileInput').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const pack = JSON.parse(String(reader.result));
        await db.importSubjectPack(pack);
        await refreshCoreData();
        showToast(`成功导入学科：${pack.subject.name}`);
        renderAll();
      } catch (err) {
        showToast('导入失败：' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  document.getElementById('importPackTextBtn').onclick = async () => {
    const raw = document.getElementById('backupText').value.trim();
    if (!raw) return showToast('请先在文本框粘贴学科计划包 JSON');
    try {
      const pack = JSON.parse(raw);
      await db.importSubjectPack(pack);
      await refreshCoreData();
      showToast(`成功热导入学科：${pack.subject.name}`);
      renderAll();
    } catch (err) {
      showToast('学科包解析失败：' + err.message);
    }
  };

  document.getElementById('exportJsonBtn').onclick = async () => {
    const data = await db.exportFullBackup();
    const json = JSON.stringify(data, null, 2);
    document.getElementById('backupText').value = json;
    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `考研自查数据库备份_${localTodayStr()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('已导出 JSON 备份文件');
    } catch (err) {
      showToast('当前环境不支持下载，已生成在下方文本框');
    }
  };

  document.getElementById('importJsonBtn').onclick = () => document.getElementById('backupFileInput').click();
  document.getElementById('backupFileInput').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await db.importFullBackup(parsed);
        await refreshCoreData();
        showToast('全量数据库恢复成功！');
        renderAll();
      } catch (err) {
        showToast('恢复失败：' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  document.getElementById('copyBackupBtn').onclick = async () => {
    const data = await db.exportFullBackup();
    const json = JSON.stringify(data);
    const box = document.getElementById('backupText');
    box.value = json;
    try {
      await navigator.clipboard.writeText(json);
      showToast('已生成并复制备份码！');
    } catch (err) {
      box.select();
      showToast('已生成备份码，请长按文本框全选复制');
    }
  };

  document.getElementById('restoreBackupBtn').onclick = async () => {
    const raw = document.getElementById('backupText').value.trim();
    if (!raw) return showToast('请先粘贴备份码');
    try {
      const parsed = JSON.parse(raw);
      await db.importFullBackup(parsed);
      await refreshCoreData();
      showToast('已从备份码恢复全部进度！');
      renderAll();
    } catch (err) {
      showToast('恢复失败：' + err.message);
    }
  };

  let resetArmed = false;
  document.getElementById('resetAllBtn').onclick = async () => {
    const btn = document.getElementById('resetAllBtn');
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = '再次点击确认清空并重建默认数二库';
      setTimeout(() => {
        resetArmed = false;
        btn.textContent = '重置全部本地数据库';
      }, 3500);
      return;
    }
    await db.resetAll(math2Pack);
    activeSubjectId = 'all';
    await refreshCoreData();
    showToast('数据库已重置为初始数二计划');
    renderAll();
  };
}

async function renderAll() {
  applyTheme();
  updateTopbar();
  if (activeView === 'today') await renderTodayView();
  else if (activeView === 'plan') renderPlanView();
  else if (activeView === 'check') await renderCheckView();
  else if (activeView === 'list') await renderListView();
  else if (activeView === 'admin') await renderAdminView();
}

async function bootstrap() {
  await db.init(math2Pack);
  darkMode = (await db.getMeta('darkMode', '0')) === '1';
  activeSubjectId = await db.getMeta('activeSubjectId', 'all');
  await refreshCoreData();
  await renderAll();

  document.getElementById('subjectSelect').onchange = async (e) => {
    activeSubjectId = e.target.value;
    await db.setMeta('activeSubjectId', activeSubjectId);
    await refreshCoreData();
    await renderAll();
  };

  document.getElementById('themeBtn').onclick = async () => {
    darkMode = !darkMode;
    await db.setMeta('darkMode', darkMode ? '1' : '0');
    applyTheme();
  };

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.onclick = async () => {
      activeView = btn.dataset.view;
      document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${activeView}`));
      await renderAll();
      window.scrollTo(0, 0);
    };
  });
}

bootstrap();
