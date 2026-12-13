const DEFAULT_CATALOG_URL =
  'https://raw.githubusercontent.com/ryouhiyou/kaoyan-study-app/main/public/packs/catalog.json';

function normCode(str) {
  return String(str || '').trim().replace(/\s+/g, ' ');
}

function withCacheBust(url) {
  const clean = String(url || '').trim();
  if (!clean) return clean;
  const sep = clean.includes('?') ? '&' : '?';
  return `${clean}${sep}_t=${Date.now()}`;
}

function defaultProgress() {
  return {
    activeTab: '',
    activeBigId: '',
    bigMode: 'read',
    blankLevel: 'easy',
    bigMastered: {},
    mcqFilter: 'all',
    mcqView: 'single',
    mcqIndex: 0,
    mcqShuffle: false,
    mcqOnlyUnanswered: false,
    mcqAnswers: {},
    wrongBook: {},
    fillFilter: 'all',
    fillResults: {},
  };
}

export function createQuizController({ db, esc, haptic, showToast, defaultQuizPack }) {
  let rootEl = null;
  let packs = [];
  let activePackRow = null;
  let prog = defaultProgress();
  let subpage = ''; // '' | 'packs'
  let maskRevealed = {};
  let shuffledOrder = null;
  let mockSession = null;
  let mockTimerId = null;
  let catalogState = { loading: false, items: null, error: '' };

  function stopMockTimer() {
    if (mockTimerId) {
      clearInterval(mockTimerId);
      mockTimerId = null;
    }
  }

  function resetView() {
    stopMockTimer();
    subpage = '';
  }

  function handleBack() {
    if (subpage === 'packs') {
      subpage = '';
      renderCurrent();
      return true;
    }
    if (mockSession) {
      stopMockTimer();
      mockSession = null;
      renderCurrent();
      return true;
    }
    return false;
  }

  function openPackManager() {
    subpage = 'packs';
    renderCurrent();
  }

  async function ensureLoaded() {
    packs = await db.getQuizPacks();
    let activeId = await db.getMeta('activeQuizPackId', '');
    activePackRow = packs.find((p) => p.id === activeId) || packs[0] || null;
    if (activePackRow && activePackRow.id !== activeId) {
      await db.setMeta('activeQuizPackId', activePackRow.id);
    }
    await loadPackProgress();
  }

  async function loadPackProgress() {
    if (!activePackRow) {
      prog = defaultProgress();
      return;
    }
    const saved = await db.getQuizProgress(activePackRow.id);
    prog = { ...defaultProgress(), ...(saved || {}) };
    const payload = activePackRow.payload;
    const tabs = getAvailableTabs(payload);
    if (!tabs.some((t) => t.id === prog.activeTab)) {
      prog.activeTab = tabs[0]?.id || 'mcq';
    }
    const bigs = payload.bigQuestions || [];
    if (bigs.length && !bigs.some((b) => b.id === prog.activeBigId)) {
      prog.activeBigId = bigs[0].id;
    }
    const mcqGroups = payload.pack?.mcqGroups || [];
    if (prog.mcqFilter === 'all' && mcqGroups.length) {
      prog.mcqFilter = mcqGroups[0].id;
    }
    const fillGroups = payload.pack?.fillGroups || [];
    if (prog.fillFilter === 'all' && fillGroups.length) {
      prog.fillFilter = fillGroups[0].id;
    }
  }

  async function persistProgress() {
    if (!activePackRow) return;
    await db.saveQuizProgress(activePackRow.id, prog);
  }

  function getAvailableTabs(payload) {
    if (!payload) return [];
    const list = [];
    if ((payload.bigQuestions || []).length) list.push({ id: 'big', label: '🔥 大题必背' });
    if ((payload.mcqs || []).length) list.push({ id: 'mcq', label: '📝 单选刷题' });
    if ((payload.fills || []).length) list.push({ id: 'fill', label: '🧩 程序填空' });
    if ((payload.mcqs || []).length || (payload.fills || []).length) {
      list.push({ id: 'mock', label: '⏱️ 模拟自测' });
    }
    if ((payload.cheatSheets || []).length) list.push({ id: 'cheat', label: '📌 考前速记' });
    return list;
  }

  async function fetchJsonRemote(url) {
    let resp;
    try {
      resp = await fetch(withCacheBust(url), { cache: 'no-store' });
    } catch (err) {
      throw new Error('网络请求失败或被跨域拦截，可改用本地 .json 导入');
    }
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} 下载失败`);
    }
    try {
      return await resp.json();
    } catch (err) {
      throw new Error('返回内容不是有效的 JSON 文件');
    }
  }

  async function installRemotePackUrl(url) {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) throw new Error('请输入有效的 .json 地址');
    const data = await fetchJsonRemote(cleanUrl);
    const id = await db.saveQuizPack(data, { sourceUrl: cleanUrl });
    await db.setMeta('activeQuizPackId', id);
    await ensureLoaded();
    return data;
  }

  async function render(containerEl) {
    rootEl = containerEl;
    await ensureLoaded();
    renderCurrent();
  }

  function renderCurrent() {
    if (!rootEl) return;
    if (subpage === 'packs') {
      renderPackManager();
      return;
    }
    if (!activePackRow) {
      renderEmptyState();
      return;
    }
    renderMainQuiz();
  }

  function renderEmptyState() {
    rootEl.innerHTML = `
      <div class="today-header">
        <div class="today-top-row">
          <div class="head-title" style="font-size:22px">题库扩展</div>
          <button class="postpone-trigger active" id="qOpenPacksBtn">📦 资料包管理</button>
        </div>
      </div>
      <div class="card" style="text-align:center;padding:28px 16px">
        <div style="font-weight:800;font-size:16px;margin-bottom:8px">当前还没有复习资料包</div>
        <div style="font-size:13px;color:var(--muted);margin-bottom:14px">你可以一键恢复内置《鸿蒙期末冲刺》或导入新的 .json 资料包</div>
        <div class="btn-row" style="justify-content:center">
          ${defaultQuizPack ? '<button class="btn-primary" id="qRestoreBuiltinBtn">恢复内置鸿蒙资料包</button>' : ''}
          <button class="btn-soft" id="qGoPacksBtn">导入 / 远程拉取资料包</button>
        </div>
      </div>
    `;
    document.getElementById('qOpenPacksBtn')?.addEventListener('click', () => {
      haptic();
      subpage = 'packs';
      renderCurrent();
    });
    document.getElementById('qGoPacksBtn')?.addEventListener('click', () => {
      haptic();
      subpage = 'packs';
      renderCurrent();
    });
    document.getElementById('qRestoreBuiltinBtn')?.addEventListener('click', async () => {
      haptic();
      await db.saveQuizPack(defaultQuizPack, { builtin: true });
      await db.setMeta('activeQuizPackId', defaultQuizPack.pack.id);
      await ensureLoaded();
      showToast('已恢复内置鸿蒙资料包');
      renderCurrent();
    });
  }

  function renderMainQuiz() {
    const payload = activePackRow.payload;
    const meta = payload.pack || {};
    const bigs = payload.bigQuestions || [];
    const mcqs = payload.mcqs || [];
    const fills = payload.fills || [];
    const tabs = getAvailableTabs(payload);

    const bigDone = bigs.filter((b) => prog.bigMastered[b.id]).length;
    const ansIds = Object.keys(prog.mcqAnswers);
    let okMcq = 0;
    ansIds.forEach((id) => {
      const q = mcqs.find((x) => x.id === id);
      if (q && prog.mcqAnswers[id] === q.ans) okMcq++;
    });
    const acc = ansIds.length ? Math.round((okMcq / ansIds.length) * 100) : 0;
    const wrongCnt = Object.keys(prog.wrongBook).filter((k) => prog.wrongBook[k]).length;

    const packSwitcher =
      packs.length > 1
        ? `<div class="quiz-hscroll" style="margin-bottom:10px">
            ${packs
              .map(
                (p) =>
                  `<button class="sub-pill${p.id === activePackRow.id ? ' active' : ''}" data-qpack-pick="${esc(p.id)}">${esc(p.short_name || p.name)}</button>`
              )
              .join('')}
          </div>`
        : '';

    rootEl.innerHTML = `
      ${packSwitcher}
      <div class="today-header" style="margin-bottom:10px">
        <div class="today-top-row">
          <div style="min-width:0">
            <div class="head-title" style="font-size:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(meta.name || activePackRow.name)}</div>
            <div class="head-sub" style="margin-top:2px">v${esc(meta.version || activePackRow.version)} · ${bigs.length ? `大题${bigs.length} · ` : ''}单选${mcqs.length}${fills.length ? ` · 填空${fills.length}组` : ''}</div>
          </div>
          <button class="postpone-trigger active" id="qOpenPacksBtn">📦 资料包</button>
        </div>
      </div>

      <div class="card" style="padding:12px 14px;margin-bottom:12px">
        <div class="stats-grid">
          ${
            bigs.length
              ? `<div><div class="stat-num" style="font-size:18px">${bigDone}/${bigs.length}</div><div class="stat-lbl">大题背熟</div></div>`
              : `<div><div class="stat-num" style="font-size:18px">${ansIds.length}</div><div class="stat-lbl">已刷单选</div></div>`
          }
          <div><div class="stat-num" style="font-size:18px">${acc}%</div><div class="stat-lbl">单选正确率</div></div>
          <div><div class="stat-num" style="font-size:18px;color:var(--red)">${wrongCnt}</div><div class="stat-lbl">错题待消</div></div>
        </div>
      </div>

      <div class="quiz-hscroll" style="margin-bottom:12px">
        ${tabs
          .map(
            (t) =>
              `<button class="choice-chip${prog.activeTab === t.id ? ' active' : ''}" data-qtab="${t.id}">${t.label}</button>`
          )
          .join('')}
      </div>

      <div id="quizBody"></div>
    `;

    rootEl.querySelectorAll('[data-qpack-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        haptic();
        stopMockTimer();
        mockSession = null;
        shuffledOrder = null;
        await db.setMeta('activeQuizPackId', btn.dataset.qpackPick);
        await ensureLoaded();
        renderCurrent();
      });
    });

    document.getElementById('qOpenPacksBtn')?.addEventListener('click', () => {
      haptic();
      stopMockTimer();
      subpage = 'packs';
      renderCurrent();
    });

    rootEl.querySelectorAll('[data-qtab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        haptic();
        if (prog.activeTab === 'mock' && btn.dataset.qtab !== 'mock') {
          stopMockTimer();
        }
        prog.activeTab = btn.dataset.qtab;
        await persistProgress();
        renderCurrent();
      });
    });

    const bodyEl = document.getElementById('quizBody');
    if (prog.activeTab === 'big') renderBigModule(bodyEl, payload);
    else if (prog.activeTab === 'mcq') renderMcqModule(bodyEl, payload);
    else if (prog.activeTab === 'fill') renderFillModule(bodyEl, payload);
    else if (prog.activeTab === 'mock') renderMockModule(bodyEl, payload);
    else if (prog.activeTab === 'cheat') renderCheatModule(bodyEl, payload);
  }

  // =========================================================================
  // MODULE 1: 大题必背
  // =========================================================================
  function renderBigModule(el, payload) {
    const bigs = payload.bigQuestions || [];
    const cur = bigs.find((b) => b.id === prog.activeBigId) || bigs[0];
    if (!cur) return;
    const isDone = !!prog.bigMastered[cur.id];
    const refs = payload.refBigQuestions || [];

    const bigPills = bigs
      .map((b, i) => {
        const active = b.id === cur.id;
        const done = !!prog.bigMastered[b.id];
        return `<button class="choice-chip${active ? ' active' : ''}" data-big-pick="${esc(b.id)}">${done ? '✅ ' : ''}大题${i + 1}</button>`;
      })
      .join('');

    const modes = [
      { id: 'read', label: '精读' },
      { id: 'blank', label: '挖空' },
      { id: 'mask', label: '遮罩' },
      { id: 'test', label: '自测' },
    ];

    let modeHtml = '';
    if (prog.bigMode === 'read') {
      modeHtml = (cur.blocks || [])
        .map(
          (blk) => `
        <div class="quiz-code-card">
          <div class="quiz-code-head">
            <span>${esc(blk.title)}</span>
          </div>
          ${blk.note ? `<div class="quiz-code-note">${esc(blk.note)}</div>` : ''}
          <pre class="quiz-code-pre">${esc((blk.lines || []).join('\n'))}</pre>
        </div>
      `
        )
        .join('');
    } else if (prog.bigMode === 'blank') {
      const lvl = prog.blankLevel === 'hard' && cur.blankTemplates?.hard ? 'hard' : 'easy';
      const tpl = cur.blankTemplates?.[lvl] || '';
      const rendered = esc(tpl).replace(/\{\{(\d+)\|([\s\S]*?)\}\}/g, (_, idx, ans) => {
        const w = Math.max(7, Math.min(28, ans.length + 2));
        return `<input type="text" data-qbig-blank="${idx}" style="width:${w}ch" class="quiz-blank-input" placeholder="空${Number(idx) + 1}" autocomplete="off" spellcheck="false" /><button type="button" class="quiz-peek-btn" data-qbig-peek="${idx}">?</button>`;
      });

      modeHtml = `
        <div class="btn-row" style="margin-top:0;margin-bottom:10px">
          <button class="choice-chip${lvl === 'easy' ? ' active' : ''}" data-qblank-lvl="easy">初级挖空</button>
          ${cur.blankTemplates?.hard ? `<button class="choice-chip${lvl === 'hard' ? ' active' : ''}" data-qblank-lvl="hard">进阶挖空</button>` : ''}
        </div>
        <div class="quiz-code-card">
          <pre class="quiz-code-pre" style="line-height:2">${rendered}</pre>
        </div>
        <div class="btn-row">
          <button class="btn-primary" id="qBigCheckBtn">核对填空</button>
          <button class="btn-soft" id="qBigFillBtn">填入答案</button>
          <button class="btn-soft" id="qBigClearBtn">清空</button>
        </div>
        <div id="qBigBlankMsg" style="font-size:12.5px;color:var(--muted);margin-top:8px">点右侧 ? 可单独偷看某一空</div>
      `;
    } else if (prog.bigMode === 'mask') {
      modeHtml = `
        <div class="btn-row" style="margin-top:0;margin-bottom:10px">
          <button class="btn-soft" id="qMaskHideAll">全部遮罩</button>
          <button class="btn-soft" id="qMaskShowAll">全部揭开</button>
        </div>
        ${(cur.blocks || [])
          .map((blk, i) => {
            const key = `${cur.id}-${i}`;
            const rev = !!maskRevealed[key];
            return `
            <div class="quiz-code-card" data-qmask-key="${key}" style="cursor:pointer">
              <div class="quiz-code-head">
                <span>${esc(blk.title)}</span>
                <span style="color:var(--primary);font-size:12px">${rev ? '点击遮罩' : '点击揭开'}</span>
              </div>
              <pre class="quiz-code-pre ${rev ? '' : 'quiz-mask-hidden'}">${esc((blk.lines || []).join('\n'))}</pre>
            </div>
          `;
          })
          .join('')}
      `;
    } else if (prog.bigMode === 'test') {
      modeHtml = `
        <textarea id="qBigFreeInput" class="backup-box" style="min-height:200px;font-size:12.5px" placeholder="在这里从头默写完整代码，支持 5 分采分点自动评分..."></textarea>
        <div class="btn-row">
          <button class="btn-primary" id="qBigGradeBtn">智能采分点评分</button>
          <button class="btn-soft" id="qBigShowRefBtn">查看标准代码</button>
        </div>
        <div id="qBigGradeOut" style="display:none;margin-top:10px"></div>
      `;
    }

    el.innerHTML = `
      <div class="quiz-hscroll" style="margin-bottom:10px">${bigPills}</div>

      <div class="card">
        <div class="card-head">
          <span class="tag tag-vid">${esc(cur.tag || '必背大题')}</span>
          <button class="feel-btn${isDone ? ' sel-easy' : ''}" id="qBigMasterBtn">${isDone ? '✅ 已背熟' : '⬜ 标记背熟'}</button>
        </div>
        <div style="font-weight:800;font-size:16px;margin-bottom:6px">${esc(cur.title)}</div>
        <div style="font-size:13px;color:var(--muted);line-height:1.55;margin-bottom:10px">${esc(cur.requirement)}</div>

        ${
          cur.mnemonic
            ? `<div class="archetype-box">
                <div style="font-size:12px;font-weight:800;color:var(--primary);margin-bottom:4px">💡 一句话口诀</div>
                <div style="font-size:13.5px;font-weight:700">${esc(cur.mnemonic)}</div>
              </div>`
            : ''
        }

        ${
          (cur.rubric || []).length
            ? `<div class="archetype-box">
                <div style="font-size:12px;font-weight:800;color:var(--primary);margin-bottom:4px">🎯 采分点清单</div>
                <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6">
                  ${cur.rubric.map((r) => `<li>${esc(r.label)}</li>`).join('')}
                </ul>
              </div>`
            : ''
        }

        <div class="seg-control" style="grid-template-columns:repeat(4,1fr);margin:12px 0">
          ${modes
            .map(
              (m) =>
                `<button class="seg-btn${prog.bigMode === m.id ? ' active' : ''}" data-qbig-mode="${m.id}">${m.label}</button>`
            )
            .join('')}
        </div>

        ${modeHtml}
      </div>

      ${
        refs.length
          ? `<details class="card" style="padding:14px 16px">
              <summary style="font-weight:800;font-size:14px;cursor:pointer">📚 拓展参考：B卷 ${refs.length} 道编程题代码</summary>
              <div style="margin-top:12px">
                ${refs
                  .map(
                    (r) => `
                  <div class="quiz-code-card">
                    <div class="quiz-code-head"><span>${esc(r.title)}</span></div>
                    <pre class="quiz-code-pre">${esc(r.code)}</pre>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </details>`
          : ''
      }
    `;

    el.querySelectorAll('[data-big-pick]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        prog.activeBigId = b.dataset.bigPick;
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qbig-mode]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        prog.bigMode = b.dataset.qbigMode;
        await persistProgress();
        renderCurrent();
      });
    });

    document.getElementById('qBigMasterBtn')?.addEventListener('click', async () => {
      haptic();
      prog.bigMastered[cur.id] = !prog.bigMastered[cur.id];
      await persistProgress();
      renderCurrent();
    });

    if (prog.bigMode === 'blank') {
      const lvl = prog.blankLevel === 'hard' && cur.blankTemplates?.hard ? 'hard' : 'easy';
      const tpl = cur.blankTemplates?.[lvl] || '';
      const expectedMap = {};
      tpl.replace(/\{\{(\d+)\|([\s\S]*?)\}\}/g, (_, i, ans) => {
        expectedMap[Number(i)] = ans;
        return '';
      });

      el.querySelectorAll('[data-qblank-lvl]').forEach((b) => {
        b.addEventListener('click', async () => {
          haptic();
          prog.blankLevel = b.dataset.qblankLvl;
          await persistProgress();
          renderCurrent();
        });
      });

      el.querySelectorAll('[data-qbig-peek]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.qbigPeek);
          const inp = el.querySelector(`[data-qbig-blank="${i}"]`);
          if (inp) {
            inp.value = expectedMap[i] || '';
            inp.classList.remove('err');
            inp.classList.add('ok');
          }
        });
      });

      document.getElementById('qBigCheckBtn')?.addEventListener('click', () => {
        haptic();
        const alts = (cur.blankAlts && cur.blankAlts[lvl]) || {};
        let total = 0;
        let ok = 0;
        el.querySelectorAll('[data-qbig-blank]').forEach((inp) => {
          total++;
          const i = Number(inp.dataset.qbigBlank);
          const candidates = [expectedMap[i], ...(alts[i] || [])].map(normCode);
          const match = candidates.includes(normCode(inp.value));
          inp.classList.remove('ok', 'err');
          inp.classList.add(match ? 'ok' : 'err');
          if (match) ok++;
        });
        const msg = document.getElementById('qBigBlankMsg');
        if (msg) {
          msg.innerHTML = `<b style="color:${ok === total ? 'var(--green)' : 'var(--amber)'}">本次核对：${ok} / ${total} 空正确</b>`;
        }
      });

      document.getElementById('qBigFillBtn')?.addEventListener('click', () => {
        el.querySelectorAll('[data-qbig-blank]').forEach((inp) => {
          const i = Number(inp.dataset.qbigBlank);
          inp.value = expectedMap[i] || '';
          inp.classList.remove('err');
          inp.classList.add('ok');
        });
      });

      document.getElementById('qBigClearBtn')?.addEventListener('click', () => {
        el.querySelectorAll('[data-qbig-blank]').forEach((inp) => {
          inp.value = '';
          inp.classList.remove('ok', 'err');
        });
      });
    }

    if (prog.bigMode === 'mask') {
      el.querySelectorAll('[data-qmask-key]').forEach((box) => {
        box.addEventListener('click', () => {
          haptic();
          const k = box.dataset.qmaskKey;
          maskRevealed[k] = !maskRevealed[k];
          renderCurrent();
        });
      });
      document.getElementById('qMaskHideAll')?.addEventListener('click', () => {
        (cur.blocks || []).forEach((_, i) => {
          maskRevealed[`${cur.id}-${i}`] = false;
        });
        renderCurrent();
      });
      document.getElementById('qMaskShowAll')?.addEventListener('click', () => {
        (cur.blocks || []).forEach((_, i) => {
          maskRevealed[`${cur.id}-${i}`] = true;
        });
        renderCurrent();
      });
    }

    if (prog.bigMode === 'test') {
      document.getElementById('qBigGradeBtn')?.addEventListener('click', () => {
        haptic();
        const text = document.getElementById('qBigFreeInput')?.value || '';
        const rubric = cur.rubric || [];
        let score = 0;
        let maxScore = 0;
        const itemsHtml = rubric
          .map((r) => {
            const pts = Number(r.pts || 1);
            maxScore += pts;
            const patterns = (r.patterns || []).map((p) => (p instanceof RegExp ? p : new RegExp(p, 'i')));
            const hit = patterns.every((rx) => rx.test(text));
            if (hit) score += pts;
            return `<div style="font-size:12.5px;margin-top:4px;color:${hit ? 'var(--green)' : 'var(--red)'}">${hit ? '✅' : '❌'} ${esc(r.label)} (${hit ? pts : 0}/${pts}分)</div>`;
          })
          .join('');
        const out = document.getElementById('qBigGradeOut');
        if (out) {
          out.style.display = 'block';
          out.innerHTML = `<div class="archetype-box"><div style="font-weight:800;font-size:14px">预估得分：${score} / ${maxScore} 分</div>${itemsHtml}</div>`;
        }
      });

      document.getElementById('qBigShowRefBtn')?.addEventListener('click', () => {
        const out = document.getElementById('qBigGradeOut');
        const fullCode = (cur.blocks || []).map((b) => (b.lines || []).join('\n')).join('\n');
        if (out) {
          out.style.display = 'block';
          out.innerHTML = `<div class="quiz-code-card"><div class="quiz-code-head"><span>标准参考代码</span></div><pre class="quiz-code-pre">${esc(fullCode)}</pre></div>`;
        }
      });
    }
  }

  // =========================================================================
  // MODULE 2: 单选刷题
  // =========================================================================
  function getFilteredMcqs(payload) {
    const mcqs = payload.mcqs || [];
    let list = mcqs.filter((q) => {
      if (prog.mcqFilter === 'missed') return !!q.userMissed;
      if (prog.mcqFilter === 'wrong') return !!prog.wrongBook[q.id];
      if (prog.mcqFilter === 'all') return true;
      return q.source === prog.mcqFilter;
    });
    if (prog.mcqOnlyUnanswered) {
      list = list.filter((q) => !prog.mcqAnswers[q.id]);
    }
    if (prog.mcqShuffle) {
      if (!shuffledOrder) {
        shuffledOrder = list.map((q) => q.id).sort(() => Math.random() - 0.5);
      }
      const map = new Map(list.map((q) => [q.id, q]));
      list = shuffledOrder.map((id) => map.get(id)).filter(Boolean);
    }
    return list;
  }

  function renderMcqCardHtml(q, idxInList, groupsMap) {
    const userAns = prog.mcqAnswers[q.id];
    const showRes = prog.mcqView === 'recite' || !!userAns;
    const letters = ['A', 'B', 'C', 'D'];
    const inWrong = !!prog.wrongBook[q.id];
    const groupName = groupsMap.get(q.source) || q.source || '题库';

    return `
      <div class="card" style="margin-bottom:12px">
        <div class="card-head" style="flex-wrap:wrap;gap:6px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="tag tag-vid">#${idxInList + 1} · ${esc(groupName)}${q.num ? ` 第${q.num}题` : ''}</span>
            ${q.userMissed ? '<span class="tag tag-catch">⚠️ 原卷易错</span>' : ''}
            ${inWrong ? '<span class="tag" style="background:var(--red-soft);color:var(--red)">❌ 错题本</span>' : ''}
          </div>
          ${inWrong ? `<button class="mistake-del" data-qremove-wrong="${esc(q.id)}">移出错题本</button>` : ''}
        </div>
        <div style="font-weight:700;font-size:15px;line-height:1.55;margin-bottom:12px">${esc(q.q)}</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${(q.opts || [])
            .map((opt, oi) => {
              const l = letters[oi];
              let cls = 'quiz-opt-btn';
              if (showRes) {
                if (l === q.ans) cls += ' is-ok';
                else if (userAns === l && l !== q.ans) cls += ' is-err';
              }
              return `<button type="button" class="${cls}" data-qchoose="${esc(q.id)}" data-qletter="${l}"><b>${l}.</b> <span>${esc(opt)}</span></button>`;
            })
            .join('')}
        </div>
        ${
          showRes
            ? `<div class="flash-ans-box" style="margin-top:12px;font-size:13px">
                <div><b>答案：</b><span style="color:var(--green);font-weight:800">${esc(q.ans)}</span>${
                userAns
                  ? userAns === q.ans
                    ? ' <span style="color:var(--green)">（做对了）</span>'
                    : ` <span style="color:var(--red)">（选了 ${esc(userAns)}，已加错题本）</span>`
                  : ''
              }</div>
                <div style="color:var(--muted);margin-top:4px">${esc(q.explain || '')}</div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderMcqModule(el, payload) {
    const mcqs = payload.mcqs || [];
    const groups = payload.pack?.mcqGroups || [];
    const groupsMap = new Map(groups.map((g) => [g.id, g.label]));
    const hasMissed = mcqs.some((q) => q.userMissed);
    const wrongCnt = Object.keys(prog.wrongBook).filter((k) => prog.wrongBook[k]).length;

    const filterChips = [
      ...groups.map((g) => ({
        id: g.id,
        label: `${g.label}(${mcqs.filter((q) => q.source === g.id).length})`,
      })),
      ...(hasMissed ? [{ id: 'missed', label: `⚠️ 易错(${mcqs.filter((q) => q.userMissed).length})` }] : []),
      { id: 'wrong', label: `❌ 错题(${wrongCnt})` },
      { id: 'all', label: `全部(${mcqs.length})` },
    ];

    const list = getFilteredMcqs(payload);
    if (prog.mcqIndex >= list.length) prog.mcqIndex = Math.max(0, list.length - 1);

    let listHtml = '';
    if (!list.length) {
      listHtml = `<div class="card" style="text-align:center;padding:24px;color:var(--muted)">当前筛选条件下暂无题目</div>`;
    } else if (prog.mcqView === 'single') {
      listHtml = `
        ${renderMcqCardHtml(list[prog.mcqIndex], prog.mcqIndex, groupsMap)}
        <div class="card" style="padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px">
          <button class="btn-soft" id="qMcqPrev" ${prog.mcqIndex <= 0 ? 'disabled style="opacity:0.4"' : ''}>‹ 上一题</button>
          <span style="font-size:13px;font-weight:700;color:var(--muted)">${prog.mcqIndex + 1} / ${list.length}</span>
          <button class="btn-primary" id="qMcqNext" ${prog.mcqIndex >= list.length - 1 ? 'disabled style="opacity:0.4"' : ''}>下一题 ›</button>
        </div>
      `;
    } else {
      listHtml = list.map((q, i) => renderMcqCardHtml(q, i, groupsMap)).join('');
    }

    el.innerHTML = `
      <div class="card" style="padding:12px 14px;margin-bottom:12px">
        <div class="quiz-hscroll" style="margin-bottom:10px">
          ${filterChips
            .map(
              (f) =>
                `<button class="choice-chip${prog.mcqFilter === f.id ? ' active' : ''}" data-qmcq-filter="${esc(f.id)}">${esc(f.label)}</button>`
            )
            .join('')}
        </div>
        <div class="seg-control seg-3" style="margin-bottom:10px">
          <button class="seg-btn${prog.mcqView === 'single' ? ' active' : ''}" data-qmcq-view="single">逐题</button>
          <button class="seg-btn${prog.mcqView === 'list' ? ' active' : ''}" data-qmcq-view="list">列表</button>
          <button class="seg-btn${prog.mcqView === 'recite' ? ' active' : ''}" data-qmcq-view="recite">背题</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12.5px">
          <div style="display:flex;gap:12px">
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" id="qMcqShuffle" ${prog.mcqShuffle ? 'checked' : ''}> 乱序</label>
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" id="qMcqUnans" ${prog.mcqOnlyUnanswered ? 'checked' : ''}> 仅未做</label>
          </div>
          <button class="mistake-del" id="qMcqResetBtn">重置做题记录</button>
        </div>
      </div>
      ${listHtml}
    `;

    el.querySelectorAll('[data-qmcq-filter]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        prog.mcqFilter = b.dataset.qmcqFilter;
        prog.mcqIndex = 0;
        shuffledOrder = null;
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qmcq-view]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        prog.mcqView = b.dataset.qmcqView;
        await persistProgress();
        renderCurrent();
      });
    });

    document.getElementById('qMcqShuffle')?.addEventListener('change', async (e) => {
      prog.mcqShuffle = e.target.checked;
      shuffledOrder = null;
      prog.mcqIndex = 0;
      await persistProgress();
      renderCurrent();
    });

    document.getElementById('qMcqUnans')?.addEventListener('change', async (e) => {
      prog.mcqOnlyUnanswered = e.target.checked;
      prog.mcqIndex = 0;
      await persistProgress();
      renderCurrent();
    });

    document.getElementById('qMcqResetBtn')?.addEventListener('click', async () => {
      haptic();
      prog.mcqAnswers = {};
      prog.mcqIndex = 0;
      await persistProgress();
      showToast('已重置本题库单选作答记录');
      renderCurrent();
    });

    el.querySelectorAll('[data-qchoose]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const id = b.dataset.qchoose;
        const letter = b.dataset.qletter;
        const q = mcqs.find((x) => x.id === id);
        if (!q) return;
        prog.mcqAnswers[id] = letter;
        if (letter !== q.ans) prog.wrongBook[id] = true;
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qremove-wrong]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        delete prog.wrongBook[b.dataset.qremoveWrong];
        await persistProgress();
        renderCurrent();
      });
    });

    document.getElementById('qMcqPrev')?.addEventListener('click', async () => {
      if (prog.mcqIndex > 0) {
        haptic();
        prog.mcqIndex--;
        await persistProgress();
        renderCurrent();
      }
    });

    document.getElementById('qMcqNext')?.addEventListener('click', async () => {
      if (prog.mcqIndex < list.length - 1) {
        haptic();
        prog.mcqIndex++;
        await persistProgress();
        renderCurrent();
      }
    });
  }

  // =========================================================================
  // MODULE 3: 程序填空
  // =========================================================================
  function renderFillModule(el, payload) {
    const fills = payload.fills || [];
    const groups = payload.pack?.fillGroups || [];
    const filterChips = [
      ...groups.map((g) => ({
        id: g.id,
        label: `${g.label}(${fills.filter((x) => x.source === g.id).length})`,
      })),
      { id: 'all', label: `全部(${fills.length})` },
    ];
    const shown = fills.filter((g) => prog.fillFilter === 'all' || g.source === prog.fillFilter);

    el.innerHTML = `
      <div class="quiz-hscroll" style="margin-bottom:12px">
        ${filterChips
          .map(
            (f) =>
              `<button class="choice-chip${prog.fillFilter === f.id ? ' active' : ''}" data-qfill-filter="${esc(f.id)}">${esc(f.label)}</button>`
          )
          .join('')}
      </div>
      ${shown
        .map((g) => {
          const res = prog.fillResults[g.id] || { checked: false, inputs: [] };
          const codeHtml = esc(g.code).replace(/\{\{(\d+)\}\}/g, (_, iStr) => {
            const i = Number(iStr);
            const val = res.inputs[i] || '';
            const b = g.blanks[i] || { answers: [] };
            const w = Math.max(7, Math.min(24, (b.answers[0]?.length || 8) + 2));
            let cls = 'quiz-blank-input';
            if (res.checked) {
              const ok = b.answers.some((a) => normCode(a) === normCode(val));
              cls += ok ? ' ok' : ' err';
            }
            return `<input type="text" data-qfill-g="${esc(g.id)}" data-qfill-i="${i}" value="${esc(val)}" style="width:${w}ch" class="${cls}" placeholder="空${i + 1}" autocomplete="off" spellcheck="false" />`;
          });
          const okCount = res.checked
            ? g.blanks.filter((b, i) => b.answers.some((a) => normCode(a) === normCode(res.inputs[i] || ''))).length
            : 0;

          return `
          <div class="card">
            <div class="card-head">
              <span style="font-weight:800;font-size:14px">${esc(g.title)}</span>
              ${res.checked ? `<span class="tag ${okCount === g.blanks.length ? 'tag-hw' : 'tag-catch'}">${okCount}/${g.blanks.length}</span>` : ''}
            </div>
            <div class="quiz-code-card" style="margin-bottom:10px">
              <pre class="quiz-code-pre" style="line-height:2">${codeHtml}</pre>
            </div>
            <div class="btn-row" style="margin-top:0">
              <button class="btn-primary" style="padding:7px 12px;font-size:12.5px" data-qfill-check="${esc(g.id)}">核对</button>
              <button class="btn-soft" style="padding:7px 11px;font-size:12.5px" data-qfill-hint="${esc(g.id)}">提示</button>
              <button class="btn-soft" style="padding:7px 11px;font-size:12.5px" data-qfill-reveal="${esc(g.id)}">标准答案</button>
              <button class="btn-soft" style="padding:7px 11px;font-size:12.5px" data-qfill-reset="${esc(g.id)}">清空</button>
            </div>
            <div id="qfill-msg-${esc(g.id)}" style="margin-top:8px;font-size:12.5px;color:var(--muted);${res.checked ? '' : 'display:none'}">
              <div><b>答案：</b>${g.blanks.map((b, i) => `<code>${i + 1}. ${esc(b.answers[0] || '')}</code>`).join(' ')}</div>
              ${g.explain ? `<div style="margin-top:4px">${esc(g.explain)}</div>` : ''}
            </div>
          </div>
        `;
        })
        .join('')}
    `;

    el.querySelectorAll('[data-qfill-filter]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        prog.fillFilter = b.dataset.qfillFilter;
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qfill-g]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const gid = inp.dataset.qfillG;
        const idx = Number(inp.dataset.qfillI);
        if (!prog.fillResults[gid]) prog.fillResults[gid] = { checked: false, inputs: [] };
        prog.fillResults[gid].inputs[idx] = inp.value;
        persistProgress();
      });
    });

    el.querySelectorAll('[data-qfill-check]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const gid = b.dataset.qfillCheck;
        const g = fills.find((x) => x.id === gid);
        if (!g) return;
        const inputs = g.blanks.map((_, i) => {
          const inp = el.querySelector(`[data-qfill-g="${gid}"][data-qfill-i="${i}"]`);
          return inp ? inp.value : '';
        });
        prog.fillResults[gid] = { checked: true, inputs };
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qfill-hint]').forEach((b) => {
      b.addEventListener('click', () => {
        const gid = b.dataset.qfillHint;
        const g = fills.find((x) => x.id === gid);
        const box = document.getElementById(`qfill-msg-${gid}`);
        if (g && box) {
          box.style.display = 'block';
          box.innerHTML = `<b style="color:var(--primary)">提示：</b>${g.blanks.map((x, i) => `空${i + 1}: ${esc(x.hint || '')}`).join(' ｜ ')}`;
        }
      });
    });

    el.querySelectorAll('[data-qfill-reveal]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const gid = b.dataset.qfillReveal;
        const g = fills.find((x) => x.id === gid);
        if (!g) return;
        prog.fillResults[gid] = { checked: true, inputs: g.blanks.map((x) => x.answers[0] || '') };
        await persistProgress();
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qfill-reset]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        delete prog.fillResults[b.dataset.qfillReset];
        await persistProgress();
        renderCurrent();
      });
    });
  }

  // =========================================================================
  // MODULE 4: 模拟自测
  // =========================================================================
  function startMock(preset, payload) {
    stopMockTimer();
    const mcqs = payload.mcqs || [];
    const fills = payload.fills || [];
    let pool = mcqs;
    if (preset === 'missed') {
      const m = mcqs.filter((q) => q.userMissed || prog.wrongBook[q.id]);
      if (m.length) pool = m;
    } else if (preset === 'orig') {
      const orig = mcqs.filter((q) => q.source === 'A' || q.source === 'B');
      if (orig.length) pool = orig;
    }

    const pickedMcqs = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(20, pool.length));
    const fillPool = preset === 'orig' ? fills.filter((g) => g.source !== 'E') : fills;
    const pickedFills = [...(fillPool.length ? fillPool : fills)]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(3, fills.length));

    mockSession = {
      preset,
      mcqs: pickedMcqs,
      fills: pickedFills,
      mcqChoice: {},
      fillChoice: {},
      submitted: false,
      secondsLeft: 20 * 60,
    };

    mockTimerId = setInterval(() => {
      if (!mockSession || mockSession.submitted) return;
      mockSession.secondsLeft--;
      const tEl = document.getElementById('qMockTimer');
      if (tEl) {
        const m = String(Math.floor(mockSession.secondsLeft / 60)).padStart(2, '0');
        const s = String(mockSession.secondsLeft % 60).padStart(2, '0');
        tEl.textContent = `${m}:${s}`;
      }
      if (mockSession.secondsLeft <= 0) {
        submitMock();
      }
    }, 1000);

    renderCurrent();
  }

  async function submitMock() {
    if (!mockSession) return;
    stopMockTimer();
    mockSession.submitted = true;
    mockSession.mcqs.forEach((q) => {
      const c = mockSession.mcqChoice[q.id];
      if (c && c !== q.ans) prog.wrongBook[q.id] = true;
    });
    await persistProgress();
    renderCurrent();
  }

  function renderMockModule(el, payload) {
    if (!mockSession) {
      el.innerHTML = `
        <div class="card">
          <div style="font-weight:800;font-size:16px;margin-bottom:6px">⏱️ 模拟组卷限时自测</div>
          <div style="font-size:13px;color:var(--muted);margin-bottom:12px">随机抽最多 20 道单选 + 3 组程序填空，限时 20 分钟。交卷自动批改，错题同步进错题本。</div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <button class="btn-primary" data-qmock-start="orig">📄 原题冲刺抽测</button>
            <button class="btn-soft" data-qmock-start="all">🔥 综合随机抽测（含拓展）</button>
            <button class="btn-soft" data-qmock-start="missed">⚠️ 易错题与错题本专测</button>
          </div>
        </div>
      `;
      el.querySelectorAll('[data-qmock-start]').forEach((b) => {
        b.addEventListener('click', () => {
          haptic();
          startMock(b.dataset.qmockStart, payload);
        });
      });
      return;
    }

    const m = String(Math.floor(mockSession.secondsLeft / 60)).padStart(2, '0');
    const s = String(mockSession.secondsLeft % 60).padStart(2, '0');
    const letters = ['A', 'B', 'C', 'D'];

    let summaryHtml = '';
    if (mockSession.submitted) {
      let mcqOk = 0;
      mockSession.mcqs.forEach((q) => {
        if (mockSession.mcqChoice[q.id] === q.ans) mcqOk++;
      });
      let fillOk = 0;
      let fillTotal = 0;
      mockSession.fills.forEach((g) => {
        g.blanks.forEach((b, i) => {
          fillTotal++;
          const val = (mockSession.fillChoice[g.id] || [])[i] || '';
          if (b.answers.some((a) => normCode(a) === normCode(val))) fillOk++;
        });
      });
      const total = mockSession.mcqs.length + fillTotal;
      const got = mcqOk + fillOk;
      summaryHtml = `
        <div class="card" style="border:1.5px solid var(--primary)">
          <div style="font-weight:800;font-size:16px">成绩：${got} / ${total} 分 (${total ? Math.round((got / total) * 100) : 0}%)</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:4px">单选 ${mcqOk}/${mockSession.mcqs.length} 题 · 填空 ${fillOk}/${fillTotal} 空（错题已入错题本）</div>
          <div class="btn-row">
            <button class="btn-primary" id="qMockAgainBtn">再抽一套</button>
            <button class="btn-soft" id="qMockExitBtn">返回</button>
          </div>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="card" style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span style="font-weight:800;font-size:13.5px">⏱️ 剩余 <span id="qMockTimer">${m}:${s}</span></span>
        <div style="display:flex;gap:8px">
          ${!mockSession.submitted ? '<button class="btn-primary" style="padding:7px 12px;font-size:12.5px" id="qMockSubmitBtn">交卷</button>' : ''}
          <button class="btn-soft" style="padding:7px 12px;font-size:12.5px" id="qMockQuitBtn">退出</button>
        </div>
      </div>

      ${summaryHtml}

      ${mockSession.mcqs
        .map((q, idx) => {
          const chosen = mockSession.mcqChoice[q.id];
          return `
          <div class="card">
            <div style="font-weight:700;font-size:14.5px;margin-bottom:10px">${idx + 1}. ${esc(q.q)}</div>
            <div style="display:flex;flex-direction:column;gap:7px">
              ${(q.opts || [])
                .map((opt, oi) => {
                  const l = letters[oi];
                  let cls = 'quiz-opt-btn';
                  if (!mockSession.submitted && chosen === l) cls += ' is-sel';
                  if (mockSession.submitted) {
                    if (l === q.ans) cls += ' is-ok';
                    else if (chosen === l) cls += ' is-err';
                  }
                  return `<button type="button" class="${cls}" ${mockSession.submitted ? 'disabled' : ''} data-qmm="${esc(q.id)}" data-qml="${l}"><b>${l}.</b> <span>${esc(opt)}</span></button>`;
                })
                .join('')}
            </div>
            ${mockSession.submitted ? `<div class="flash-sub">答案：<b style="color:var(--green)">${esc(q.ans)}</b> ｜ ${esc(q.explain || '')}</div>` : ''}
          </div>
        `;
        })
        .join('')}

      ${mockSession.fills
        .map((g, gi) => {
          const arr = mockSession.fillChoice[g.id] || [];
          const codeHtml = esc(g.code).replace(/\{\{(\d+)\}\}/g, (_, iStr) => {
            const i = Number(iStr);
            const val = arr[i] || '';
            const b = g.blanks[i] || { answers: [] };
            let cls = 'quiz-blank-input';
            if (mockSession.submitted) {
              const ok = b.answers.some((a) => normCode(a) === normCode(val));
              cls += ok ? ' ok' : ' err';
            }
            return `<input type="text" data-qmf="${esc(g.id)}" data-qmfi="${i}" value="${esc(val)}" ${mockSession.submitted ? 'disabled' : ''} class="${cls}" style="width:12ch" placeholder="空${i + 1}" />`;
          });
          return `
          <div class="card">
            <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">填空 ${gi + 1}. ${esc(g.title)}</div>
            <div class="quiz-code-card"><pre class="quiz-code-pre" style="line-height:2">${codeHtml}</pre></div>
            ${mockSession.submitted ? `<div class="flash-sub">答案：${g.blanks.map((b, i) => `<code>${i + 1}. ${esc(b.answers[0] || '')}</code>`).join(' ')}</div>` : ''}
          </div>
        `;
        })
        .join('')}
    `;

    el.querySelectorAll('[data-qmm]').forEach((b) => {
      b.addEventListener('click', () => {
        if (mockSession.submitted) return;
        haptic();
        mockSession.mcqChoice[b.dataset.qmm] = b.dataset.qml;
        renderCurrent();
      });
    });

    el.querySelectorAll('[data-qmf]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const gid = inp.dataset.qmf;
        const i = Number(inp.dataset.qmfi);
        if (!mockSession.fillChoice[gid]) mockSession.fillChoice[gid] = [];
        mockSession.fillChoice[gid][i] = inp.value;
      });
    });

    document.getElementById('qMockSubmitBtn')?.addEventListener('click', () => {
      haptic();
      submitMock();
    });
    document.getElementById('qMockAgainBtn')?.addEventListener('click', () => {
      haptic();
      startMock(mockSession.preset, payload);
    });
    document.getElementById('qMockExitBtn')?.addEventListener('click', () => {
      stopMockTimer();
      mockSession = null;
      renderCurrent();
    });
    document.getElementById('qMockQuitBtn')?.addEventListener('click', () => {
      stopMockTimer();
      mockSession = null;
      renderCurrent();
    });
  }

  // =========================================================================
  // MODULE 5: 考前速记表
  // =========================================================================
  function renderCheatModule(el, payload) {
    const sheets = payload.cheatSheets || [];
    el.innerHTML = sheets
      .map(
        (sec) => `
      <div class="card">
        <div style="font-weight:800;font-size:14.5px;margin-bottom:10px">${esc(sec.title)}</div>
        <div style="overflow-x:auto;-webkit-overflow-scrolling:touch">
          <table class="quiz-table">
            <thead>
              <tr>${(sec.cols || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${(sec.rows || [])
                .map(
                  (r) =>
                    `<tr>${r.map((cell, ci) => `<td class="${ci === 0 ? 'quiz-table-key' : ''}">${esc(cell)}</td>`).join('')}</tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
      )
      .join('');
  }

  // =========================================================================
  // SUBPAGE: 资料包管理与远程更新
  // =========================================================================
  async function renderPackManager() {
    const savedCatalogUrl = (await db.getMeta('quizCatalogUrl', DEFAULT_CATALOG_URL)) || DEFAULT_CATALOG_URL;

    const installedHtml = packs.length
      ? packs
          .map((p) => {
            const isCur = activePackRow && p.id === activePackRow.id;
            const mcqs = (p.payload.mcqs || []).length;
            const bigs = (p.payload.bigQuestions || []).length;
            const fills = (p.payload.fills || []).length;
            return `
            <div class="card" style="${isCur ? 'border:1.5px solid var(--primary)' : ''}">
              <div class="card-head">
                <div>
                  <div style="font-weight:800;font-size:15px">${esc(p.name)} ${isCur ? '<span class="done-badge">当前使用</span>' : ''}</div>
                  <div style="font-size:12px;color:var(--muted)">v${esc(p.version)} · 大题${bigs} / 单选${mcqs} / 填空${fills}组</div>
                </div>
              </div>
              ${p.description ? `<div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">${esc(p.description)}</div>` : ''}
              <div class="btn-row" style="margin-top:4px">
                ${!isCur ? `<button class="btn-primary" style="padding:7px 12px;font-size:12.5px" data-qpack-use="${esc(p.id)}">切换使用</button>` : ''}
                ${p.source_url ? `<button class="btn-soft" style="padding:7px 12px;font-size:12.5px" data-qpack-update="${esc(p.id)}">🔄 远程更新</button>` : ''}
                <button class="btn-soft" style="padding:7px 12px;font-size:12.5px" data-qpack-export="${esc(p.id)}">导出 .json</button>
                <button class="btn-danger" style="padding:7px 12px;font-size:12.5px" data-qpack-del="${esc(p.id)}">删除</button>
              </div>
            </div>
          `;
          })
          .join('')
      : '<div class="card" style="color:var(--muted);text-align:center">暂无已安装的资料包</div>';

    let catalogHtml = '';
    if (catalogState.loading) {
      catalogHtml = '<div style="font-size:12.5px;color:var(--muted);margin-top:8px">正在拉取远程目录…</div>';
    } else if (catalogState.error) {
      catalogHtml = `<div style="font-size:12.5px;color:var(--red);margin-top:8px">${esc(catalogState.error)}</div>`;
    } else if (Array.isArray(catalogState.items)) {
      catalogHtml = catalogState.items.length
        ? catalogState.items
            .map((item) => {
              const local = packs.find((x) => x.id === item.id);
              const btnLabel = !local
                ? '⬇️ 安装'
                : local.version !== item.version
                  ? `🔄 更新至 v${item.version}`
                  : '重新拉取覆盖';
              return `
              <div class="mistake-item">
                <div class="mistake-top">
                  <b>${esc(item.name)} <span style="font-size:12px;color:var(--muted)">v${esc(item.version || '1.0.0')}</span></b>
                  <button class="btn-primary" style="padding:5px 10px;font-size:12px" data-qcat-install="${esc(item.url)}">${btnLabel}</button>
                </div>
                <div style="font-size:12px;color:var(--muted)">${esc(item.description || '')}</div>
              </div>
            `;
            })
            .join('')
        : '<div style="font-size:12.5px;color:var(--muted);margin-top:8px">远程目录为空</div>';
    }

    rootEl.innerHTML = `
      <div class="subpage-bar">
        <button class="back-btn" id="qPackBackBtn">‹ 返回</button>
        <div class="subpage-title">资料包管理与远程更新</div>
      </div>

      <div style="font-size:12.5px;font-weight:700;color:var(--muted);margin:0 0 8px 4px">已安装资料包（更新会保留你的错题本与进度）</div>
      ${installedHtml}

      <div class="card">
        <div style="font-weight:800;font-size:14.5px;margin-bottom:6px">🌐 方式 1：远程资料目录拉取</div>
        <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">以后新增其他科目的 .json，只需上传到 GitHub 或服务器，点刷新即可一键安装或更新。</div>
        <input class="text-input" id="qCatalogUrlInput" value="${esc(savedCatalogUrl)}" placeholder="输入 catalog.json 目录地址">
        <div class="btn-row">
          <button class="btn-primary" id="qFetchCatalogBtn">刷新远程资料目录</button>
          ${defaultQuizPack && !packs.some((p) => p.id === defaultQuizPack.pack.id) ? '<button class="btn-soft" id="qRestoreBuiltinInMgr">恢复内置鸿蒙包</button>' : ''}
        </div>
        ${catalogHtml}
      </div>

      <div class="card">
        <div style="font-weight:800;font-size:14.5px;margin-bottom:6px">🔗 方式 2：单个 .json 直链导入</div>
        <input class="text-input" id="qDirectUrlInput" placeholder="输入 https://.../xxx_pack.json 地址">
        <div class="btn-row">
          <button class="btn-soft" id="qDirectUrlBtn">从 URL 下载并导入</button>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:800;font-size:14.5px;margin-bottom:6px">📂 方式 3：本地文件 / 粘贴导入（免网络）</div>
        <div class="btn-row" style="margin-top:0">
          <button class="btn-soft" id="qPickJsonBtn">选择本地 .json 文件</button>
          <input type="file" id="qJsonFileInput" accept=".json,application/json" style="display:none">
        </div>
        <textarea class="backup-box" id="qPasteJsonBox" placeholder="或者直接粘贴资料包 JSON 文本到这里…"></textarea>
        <div class="btn-row">
          <button class="btn-soft" id="qPasteJsonBtn">从粘贴文本导入</button>
        </div>
      </div>
    `;

    document.getElementById('qPackBackBtn')?.addEventListener('click', () => {
      haptic();
      subpage = '';
      renderCurrent();
    });

    rootEl.querySelectorAll('[data-qpack-use]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        await db.setMeta('activeQuizPackId', b.dataset.qpackUse);
        subpage = '';
        await ensureLoaded();
        renderCurrent();
      });
    });

    rootEl.querySelectorAll('[data-qpack-update]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const p = packs.find((x) => x.id === b.dataset.qpackUpdate);
        if (!p || !p.source_url) return;
        b.disabled = true;
        b.textContent = '更新中…';
        try {
          const data = await installRemotePackUrl(p.source_url);
          showToast(`已更新「${data.pack.name}」至 v${data.pack.version || '1.0.0'}`);
          renderCurrent();
        } catch (err) {
          showToast(err.message || '远程更新失败');
          b.disabled = false;
          b.textContent = '🔄 远程更新';
        }
      });
    });

    rootEl.querySelectorAll('[data-qpack-export]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic();
        const p = packs.find((x) => x.id === b.dataset.qpackExport);
        if (!p) return;
        try {
          const json = JSON.stringify(p.payload, null, 2);
          const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${p.id}_pack.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast('已导出 .json 资料包');
        } catch (e) {
          showToast('当前环境不支持直接下载文件');
        }
      });
    });

    rootEl.querySelectorAll('[data-qpack-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const pid = b.dataset.qpackDel;
        await db.removeQuizPack(pid);
        await ensureLoaded();
        showToast('已删除该资料包');
        renderCurrent();
      });
    });

    document.getElementById('qRestoreBuiltinInMgr')?.addEventListener('click', async () => {
      haptic();
      await db.saveQuizPack(defaultQuizPack, { builtin: true });
      await db.setMeta('activeQuizPackId', defaultQuizPack.pack.id);
      await ensureLoaded();
      showToast('已恢复内置鸿蒙资料包');
      renderCurrent();
    });

    document.getElementById('qFetchCatalogBtn')?.addEventListener('click', async () => {
      haptic();
      const url = document.getElementById('qCatalogUrlInput')?.value.trim();
      if (!url) return showToast('请输入目录 JSON 地址');
      await db.setMeta('quizCatalogUrl', url);
      catalogState = { loading: true, items: null, error: '' };
      renderCurrent();
      try {
        const cat = await fetchJsonRemote(url);
        if (!cat || !Array.isArray(cat.packs)) {
          throw new Error('目录格式无效：缺少 packs 数组');
        }
        catalogState = { loading: false, items: cat.packs, error: '' };
      } catch (err) {
        catalogState = { loading: false, items: null, error: err.message || '拉取失败' };
      }
      renderCurrent();
    });

    rootEl.querySelectorAll('[data-qcat-install]').forEach((b) => {
      b.addEventListener('click', async () => {
        haptic();
        const url = b.dataset.qcatInstall;
        b.disabled = true;
        b.textContent = '下载中…';
        try {
          const data = await installRemotePackUrl(url);
          showToast(`成功安装「${data.pack.name}」`);
          subpage = '';
          renderCurrent();
        } catch (err) {
          showToast(err.message || '安装失败');
          b.disabled = false;
          b.textContent = '重试';
        }
      });
    });

    document.getElementById('qDirectUrlBtn')?.addEventListener('click', async () => {
      haptic();
      const url = document.getElementById('qDirectUrlInput')?.value.trim();
      if (!url) return showToast('请输入 .json 下载地址');
      try {
        const data = await installRemotePackUrl(url);
        showToast(`成功导入「${data.pack.name}」`);
        subpage = '';
        renderCurrent();
      } catch (err) {
        showToast(err.message || '导入失败');
      }
    });

    document.getElementById('qPickJsonBtn')?.addEventListener('click', () => {
      document.getElementById('qJsonFileInput')?.click();
    });

    document.getElementById('qJsonFileInput')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        try {
          const data = JSON.parse(String(r.result));
          const id = await db.saveQuizPack(data);
          await db.setMeta('activeQuizPackId', id);
          await ensureLoaded();
          showToast(`成功导入「${data.pack.name}」`);
          subpage = '';
          renderCurrent();
        } catch (err) {
          showToast('导入失败：' + err.message);
        }
      };
      r.readAsText(f, 'utf-8');
      e.target.value = '';
    });

    document.getElementById('qPasteJsonBtn')?.addEventListener('click', async () => {
      haptic();
      const raw = document.getElementById('qPasteJsonBox')?.value.trim();
      if (!raw) return showToast('请先粘贴 JSON 内容');
      try {
        const data = JSON.parse(raw);
        const id = await db.saveQuizPack(data);
        await db.setMeta('activeQuizPackId', id);
        await ensureLoaded();
        showToast(`成功导入「${data.pack.name}」`);
        subpage = '';
        renderCurrent();
      } catch (err) {
        showToast('导入失败：' + err.message);
      }
    });
  }

  return {
    render,
    handleBack,
    resetView,
    openPackManager,
  };
}
