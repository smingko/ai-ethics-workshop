(() => {
  "use strict";

  const STORAGE_KEY_DATA = "ai_ethics_workshop_items_v1";
  const STORAGE_KEY_CFG  = "ai_ethics_workshop_cfg_v1";
  const STORAGE_KEY_NICK = "ai_ethics_workshop_nick_v1";

  // 預載示範資料（僅於單機展示模式初次啟動時載入，讓老師一打開就能看見互動牆效果）
  const SEED_ITEMS = [
    { id: "seed_1", activity: "warmup_plus", author: "示範｜資訊科陳老師", payload: { count: 1 }, createdAt: Date.now() - 600000 },
    { id: "seed_2", activity: "warmup_plus", author: "示範｜國文科林老師", payload: { count: 1 }, createdAt: Date.now() - 580000 },
    { id: "seed_3", activity: "warmup_note", author: "示範｜資訊科陳老師", payload: { text: "學生用 AI 寫完小遊戲超興奮，但畫面卡死時只會整段貼回去喊『幫我修好』。" }, createdAt: Date.now() - 560000 },
    { id: "seed_4", activity: "oceans_vote", author: "示範｜張老師", payload: { choice: "原本相信，看到誤判立刻改低信心", reason: "系統沒提醒不確定，直接把海龜當垃圾分掉。" }, createdAt: Date.now() - 500000 },
    { id: "seed_5", activity: "oceans_group", author: "示範｜第一組", payload: { learned: "魚類與垃圾的輪廓", missed: "海龜等其他海洋生物", error: "把海龜歸類成垃圾" }, createdAt: Date.now() - 480000 },
    { id: "seed_6", activity: "severity_vote", author: "示範｜王老師", payload: { choice: "3｜很嚴重（影響信任與成績）" }, createdAt: Date.now() - 450000 },
    { id: "seed_7", activity: "failure_card", author: "示範｜李老師", payload: { input: "海龜照片", error: "被系統直接歸類為垃圾（未提示不確定）", check: "補海龜類別資料，並加入人工複核" }, createdAt: Date.now() - 420000 },
    { id: "seed_8", activity: "detective", author: "示範｜吳老師", payload: { choice: "可能判錯：模型其實在認白牆", method: "拿空杯放白牆、水壺放木桌反測，馬上知道是不是在認背景。" }, createdAt: Date.now() - 380000 },
    { id: "seed_9", activity: "label_vote", author: "示範｜周老師", payload: { q1: "專心", q2: "無法判斷／需看脈絡", q3: "看對象與語境才能定" }, createdAt: Date.now() - 340000 },
    { id: "seed_10", activity: "label_vote", author: "示範｜黃老師", payload: { q1: "無法判斷／需看脈絡", q2: "不專心", q3: "不友善／嘲諷酸人" }, createdAt: Date.now() - 330000 },
    { id: "seed_11", activity: "audit_card", author: "示範｜黃老師", payload: { gap: "正例都在白牆，缺少木桌與昏暗環境", fix: "補拍不同桌面、光線與角度的物品圖包", appeal: "判錯時提反例由教師複核更正" }, createdAt: Date.now() - 300000 },
    { id: "seed_12", activity: "prompt_card", author: "示範｜許老師", payload: { player: "國中七年級學生", control: "用方向鍵移動角色", win: "接到 10 顆星獲勝，碰到炸彈扣一命", limit: "不出現廣告與課金抽卡" }, createdAt: Date.now() - 260000 },
    { id: "seed_13", activity: "peer_review", author: "示範｜蔡老師", payload: { targetId: "seed_12", feedback: "我還看不懂的是：總共有幾條命？時間有沒有上限？" }, createdAt: Date.now() - 240000 },
    { id: "seed_14", activity: "dark_vote", author: "示範｜林老師", payload: { dark: "1｜不確定獎勵一直抽（隨機抽卡）", rule: "2｜口頭講過" }, createdAt: Date.now() - 200000 },
    { id: "seed_15", activity: "disclosure_card", author: "示範｜許老師", payload: { aiPart: "產生遊戲初版與除錯建議", myPart: "調整勝負規則、中文文案並親自測試", owner: "作者本人確認後發布" }, createdAt: Date.now() - 180000 },
    { id: "seed_16", activity: "action_plan", author: "示範｜資訊科陳老師", payload: { course: "八年級資訊課", action: "在專題報告最後加上一句 AI 使用揭露聲明", evidence: "看學生能不能具體說出自己修改了哪一段" }, createdAt: Date.now() - 120000 },
    { id: "seed_17", activity: "takeaway_word", author: "示範｜張老師", payload: { word: "先體驗再命名 💡" }, createdAt: Date.now() - 90000 }
  ];

  let config = loadConfig();
  let items = [];
  let pollTimer = null;

  function loadConfig() {
    const base = Object.assign({ mode: "demo", endpoint: "", roomId: "ai-ethics-20261220", pollIntervalMs: 18000 }, window.WORKSHOP_CONFIG || {});
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_CFG) || "null");
      // 若 config.js 已設定正式 GAS/Firebase，不被舊的本機 demo 快取覆蓋
      if (saved && saved.mode && !(base.mode !== "demo" && base.endpoint && (saved.mode === "demo" || !saved.endpoint))) {
        Object.assign(base, saved);
      }
    } catch (e) {}

    // 支援網址參數直接覆寫（方便老師點開連結免設定）
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode")) base.mode = params.get("mode");
    if (params.get("endpoint")) base.endpoint = params.get("endpoint").replace(/\/+$/, "");
    if (params.get("room")) base.roomId = params.get("room");
    return base;
  }

  function saveConfig(next) {
    config = Object.assign({}, config, next);
    config.endpoint = (config.endpoint || "").trim().replace(/\/+$/, "");
    localStorage.setItem(STORAGE_KEY_CFG, JSON.stringify(config));
  }

  function getNickname() {
    const el = document.getElementById("nicknameInput");
    const v = (el && el.value.trim()) || "匿名老師";
    return v.slice(0, 16);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  // ==================== 資料同步層（Demo / GAS / Firebase） ====================
  async function fetchItems() {
    if (config.mode === "gas" && config.endpoint) {
      const url = `${config.endpoint}?roomId=${encodeURIComponent(config.roomId)}&_t=${Date.now()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.items)) {
        items = data.items;
        updateSyncMeta();
        renderAll();
      }
      return;
    }

    if (config.mode === "firebase" && config.endpoint) {
      const url = `${config.endpoint}/rooms/${encodeURIComponent(config.roomId)}/items.json`;
      const res = await fetch(url);
      const obj = await res.json();
      items = obj ? Object.values(obj).filter(Boolean) : [];
      items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      updateSyncMeta();
      renderAll();
      return;
    }

    // Demo mode (localStorage)
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DATA);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = SEED_ITEMS.slice();
        localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(items));
      }
    } catch (e) {
      items = SEED_ITEMS.slice();
    }
    updateSyncMeta();
    renderAll();
  }

  async function postItem(activity, payload) {
    const entry = {
      id: "id_" + Date.now() + "_" + Math.floor(Math.random() * 10000),
      roomId: config.roomId,
      activity,
      author: getNickname(),
      payload,
      createdAt: Date.now()
    };

    // 樂觀更新（立即顯示於畫面）
    items.push(entry);
    renderAll();

    if (config.mode === "gas" && config.endpoint) {
      try {
        await fetch(config.endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(entry)
        });
        showToast("已即時同步到全場互動牆！");
        setTimeout(() => fetchItems().catch(() => {}), 1500);
      } catch (err) {
        showToast("⚠️ 同步失敗，請確認 GAS 網址與權限");
      }
      return;
    }

    if (config.mode === "firebase" && config.endpoint) {
      try {
        const url = `${config.endpoint}/rooms/${encodeURIComponent(config.roomId)}/items/${entry.id}.json`;
        await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry)
        });
        showToast("已即時同步到全場互動牆！");
      } catch (err) {
        showToast("⚠️ Firebase 同步失敗，請確認資料庫規則");
      }
      return;
    }

    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(items));
    showToast("已送出至互動牆（單機展示模式）");
  }

  // 講師解鎖狀態（支援 ?host=1 自動解鎖並立刻抹除網址參數不曝光，亦支援熱鍵 Ctrl+Shift+H / 連點徽章 5 下）
  const SESSION_HOST_KEY = "ai_ethics_host_unlocked_v1";
  const HOST_PASSCODE = String((window.WORKSHOP_CONFIG && window.WORKSHOP_CONFIG.hostPasscode) || "2026");
  const ALL_TAB_IDS = [
    "warmup", "oceans", "failure_card", "detective", "labels", "prompt_review", "dark_disclosure", "closing",
    "wordcloud", "stickynotes",
    "lab_fiction", "lab_bias", "lab_prompt", "lab_appcheck", "lab_privacy"
  ];
  const LAB_TAB_IDS = ["lab_fiction", "lab_bias", "lab_prompt", "lab_appcheck", "lab_privacy"];
  const TRACK_A_TAB_IDS = ["oceans", "failure_card", "labels", "prompt_review", "dark_disclosure", "closing"];

  const urlParamsInit = new URLSearchParams(window.location.search);
  if (urlParamsInit.get("host") === "1") {
    sessionStorage.setItem(SESSION_HOST_KEY, "1");
    // 立刻從網址列抹除 ?host=1，避免分享畫面曝光
    urlParamsInit.delete("host");
    const qs = urlParamsInit.toString();
    const cleanUrl = window.location.origin + window.location.pathname + (qs ? "?" + qs : "");
    try { window.history.replaceState({}, "", cleanUrl); } catch (e) {}
  }
  let isHostUnlocked = sessionStorage.getItem(SESSION_HOST_KEY) === "1";
  let isPreviewingStudent = false; // 講師可一鍵切換預覽學員視角，驗證關卡隱藏效果
  let currentVisibleTabs = null; // null 代表尚未設定（預設全開），陣列代表講師指定開放清單

  function getLatestVisibleTabs() {
    const visEvents = items
      .filter(x => x.activity === "host_visibility" && x.payload && Array.isArray(x.payload.visibleTabs))
      .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
    if (!visEvents.length) return null;
    return visEvents[visEvents.length - 1].payload.visibleTabs;
  }

  function applyVisibility() {
    const visibleSet = new Set(currentVisibleTabs === null ? ALL_TAB_IDS : currentVisibleTabs);
    const tabBtns = Array.from(document.querySelectorAll("#tabsContainer .tab-btn"));
    const divider = document.querySelector("#tabsContainer .tab-divider");
    const lockedCard = document.getElementById("lockedNoticeCard");
    const openVisBtn = document.getElementById("openVisibilityBtn");
    const showAsHost = isHostUnlocked && !isPreviewingStudent;
    let anyLabVisible = false;

    if (openVisBtn) {
      openVisBtn.textContent = `🎛️ 關卡開關 (${visibleSet.size}/${tabBtns.length})`;
    }

    tabBtns.forEach(btn => {
      const tid = btn.dataset.tab;
      const isOpen = visibleSet.has(tid);
      if (showAsHost) {
        btn.style.display = "";
        btn.classList.toggle("host-hidden-tab", !isOpen);
        if (LAB_TAB_IDS.includes(tid)) anyLabVisible = true;
      } else {
        btn.classList.remove("host-hidden-tab");
        btn.style.display = isOpen ? "" : "none";
        if (isOpen && LAB_TAB_IDS.includes(tid)) anyLabVisible = true;
      }
    });

    if (divider) {
      divider.style.display = (showAsHost || anyLabVisible) ? "" : "none";
    }

    if (!showAsHost) {
      const openBtns = tabBtns.filter(b => visibleSet.has(b.dataset.tab));
      const activeBtn = document.querySelector("#tabsContainer .tab-btn.active");
      if (openBtns.length === 0) {
        document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
        if (lockedCard) lockedCard.classList.remove("hidden");
      } else {
        if (lockedCard) lockedCard.classList.add("hidden");
        if (!activeBtn || !visibleSet.has(activeBtn.dataset.tab)) {
          tabBtns.forEach(b => b.classList.remove("active"));
          document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
          openBtns[0].classList.add("active");
          const tp = document.getElementById("panel-" + openBtns[0].dataset.tab);
          if (tp) tp.classList.add("active");
        }
      }
    } else if (lockedCard) {
      lockedCard.classList.add("hidden");
    }
  }

  function updateSyncMeta() {
    const btn = document.getElementById("syncStatusBtn");
    const txt = document.getElementById("syncStatusText");
    const meta = document.getElementById("lastSyncInfo");
    const nowStr = new Date().toLocaleTimeString("zh-TW", { hour12: false });

    if ((config.mode === "gas" || config.mode === "firebase") && config.endpoint) {
      btn.className = "pill-btn status-live";
      txt.textContent = isHostUnlocked
        ? (config.mode === "gas" ? "即時同步中（GAS）" : "即時同步中（Firebase）")
        : "即時同步中";
      meta.textContent = `場次：${config.roomId}｜上次更新：${nowStr}`;
    } else {
      btn.className = "pill-btn status-demo";
      txt.textContent = "單機展示模式";
      meta.textContent = isHostUnlocked
        ? "目前為單機展示模式（點右上「講師設定」可切換全場多人即時同步）"
        : "目前為單機體驗模式";
    }
  }

  function startPolling() {
    clearInterval(pollTimer);
    if ((config.mode === "gas" || config.mode === "firebase") && config.endpoint) {
      const isPresenter = document.body.classList.contains("presenter-mode");
      const interval = isPresenter
        ? (config.presenterPollIntervalMs || 6000)
        : (config.pollIntervalMs || 18000);
      pollTimer = setInterval(() => {
        if (!document.hidden) fetchItems().catch(() => {});
      }, interval);
    }
  }

  // ==================== 繪製共用元件 ====================
  function renderBarChart(container, options, counts, colorClass = "") {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    container.innerHTML = options.map((opt) => {
      const n = counts[opt] || 0;
      const pct = total ? Math.round((n / total) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta">
            <span>${escapeHtml(opt)}</span>
            <span>${n} 票（${pct}%）</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${colorClass}" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  function getLikeCounts() {
    const map = {};
    items.filter(x => x.activity === "like").forEach(x => {
      const tid = x.payload && x.payload.targetId;
      if (tid) map[tid] = (map[tid] || 0) + 1;
    });
    return map;
  }

  function renderAll() {
    currentVisibleTabs = getLatestVisibleTabs();
    applyVisibility();
    const likes = getLikeCounts();

    // --- 0. 暖身 ---
    const plusList = items.filter(x => x.activity === "warmup_plus");
    const noteList = items.filter(x => x.activity === "warmup_note").slice().reverse();
    document.getElementById("warmupPlusCount").textContent = `${plusList.length} 位老師 +1`;
    document.getElementById("warmupBigNum").textContent = String(plusList.length);
    document.getElementById("wallWarmup").innerHTML = noteList.length
      ? noteList.map(it => `
          <div class="wall-item">
            <div class="wall-item-head"><span class="wall-author">${escapeHtml(it.author)}</span></div>
            <div class="wall-item-body">${escapeHtml(it.payload.text)}</div>
            <div class="wall-item-foot">
              <button class="mini-action btn-like" data-id="${escapeHtml(it.id)}">👍 有共鳴 (${likes[it.id] || 0})</button>
            </div>
          </div>`).join("")
      : `<div class="empty-hint">還沒有留言，快分享你在班上看過的瞬間！</div>`;

    // --- 1. 海龜誤判 ---
    const oVotes = items.filter(x => x.activity === "oceans_vote");
    const oGroups = items.filter(x => x.activity === "oceans_group");
    const oOpts = [
      "原本相信，看到誤判立刻改低信心",
      "原本就半信半疑，更確定要查核",
      "覺得補資料就好，對工具仍有信心"
    ];
    const oCounts = {};
    oVotes.forEach(v => { oCounts[v.payload.choice] = (oCounts[v.payload.choice] || 0) + 1; });
    document.getElementById("oceansVoteTotal").textContent = `${oVotes.length} 票`;
    renderBarChart(document.getElementById("chartOceans"), oOpts, oCounts, "orange");

    const oCards = [
      ...oGroups.map(g => ({
        id: g.id, author: g.author, badge: "分組判讀",
        body: `模型多學到「${escapeHtml(g.payload.learned)}」，少學到「${escapeHtml(g.payload.missed)}」，所以誤判了「${escapeHtml(g.payload.error)}」。`,
        t: g.createdAt
      })),
      ...oVotes.filter(v => v.payload.reason).map(v => ({
        id: v.id, author: v.author, badge: "信心理由",
        body: escapeHtml(v.payload.reason),
        t: v.createdAt
      }))
    ].sort((a, b) => (b.t || 0) - (a.t || 0));

    document.getElementById("wallOceans").innerHTML = oCards.length
      ? oCards.map(c => `
          <div class="wall-item">
            <div class="wall-item-head">
              <span class="wall-author">${escapeHtml(c.author)}</span>
              <span class="mini-pill ${c.badge === "分組判讀" ? "teal" : "sky"}">${c.badge}</span>
            </div>
            <div class="wall-item-body">${c.body}</div>
            <div class="wall-item-foot">
              <button class="mini-action btn-like" data-id="${escapeHtml(c.id)}">👍 有共鳴 (${likes[c.id] || 0})</button>
            </div>
          </div>`).join("")
      : `<div class="empty-hint">等待大家送出判讀與理由……</div>`;

    // --- 2. 校園誤判與失敗案例卡 ---
    const sevVotes = items.filter(x => x.activity === "severity_vote");
    const sevOpts = ["3｜很嚴重（影響信任與成績）", "2｜中等（需花時間舉證）", "1｜可補救（口頭說明即可）"];
    const sevCounts = {};
    sevVotes.forEach(v => { sevCounts[v.payload.choice] = (sevCounts[v.payload.choice] || 0) + 1; });
    document.getElementById("severityTotal").textContent = `${sevVotes.length} 票`;
    renderBarChart(document.getElementById("chartSeverity"), sevOpts, sevCounts, "orange");

    const fCards = items.filter(x => x.activity === "failure_card").slice().reverse();
    document.getElementById("wallFailureCards").innerHTML = fCards.length
      ? fCards.map(c => `
          <div class="wall-item">
            <div class="wall-item-head"><span class="wall-author">${escapeHtml(c.author)}</span></div>
            <div class="wall-item-body">
              <div><strong>輸入：</strong>${escapeHtml(c.payload.input)}</div>
              <div><strong>誤判：</strong>${escapeHtml(c.payload.error)}</div>
              <div><strong>怎麼查：</strong>${escapeHtml(c.payload.check)}</div>
            </div>
            <div class="wall-item-foot">
              <button class="mini-action btn-like" data-id="${escapeHtml(c.id)}">👍 實用案例 (${likes[c.id] || 0})</button>
            </div>
          </div>`).join("")
      : `<div class="empty-hint">還沒有失敗案例卡，快來張貼第一張！</div>`;

    // --- 3. 資料偵探 ---
    const detList = items.filter(x => x.activity === "detective");
    const detOpts = ["可能判錯：模型其實在認白牆", "勉強認對，但穩定度大幅下降", "完全認對，背景不影響"];
    const detCounts = {};
    detList.forEach(v => { detCounts[v.payload.choice] = (detCounts[v.payload.choice] || 0) + 1; });
    document.getElementById("detectiveTotal").textContent = `${detList.length} 筆`;
    renderBarChart(document.getElementById("chartDetective"), detOpts, detCounts, "teal");

    document.getElementById("wallDetective").innerHTML = detList.slice().reverse().map(c => `
      <div class="wall-item">
        <div class="wall-item-head"><span class="wall-author">${escapeHtml(c.author)}</span></div>
        <div class="wall-item-body">${escapeHtml(c.payload.method)}</div>
        <div class="wall-item-foot">
          <button class="mini-action btn-like" data-id="${escapeHtml(c.id)}">👍 好方法 (${likes[c.id] || 0})</button>
        </div>
      </div>`).join("") || `<div class="empty-hint">等待偵探點子……</div>`;

    // --- 4. 標籤爭議 & 資料稽核表 ---
    const lblVotes = items.filter(x => x.activity === "label_vote");
    document.getElementById("labelVoteTotal").textContent = `${lblVotes.length} 人投票`;
    const lblBox = document.getElementById("chartLabels");
    lblBox.innerHTML = "";
    [
      { title: "情境 A：學生「低頭抄筆記」", key: "q1", opts: ["專心", "不專心", "無法判斷／需看脈絡"], color: "" },
      { title: "情境 B：學生「看窗外發呆思考」", key: "q2", opts: ["專心", "不專心", "無法判斷／需看脈絡"], color: "teal" },
      { title: "邊界留言：「笑死，你這樣也能過」", key: "q3", opts: ["友善／朋友開玩笑", "不友善／嘲諷酸人", "看對象與語境才能定"], color: "orange" }
    ].forEach(g => {
      const wrap = document.createElement("div");
      wrap.className = "chart-group-box";
      wrap.innerHTML = `<div class="chart-group-title">${g.title}</div><div class="chart-bars"></div>`;
      const counts = {};
      lblVotes.forEach(v => { counts[v.payload[g.key]] = (counts[v.payload[g.key]] || 0) + 1; });
      renderBarChart(wrap.querySelector(".chart-bars"), g.opts, counts, g.color);
      lblBox.appendChild(wrap);
    });

    const audits = items.filter(x => x.activity === "audit_card").slice().reverse();
    document.getElementById("wallAudit").innerHTML = audits.map(c => `
      <div class="wall-item">
        <div class="wall-item-head"><span class="wall-author">${escapeHtml(c.author)}</span></div>
        <div class="wall-item-body">
          <div><strong>缺口：</strong>${escapeHtml(c.payload.gap)}</div>
          <div><strong>補資料：</strong>${escapeHtml(c.payload.fix)}</div>
          <div><strong>申訴：</strong>${escapeHtml(c.payload.appeal)}</div>
        </div>
        <div class="wall-item-foot">
          <button class="mini-action btn-like" data-id="${escapeHtml(c.id)}">👍 有共鳴 (${likes[c.id] || 0})</button>
        </div>
      </div>`).join("") || `<div class="empty-hint">還沒有資料稽核卡……</div>`;

    // --- 5. 需求改寫 & 同儕互評（防輪詢清空正在輸入的互評文字） ---
    const prompts = items.filter(x => x.activity === "prompt_card").slice().reverse();
    const reviews = items.filter(x => x.activity === "peer_review");
    document.getElementById("promptTotal").textContent = `${prompts.length} 則需求`;
    const wallPromptsEl = document.getElementById("wallPrompts");
    const activeEl = document.activeElement;
    const isTypingPeer = !!(
      wallPromptsEl && (
        (activeEl && wallPromptsEl.contains(activeEl)) ||
        Array.from(wallPromptsEl.querySelectorAll(".peer-form input")).some(inp => inp.value.trim().length > 0)
      )
    );
    if (!isTypingPeer) {
      wallPromptsEl.innerHTML = prompts.map(p => {
        const myReviews = reviews.filter(r => r.payload && r.payload.targetId === p.id);
        const revHtml = myReviews.map(r => `
          <div class="peer-comment"><strong>${escapeHtml(r.author)}：</strong>${escapeHtml(r.payload.feedback)}</div>
        `).join("");
        return `
          <div class="wall-item">
            <div class="wall-item-head"><span class="wall-author">${escapeHtml(p.author)}</span></div>
            <div class="wall-item-body">
              <div><span class="tag-pill sky">玩家</span> ${escapeHtml(p.payload.player)}</div>
              <div><span class="tag-pill teal">操作</span> ${escapeHtml(p.payload.control)}</div>
              <div><span class="tag-pill blue">勝負</span> ${escapeHtml(p.payload.win)}</div>
              <div><span class="tag-pill orange">限制</span> ${escapeHtml(p.payload.limit)}</div>
            </div>
            <div class="peer-list">
              ${revHtml}
              <form class="peer-form" data-target="${escapeHtml(p.id)}">
                <input type="text" maxlength="70" placeholder="💬 我還看不懂的是＿＿" required />
                <button type="submit">送出回饋</button>
              </form>
            </div>
          </div>`;
      }).join("") || `<div class="empty-hint">等待大家貼出第一份可測試需求！</div>`;
    }

    // --- 6. 暗黑模式與揭露聲明 ---
    const dVotes = items.filter(x => x.activity === "dark_vote");
    document.getElementById("darkTotal").textContent = `${dVotes.length} 人投票`;
    const darkBox = document.getElementById("chartDark");
    darkBox.innerHTML = "";
    [
      {
        title: "學生最常遇到的遊戲操弄設計（Dark Patterns）", key: "dark", color: "orange",
        opts: ["1｜不確定獎勵一直抽（隨機抽卡）", "2｜離開就被懲罰或羞辱", "3｜隱藏代價（不讓玩家看懂規則花費）"]
      },
      {
        title: "班上目前 AI 作業規範現況", key: "rule", color: "teal",
        opts: ["1｜有明確訂定", "2｜口頭講過", "3｜還沒訂"]
      }
    ].forEach(g => {
      const wrap = document.createElement("div");
      wrap.className = "chart-group-box";
      wrap.innerHTML = `<div class="chart-group-title">${g.title}</div><div class="chart-bars"></div>`;
      const counts = {};
      dVotes.forEach(v => { counts[v.payload[g.key]] = (counts[v.payload[g.key]] || 0) + 1; });
      renderBarChart(wrap.querySelector(".chart-bars"), g.opts, counts, g.color);
      darkBox.appendChild(wrap);
    });

    const discs = items.filter(x => x.activity === "disclosure_card").slice().reverse();
    document.getElementById("wallDisclosure").innerHTML = discs.map(d => {
      const stmt = `本作品由 AI 協助「${d.payload.aiPart}」，由我自行修改與查核「${d.payload.myPart}」，最後由「${d.payload.owner}」。`;
      return `
        <div class="wall-item">
          <div class="wall-item-head"><span class="wall-author">${escapeHtml(d.author)}</span></div>
          <div class="wall-item-body">${escapeHtml(stmt)}</div>
          <div class="wall-item-foot">
            <button class="mini-action btn-copy-text" data-copy="${escapeHtml(stmt)}">📋 複製句型</button>
            <button class="mini-action btn-like" data-id="${escapeHtml(d.id)}">👍 (${likes[d.id] || 0})</button>
          </div>
        </div>`;
    }).join("") || `<div class="empty-hint">還沒有揭露聲明，寫下你的班級示範句吧！</div>`;

    // --- 7. 結尾行動與收穫 ---
    const plans = items.filter(x => x.activity === "action_plan").slice().reverse();
    const words = items.filter(x => x.activity === "takeaway_word").slice().reverse();
    document.getElementById("closingTotal").textContent = `${plans.length + words.length} 則`;
    document.getElementById("cloudTakeaway").innerHTML = words
      .map(w => `<span class="cloud-chip">${escapeHtml(w.payload.word)}</span>`)
      .join("");
    document.getElementById("wallClosing").innerHTML = plans.map(p => `
      <div class="wall-item">
        <div class="wall-item-head"><span class="wall-author">${escapeHtml(p.author)}</span></div>
        <div class="wall-item-body">
          下週我在 <strong>${escapeHtml(p.payload.course)}</strong>，先試「${escapeHtml(p.payload.action)}」，用「${escapeHtml(p.payload.evidence)}」看學生學到了沒。
        </div>
        <div class="wall-item-foot">
          <button class="mini-action btn-like" data-id="${escapeHtml(p.id)}">👏 加油 (${likes[p.id] || 0})</button>
        </div>
      </div>`).join("") || `<div class="empty-hint">等待大家貼出下週要試的小調整！</div>`;

    renderWordCloud();
    renderStickyNotes(likes);
  }

  // ==================== 獨立模組：即時文字雲引擎（含雲端封存與歷史叫出） ====================
  const WC_COLORS = ["#0F4C81", "#0B8A82", "#C86D51", "#6E856B", "#5B7A8C", "#B45309", "#6D28D9", "#BE185D"];
  let wcViewingSnapId = "live";
  let snViewingSnapId = "live";

  function getWcSnapshots() {
    return items.filter(x => x.activity === "wordcloud_snapshot" && x.payload).slice().reverse();
  }

  function getSnSnapshots() {
    return items.filter(x => x.activity === "sticky_snapshot" && x.payload).slice().reverse();
  }

  function syncSnapshotSelect(selectEl, snaps, currentId) {
    if (!selectEl) return;
    const prev = currentId || "live";
    const opts = [`<option value="live">🔴 即時畫面</option>`].concat(
      snaps.map(s => `<option value="${escapeHtml(s.id)}">📂 ${escapeHtml(s.payload.title || "歷史存檔")}</option>`)
    );
    selectEl.innerHTML = opts.join("");
    selectEl.value = snaps.some(s => s.id === prev) ? prev : "live";
  }

  function getActiveWordCloudData() {
    const snaps = getWcSnapshots();
    if (wcViewingSnapId !== "live") {
      const found = snaps.find(s => s.id === wcViewingSnapId);
      if (found) {
        const ranked = Array.isArray(found.payload.ranked) ? found.payload.ranked : [];
        const totalCount = ranked.reduce((a, b) => a + (Number(b[1]) || 0), 0);
        return {
          topic: `【已存檔】${found.payload.topic || found.payload.title}`,
          ranked,
          totalCount,
          isSnapshot: true
        };
      }
      wcViewingSnapId = "live";
    }

    const resets = items.filter(x => x.activity === "wordcloud_reset");
    const resetAt = resets.length ? Math.max(...resets.map(r => Number(r.payload?.resetAt || r.createdAt || 0))) : 0;
    const topics = items.filter(x => x.activity === "wordcloud_prompt" && (x.createdAt || 0) >= resetAt);
    const topic = topics.length ? topics[topics.length - 1].payload.topic : "用 2–6 個字，寫下你現在最有感的一個關鍵字！";

    const freq = {};
    let totalCount = 0;
    items.filter(x => x.activity === "wordcloud_word" && (x.createdAt || 0) > resetAt).forEach(it => {
      const arr = Array.isArray(it.payload?.words) ? it.payload.words : [];
      arr.forEach(raw => {
        const w = String(raw || "").trim();
        if (!w) return;
        freq[w] = (freq[w] || 0) + 1;
        totalCount += 1;
      });
    });
    const ranked = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    return { topic, ranked, totalCount, isSnapshot: false };
  }

  function renderWordCloud() {
    const stage = document.getElementById("wordCloudCanvas");
    const statsEl = document.getElementById("wcStats");
    const rankEl = document.getElementById("wcTopRank");
    const headEl = document.getElementById("wcPromptHeading");
    syncSnapshotSelect(document.getElementById("wcHistorySelect"), getWcSnapshots(), wcViewingSnapId);
    if (!stage) return;

    const { topic, ranked, totalCount } = getActiveWordCloudData();
    if (headEl) headEl.textContent = topic;
    if (statsEl) statsEl.textContent = `${totalCount} 則`;
    if (rankEl) rankEl.innerHTML = "";

    if (!ranked.length) {
      stage.innerHTML = `<div class="empty-hint">等待大家送出第一個關鍵字……</div>`;
      return;
    }

    // 仿 Slido / Mentimeter 螺旋聚落式文字雲：無任何數字標示，純粹以字體大小呈現權重
    const W = Math.max(stage.clientWidth || 720, 560);
    const H = document.body.classList.contains("presenter-mode") ? 460 : 340;
    const cx = W / 2;
    const cy = H / 2;
    const maxC = ranked[0][1];
    const minC = ranked[ranked.length - 1][1];

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    const placed = [];

    const nodes = ranked.slice(0, 65).map(([word, count], idx) => {
      const ratio = maxC === minC ? 0.72 : (count - minC) / (maxC - minC);
      const fontSize = Math.round(18 + Math.pow(ratio, 0.85) * 54); // 18px ~ 72px 明顯權重對比
      const weight = ratio >= 0.45 ? 800 : 700;
      // 第一大詞維持水平居中，其餘約 38% 交錯為垂直排列，緊密填補雲狀空隙
      const hash = (word.charCodeAt(0) * 7 + word.length * 13 + idx * 5) % 10;
      const vertical = idx > 0 && hash < 4 && word.length <= 6;
      const deg = vertical ? (hash % 2 === 0 ? -90 : 90) : 0;

      mctx.font = `${weight} ${fontSize}px 'Microsoft JhengHei', 'Noto Sans TC', sans-serif`;
      const textW = mctx.measureText(word).width;
      const boxW = (vertical ? fontSize * 1.06 : textW) + 8;
      const boxH = (vertical ? textW : fontSize * 1.06) + 6;

      let px = cx;
      let py = cy;
      let found = false;
      for (let t = 0; t < 1100; t++) {
        const angle = t * 0.22;
        const rx = 2.8 * angle * (W / H) * 0.72;
        const ry = 2.8 * angle * 0.66;
        const tx = cx + Math.cos(angle) * rx;
        const ty = cy + Math.sin(angle) * ry;
        if (tx - boxW / 2 < 8 || tx + boxW / 2 > W - 8 || ty - boxH / 2 < 8 || ty + boxH / 2 > H - 8) continue;
        const hit = placed.some(b => Math.abs(tx - b.x) < (boxW + b.w) / 2 && Math.abs(ty - b.y) < (boxH + b.h) / 2);
        if (!hit) {
          px = tx;
          py = ty;
          found = true;
          break;
        }
      }
      if (!found) return "";
      placed.push({ x: px, y: py, w: boxW, h: boxH });
      const color = WC_COLORS[(word.charCodeAt(0) + idx * 3) % WC_COLORS.length];
      return `<span class="wc-abs-word" style="left:${px.toFixed(1)}px;top:${py.toFixed(1)}px;font-size:${fontSize}px;font-weight:${weight};color:${color};transform:translate(-50%,-50%) rotate(${deg}deg)" title="${escapeHtml(word)}">${escapeHtml(word)}</span>`;
    }).join("");

    stage.innerHTML = `<div class="wc-cloud-canvas" style="width:${W}px;height:${H}px">${nodes}</div>`;
  }

  function exportWordCloudPng() {
    const { topic, ranked } = getActiveWordCloudData();
    if (!ranked.length) {
      showToast("目前文字雲還沒有詞彙可儲存喔！");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#2C2623";
    ctx.font = "bold 36px 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(topic, canvas.width / 2, 74);

    const maxC = ranked[0][1];
    const minC = ranked[ranked.length - 1][1];
    const placed = [];
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 30;

    ranked.slice(0, 65).forEach(([word, count], idx) => {
      const ratio = maxC === minC ? 0.72 : (count - minC) / (maxC - minC);
      const sz = Math.round(28 + Math.pow(ratio, 0.85) * 76);
      const hash = (word.charCodeAt(0) * 7 + word.length * 13 + idx * 5) % 10;
      const vertical = idx > 0 && hash < 4 && word.length <= 6;
      const rad = vertical ? (hash % 2 === 0 ? -Math.PI / 2 : Math.PI / 2) : 0;

      ctx.font = `800 ${sz}px 'Microsoft JhengHei', sans-serif`;
      const tw = ctx.measureText(word).width;
      const w = (vertical ? sz * 1.08 : tw) + 14;
      const h = (vertical ? tw : sz * 1.08) + 10;
      let px = cx, py = cy, ok = false;
      for (let t = 0; t < 1000; t++) {
        const angle = t * 0.22;
        const rx = 6.5 * angle * 1.38;
        const ry = 6.5 * angle * 0.84;
        const tx = cx + Math.cos(angle) * rx;
        const ty = cy + Math.sin(angle) * ry;
        if (tx - w / 2 < 36 || tx + w / 2 > canvas.width - 36 || ty - h / 2 < 110 || ty + h / 2 > canvas.height - 36) continue;
        const overlap = placed.some(b => Math.abs(tx - b.x) < (w + b.w) / 2 && Math.abs(ty - b.y) < (h + b.h) / 2);
        if (!overlap) { px = tx; py = ty; ok = true; break; }
      }
      if (!ok) return;
      placed.push({ x: px, y: py, w, h });
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rad);
      ctx.fillStyle = WC_COLORS[(word.charCodeAt(0) + idx * 3) % WC_COLORS.length];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(word, 0, 0);
      ctx.restore();
    });

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `即時文字雲_${config.roomId}_${Date.now()}.png`;
    a.click();
    showToast("已下載文字雲圖片（PNG）！");
  }

  // ==================== 獨立模組：即時便利貼牆（含雲端封存與歷史叫出） ====================
  function getActiveStickyNotesData() {
    const snaps = getSnSnapshots();
    if (snViewingSnapId !== "live") {
      const found = snaps.find(s => s.id === snViewingSnapId);
      if (found) {
        return {
          topic: `【已存檔】${found.payload.topic || found.payload.title}`,
          notes: Array.isArray(found.payload.notes) ? found.payload.notes : [],
          isSnapshot: true
        };
      }
      snViewingSnapId = "live";
    }

    const resets = items.filter(x => x.activity === "sticky_reset");
    const resetAt = resets.length ? Math.max(...resets.map(r => Number(r.payload?.resetAt || r.createdAt || 0))) : 0;
    const topics = items.filter(x => x.activity === "sticky_prompt" && (x.createdAt || 0) >= resetAt);
    const topic = topics.length ? topics[topics.length - 1].payload.topic : "寫下一張便利貼，分享你的想法、提問或課堂靈感！";
    const notes = items.filter(x => x.activity === "sticky_note" && (x.createdAt || 0) > resetAt).slice().reverse();
    return { topic, notes, isSnapshot: false };
  }

  function renderStickyNotes(likes) {
    const board = document.getElementById("stickyBoard");
    const statsEl = document.getElementById("snStats");
    const headEl = document.getElementById("snPromptHeading");
    syncSnapshotSelect(document.getElementById("snHistorySelect"), getSnSnapshots(), snViewingSnapId);
    if (!board) return;

    const { topic, notes } = getActiveStickyNotesData();
    if (headEl) headEl.textContent = topic;
    if (statsEl) statsEl.textContent = `${notes.length} 張便利貼`;

    if (!notes.length) {
      board.innerHTML = `<div class="empty-hint">等待大家貼上第一張便利貼……</div>`;
      return;
    }

    const allowedColors = ["yellow", "pink", "mint", "sky", "lavender"];
    board.innerHTML = notes.map((n, idx) => {
      const col = allowedColors.includes(n.payload?.color) ? n.payload.color : "yellow";
      const tag = n.payload?.tag || "💡 靈感想法";
      const deg = (idx % 3 === 0) ? -1.2 : ((idx % 3 === 1) ? 1.1 : -0.4);
      return `
        <article class="sticky-note sn-${col}" style="transform:rotate(${deg}deg)">
          <div class="sn-head">
            <span class="sn-tag-pill">${escapeHtml(tag)}</span>
            <span>${escapeHtml(n.author)}</span>
          </div>
          <div class="sn-body">${escapeHtml(n.payload?.text || "")}</div>
          <div class="sn-foot">
            <button class="mini-action btn-like" data-id="${escapeHtml(n.id)}">👍 ${likes[n.id] || 0}</button>
          </div>
        </article>`;
    }).join("");
  }

  // ==================== 課後去識別化 Markdown 匯出 ====================
  function buildMarkdownExport() {
    const lines = [
      `# 線上研習互動結果彙整（已去識別化）`,
      `- 研習主題：從會用到負責任地使用 AI：國中資訊科技的倫理教學實踐`,
      `- 場次代碼：${config.roomId}`,
      `- 匯出時間：${new Date().toLocaleString("zh-TW")}`,
      `- 總互動筆數：${items.length} 筆`,
      ""
    ];
    const addSec = (title, list, fmt) => {
      lines.push(`## ${title}（共 ${list.length} 筆）`);
      if (!list.length) lines.push("- （尚無資料）");
      else list.forEach((it, idx) => lines.push(`${idx + 1}. ${fmt(it)}`));
      lines.push("");
    };

    addSec("開場暖身留言", items.filter(x => x.activity === "warmup_note"), x => x.payload.text);
    addSec("第一段：海龜誤判分組判讀", items.filter(x => x.activity === "oceans_group"),
      x => `模型多學到「${x.payload.learned}」，少學到「${x.payload.missed}」，所以誤判了「${x.payload.error}」。`);
    addSec("工具一：AI 失敗案例卡", items.filter(x => x.activity === "failure_card"),
      x => `輸入：${x.payload.input}｜誤判：${x.payload.error}｜怎麼查：${x.payload.check}`);
    addSec("第二段：資料偵探驗證點子", items.filter(x => x.activity === "detective"),
      x => `[${x.payload.choice}] ${x.payload.method}`);
    addSec("工具二：資料稽核表", items.filter(x => x.activity === "audit_card"),
      x => `缺口：${x.payload.gap}｜補資料：${x.payload.fix}｜申訴：${x.payload.appeal}`);
    addSec("第三段：可測試需求與同儕回饋", items.filter(x => x.activity === "prompt_card"), x => {
      const revs = items.filter(r => r.activity === "peer_review" && r.payload.targetId === x.id)
        .map(r => r.payload.feedback).join("；");
      return `玩家：${x.payload.player}｜操作：${x.payload.control}｜勝負：${x.payload.win}｜限制：${x.payload.limit}` + (revs ? `（同儕回饋：${revs}）` : "");
    });
    addSec("工具三：AI 使用揭露聲明", items.filter(x => x.activity === "disclosure_card"),
      x => `由 AI 協助「${x.payload.aiPart}」，自行修改「${x.payload.myPart}」，由「${x.payload.owner}」。`);
    addSec("結尾：下週課堂小調整承諾", items.filter(x => x.activity === "action_plan"),
      x => `在「${x.payload.course}」先試「${x.payload.action}」，以「${x.payload.evidence}」檢核。`);
    addSec("結尾：一字收穫", items.filter(x => x.activity === "takeaway_word"), x => x.payload.word);
    const wcData = getActiveWordCloudData();
    if (wcData.ranked.length) {
      lines.push(`## ☁️ 即時文字雲：${wcData.topic}（共 ${wcData.totalCount} 則詞彙）`);
      wcData.ranked.forEach(([w, c]) => lines.push(`- ${w}（${c} 次）`));
      lines.push("");
    }
    const snData = getActiveStickyNotesData();
    if (snData.notes.length) {
      lines.push(`## 🗒️ 即時便利貼牆：${snData.topic}（共 ${snData.notes.length} 張）`);
      snData.notes.forEach((n, i) => lines.push(`${i + 1}. [${n.payload?.tag || "便利貼"}] ${n.payload?.text || ""}`));
      lines.push("");
    }

    return lines.join("\n");
  }

  function downloadText(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ==================== 事件綁定 ====================
  function bindEvents() {
    // 暱稱記憶
    const nickEl = document.getElementById("nicknameInput");
    nickEl.value = localStorage.getItem(STORAGE_KEY_NICK) || "";
    nickEl.addEventListener("input", () => localStorage.setItem(STORAGE_KEY_NICK, nickEl.value.trim()));

    // 分頁切換
    document.getElementById("tabsContainer").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById("panel-" + btn.dataset.tab);
      if (target) target.classList.add("active");
    });

    // 投影牆模式
    const presBtn = document.getElementById("presenterToggleBtn");
    presBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("presenter-mode");
      presBtn.classList.toggle("active", on);
      presBtn.textContent = on ? "✏️ 返回填寫模式" : "📺 投影牆模式";
      startPolling();
      if (on) fetchItems().catch(() => {});
    });

    // 關卡 0
    document.getElementById("btnWarmupPlusOne").addEventListener("click", () => {
      postItem("warmup_plus", { count: 1 });
    });
    document.getElementById("formWarmupNote").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("warmup_note", { text: fd.get("text").trim() });
      e.target.reset();
    });

    // 關卡 1
    document.getElementById("formOceansVote").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("oceans_vote", { choice: fd.get("choice"), reason: (fd.get("reason") || "").trim() });
      e.target.reset();
    });
    document.getElementById("formOceansGroup").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("oceans_group", {
        learned: fd.get("learned").trim(),
        missed: fd.get("missed").trim(),
        error: fd.get("error").trim()
      });
      e.target.reset();
    });

    // 關卡 2
    document.getElementById("formSeverity").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("severity_vote", { choice: fd.get("choice") });
      e.target.reset();
    });
    document.getElementById("formFailureCard").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("failure_card", {
        input: fd.get("input").trim(),
        error: fd.get("error").trim(),
        check: fd.get("check").trim()
      });
      e.target.reset();
    });

    // 關卡 3
    document.getElementById("formDetective").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("detective", { choice: fd.get("choice"), method: fd.get("method").trim() });
      e.target.reset();
    });

    // 關卡 4
    document.getElementById("formLabelVote").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("label_vote", { q1: fd.get("q1"), q2: fd.get("q2"), q3: fd.get("q3") });
    });
    document.getElementById("formAuditCard").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("audit_card", { gap: fd.get("gap").trim(), fix: fd.get("fix").trim(), appeal: fd.get("appeal").trim() });
      e.target.reset();
    });

    // 關卡 5
    document.getElementById("formPrompt").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("prompt_card", {
        player: fd.get("player").trim(),
        control: fd.get("control").trim(),
        win: fd.get("win").trim(),
        limit: fd.get("limit").trim()
      });
      e.target.reset();
    });

    // 關卡 6
    document.getElementById("formDarkVote").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("dark_vote", { dark: fd.get("dark"), rule: fd.get("rule") });
      e.target.reset();
    });
    document.getElementById("formDisclosure").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("disclosure_card", {
        aiPart: fd.get("aiPart").trim(),
        myPart: fd.get("myPart").trim(),
        owner: fd.get("owner").trim()
      });
      e.target.reset();
    });

    // 關卡 7
    document.getElementById("formActionPlan").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("action_plan", {
        course: fd.get("course").trim(),
        action: fd.get("action").trim(),
        evidence: fd.get("evidence").trim()
      });
      e.target.reset();
    });
    document.getElementById("formTakeaway").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      postItem("takeaway_word", { word: fd.get("word").trim() });
      e.target.reset();
    });

    // 全域代理：按讚、複製句型、同儕互評
    document.body.addEventListener("click", (e) => {
      const likeBtn = e.target.closest(".btn-like");
      if (likeBtn) {
        postItem("like", { targetId: likeBtn.dataset.id });
        return;
      }
      const copyBtn = e.target.closest(".btn-copy-text");
      if (copyBtn) {
        navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => showToast("已複製揭露聲明句型！"));
        return;
      }
    });

    document.body.addEventListener("submit", (e) => {
      if (e.target.classList.contains("peer-form")) {
        e.preventDefault();
        const input = e.target.querySelector("input");
        const val = input.value.trim();
        if (!val) return;
        postItem("peer_review", { targetId: e.target.dataset.target, feedback: val });
        input.value = "";
        input.blur();
        setTimeout(() => renderAll(), 50);
      }
    });

    // 講師模式控制（?host=1 進入自動解鎖並抹除網址參數；或熱鍵 Ctrl+Shift+H / 連點徽章 5 下解鎖）
    const modal = document.getElementById("settingsModal");
    const openSettingsBtn = document.getElementById("openSettingsBtn");
    const openVisBtn = document.getElementById("openVisibilityBtn");
    const visModal = document.getElementById("visibilityModal");
    const visList = document.getElementById("visCheckList");
    const syncStatusBtn = document.getElementById("syncStatusBtn");
    const brandBadge = document.querySelector(".brand-badge");

    const openModal = () => {
      if (!isHostUnlocked) return;
      document.getElementById("cfgMode").value = config.mode;
      document.getElementById("cfgEndpoint").value = config.endpoint || "";
      document.getElementById("cfgRoomId").value = config.roomId || "ai-ethics-20261220";
      modal.classList.remove("hidden");
    };

    const renderVisCheckboxes = (selectedIds) => {
      const sel = new Set(selectedIds === null ? ALL_TAB_IDS : selectedIds);
      const btns = Array.from(document.querySelectorAll("#tabsContainer .tab-btn"));
      visList.innerHTML = btns.map(b => {
        const tid = b.dataset.tab;
        const label = b.textContent.trim();
        return `<label class="vis-check-item"><input type="checkbox" value="${escapeHtml(tid)}" ${sel.has(tid) ? "checked" : ""} /><span>${escapeHtml(label)}</span></label>`;
      }).join("");
    };

    const openVisModal = () => {
      if (!isHostUnlocked) return;
      renderVisCheckboxes(currentVisibleTabs);
      visModal.classList.remove("hidden");
    };

    const applyHostUi = () => {
      const hostEls = [
        document.getElementById("wcHostTopicBox"),
        document.getElementById("wcHostActions"),
        document.getElementById("snHostTopicBox"),
        document.getElementById("snHostActions")
      ];
      if (isHostUnlocked) {
        presBtn.style.display = "";
        openSettingsBtn.style.display = "";
        if (openVisBtn) openVisBtn.style.display = "";
        hostEls.forEach(el => el && el.classList.remove("hidden"));
        syncStatusBtn.style.cursor = "pointer";
        syncStatusBtn.removeAttribute("aria-disabled");
        syncStatusBtn.title = "檢視或設定即時同步連線";
      } else {
        presBtn.style.display = "none";
        openSettingsBtn.style.display = "none";
        if (openVisBtn) openVisBtn.style.display = "none";
        hostEls.forEach(el => el && el.classList.add("hidden"));
        syncStatusBtn.style.cursor = "default";
        syncStatusBtn.setAttribute("aria-disabled", "true");
        syncStatusBtn.title = "全場即時同步連線狀態";
      }
      updateSyncMeta();
      applyVisibility();
    };

    // 文字雲送出、自訂題目、儲存與清除
    document.getElementById("formWordCloud")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("wcWordInput");
      const raw = inp.value.trim();
      if (!raw) return;
      const words = raw.split(/[、,，\s\/｜|]+/).map(s => s.trim()).filter(Boolean).slice(0, 6);
      if (!words.length) return;
      postItem("wordcloud_word", { words });
      inp.value = "";
    });
    document.getElementById("formWcTopic")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("wcTopicInput");
      const topic = inp.value.trim();
      if (!topic) return;
      postItem("wordcloud_prompt", { topic });
      inp.value = "";
      showToast("已更新全場文字雲題目！");
    });
    document.getElementById("wcHistorySelect")?.addEventListener("change", (e) => {
      wcViewingSnapId = e.target.value || "live";
      renderWordCloud();
    });
    document.getElementById("btnWcSaveSnap")?.addEventListener("click", async () => {
      wcViewingSnapId = "live";
      const { topic, ranked, totalCount } = getActiveWordCloudData();
      if (!ranked.length) {
        showToast("目前即時文字雲尚無詞彙可存檔");
        return;
      }
      const timeTag = new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false });
      const defaultName = `${timeTag} 文字雲（${totalCount}詞）`;
      const title = prompt("請輸入這份文字雲存檔名稱（之後可從下拉選單隨時叫出）：", defaultName);
      if (title === null) return;
      await postItem("wordcloud_snapshot", {
        title: title.trim() || defaultName,
        topic,
        ranked
      });
      showToast("已雲端封存文字雲！隨時可從下拉選單叫出");
    });
    document.getElementById("btnWcSavePng")?.addEventListener("click", exportWordCloudPng);
    document.getElementById("btnWcSaveMd")?.addEventListener("click", () => {
      const { topic, ranked, totalCount } = getActiveWordCloudData();
      const md = [
        `# ☁️ 即時文字雲彙整（${new Date().toLocaleString("zh-TW")}）`,
        `- 題目：${topic}`,
        `- 總詞數：${totalCount} 則（${ranked.length} 種不重複關鍵字）`,
        "",
        ...ranked.map(([w, c], i) => `${i + 1}. **${w}**（${c} 次）`)
      ].join("\n");
      downloadText(`即時文字雲_${config.roomId}.md`, md, "text/markdown;charset=utf-8");
      showToast("已儲存文字雲詞頻 Markdown 檔！");
    });
    document.getElementById("btnWcClear")?.addEventListener("click", async () => {
      if (!confirm("確定要清空目前全場的文字雲嗎？（清空後將同步全場重新累計，原紀錄仍保留於試算表）")) return;
      await postItem("wordcloud_reset", { resetAt: Date.now() });
      showToast("已清空全場文字雲，可開始新一輪提問！");
    });

    // 便利貼送出、自訂題目、儲存與清除
    document.getElementById("formStickyNote")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const text = (fd.get("text") || "").trim();
      if (!text) return;
      postItem("sticky_note", {
        color: fd.get("color") || "yellow",
        tag: fd.get("tag") || "💡 靈感想法",
        text
      });
      document.getElementById("snTextInput").value = "";
    });
    document.getElementById("formSnTopic")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("snTopicInput");
      const topic = inp.value.trim();
      if (!topic) return;
      postItem("sticky_prompt", { topic });
      inp.value = "";
      showToast("已更新全場便利貼題目！");
    });
    document.getElementById("snHistorySelect")?.addEventListener("change", (e) => {
      snViewingSnapId = e.target.value || "live";
      renderStickyNotes(getLikeCounts());
    });
    document.getElementById("btnSnSaveSnap")?.addEventListener("click", async () => {
      snViewingSnapId = "live";
      const { topic, notes } = getActiveStickyNotesData();
      if (!notes.length) {
        showToast("目前即時便利貼牆尚無便利貼可存檔");
        return;
      }
      const timeTag = new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false });
      const defaultName = `${timeTag} 便利貼（${notes.length}張）`;
      const title = prompt("請輸入這份便利貼牆存檔名稱（之後可從下拉選單隨時叫出）：", defaultName);
      if (title === null) return;
      await postItem("sticky_snapshot", {
        title: title.trim() || defaultName,
        topic,
        notes: notes.map(n => ({ id: n.id, author: n.author, payload: n.payload }))
      });
      showToast("已雲端封存便利貼牆！隨時可從下拉選單叫出");
    });
    document.getElementById("btnSnSaveMd")?.addEventListener("click", () => {
      const { topic, notes } = getActiveStickyNotesData();
      const likes = getLikeCounts();
      const md = [
        `# 🗒️ 即時便利貼牆彙整（${new Date().toLocaleString("zh-TW")}）`,
        `- 題目：${topic}`,
        `- 總張數：${notes.length} 張`,
        "",
        ...notes.map((n, i) => `${i + 1}. **[${n.payload?.tag || "便利貼"}]** ${n.payload?.text || ""}（👍 ${likes[n.id] || 0}）`)
      ].join("\n");
      downloadText(`即時便利貼牆_${config.roomId}.md`, md, "text/markdown;charset=utf-8");
      showToast("已儲存便利貼牆 Markdown 檔！");
    });
    document.getElementById("btnSnClear")?.addEventListener("click", async () => {
      if (!confirm("確定要清空目前全場的便利貼牆嗎？（清空後將同步全場重新張貼，原紀錄仍保留於試算表）")) return;
      await postItem("sticky_reset", { resetAt: Date.now() });
      showToast("已清空全場便利貼牆，可開始新一輪討論！");
    });

    if (openVisBtn) openVisBtn.addEventListener("click", openVisModal);
    document.getElementById("closeVisibilityBtn")?.addEventListener("click", () => visModal.classList.add("hidden"));
    visModal?.addEventListener("click", (e) => { if (e.target === visModal) visModal.classList.add("hidden"); });

    document.getElementById("btnVisAll")?.addEventListener("click", () => renderVisCheckboxes(ALL_TAB_IDS));
    document.getElementById("btnVisNone")?.addEventListener("click", () => renderVisCheckboxes([]));
    document.getElementById("btnVisTrackA")?.addEventListener("click", () => renderVisCheckboxes(TRACK_A_TAB_IDS));
    document.getElementById("btnVisCurrentOnly")?.addEventListener("click", () => {
      const cur = document.querySelector("#tabsContainer .tab-btn.active");
      renderVisCheckboxes(cur ? [cur.dataset.tab] : []);
    });

    document.getElementById("btnApplyVisibility")?.addEventListener("click", async () => {
      const checked = Array.from(visList.querySelectorAll("input[type='checkbox']:checked")).map(i => i.value);
      const previewChk = document.getElementById("chkPreviewStudent");
      isPreviewingStudent = !!(previewChk && previewChk.checked);
      currentVisibleTabs = checked;
      applyVisibility();
      visModal.classList.add("hidden");
      await postItem("host_visibility", { visibleTabs: checked });
      showToast(`已同步全場：目前對學員開放 ${checked.length} 個互動關卡！`);
    });

    const promptHostUnlock = () => {
      if (isHostUnlocked) {
        if (confirm("目前已開啟講師模式，要切換回學員純淨模式嗎？")) {
          isHostUnlocked = false;
          sessionStorage.removeItem(SESSION_HOST_KEY);
          document.body.classList.remove("presenter-mode");
          applyHostUi();
          showToast("已鎖定回學員純淨模式");
        }
        return;
      }
      const code = prompt("請輸入講師解鎖碼：");
      if (code === null) return;
      if (code.trim() === HOST_PASSCODE) {
        isHostUnlocked = true;
        sessionStorage.setItem(SESSION_HOST_KEY, "1");
        applyHostUi();
        showToast("已解鎖講師控制模式！");
      } else {
        showToast("解鎖碼不正確");
      }
    };

    openSettingsBtn.addEventListener("click", openModal);
    syncStatusBtn.addEventListener("click", openModal);
    document.getElementById("closeSettingsBtn").addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

    // 方式 1：鍵盤熱鍵 Ctrl + Shift + H（課前分享畫面前記得先解鎖即可）
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === "H" || e.key === "h")) {
        e.preventDefault();
        promptHostUnlock();
      }
    });

    // 方式 2：連點左上角「國中資訊科技倫理研習」徽章 5 下
    if (brandBadge) {
      let badgeClicks = 0;
      let badgeTimer = null;
      brandBadge.addEventListener("click", () => {
        badgeClicks += 1;
        clearTimeout(badgeTimer);
        if (badgeClicks >= 5) {
          badgeClicks = 0;
          promptHostUnlock();
        } else {
          badgeTimer = setTimeout(() => { badgeClicks = 0; }, 1200);
        }
      });
    }

    applyHostUi();

    document.getElementById("formSettings").addEventListener("submit", (e) => {
      e.preventDefault();
      saveConfig({
        mode: document.getElementById("cfgMode").value,
        endpoint: document.getElementById("cfgEndpoint").value,
        roomId: document.getElementById("cfgRoomId").value.trim() || "ai-ethics-20261220"
      });
      modal.classList.add("hidden");
      fetchItems().then(() => {
        startPolling();
        showToast("連線設定已更新！");
      }).catch(() => showToast("⚠️ 無法連線至後端，請檢查網址與權限"));
    });

    document.getElementById("btnCopyShareUrl").addEventListener("click", () => {
      const mode = document.getElementById("cfgMode").value;
      const ep = document.getElementById("cfgEndpoint").value.trim().replace(/\/+$/, "");
      const room = document.getElementById("cfgRoomId").value.trim() || "ai-ethics-20261220";
      const base = window.location.origin + window.location.pathname;
      const url = mode === "demo"
        ? base
        : `${base}?mode=${encodeURIComponent(mode)}&endpoint=${encodeURIComponent(ep)}&room=${encodeURIComponent(room)}`;
      navigator.clipboard?.writeText(url).then(() => showToast("已複製免設定分享連結！直接貼給參加老師即可"));
    });

    document.getElementById("btnExportMd").addEventListener("click", () => {
      downloadText(`研習互動彙整_${config.roomId}.md`, buildMarkdownExport(), "text/markdown;charset=utf-8");
      showToast("已下載去識別化 Markdown 彙整報告！");
    });
    document.getElementById("btnExportJson").addEventListener("click", () => {
      downloadText(`研習互動備份_${config.roomId}.json`, JSON.stringify(items, null, 2), "application/json;charset=utf-8");
    });
    document.getElementById("btnResetDemo").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY_DATA);
      fetchItems();
      showToast("已重置為初始示範資料");
    });
  }

  // 初始化
  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    fetchItems().then(startPolling);
  });
})();
