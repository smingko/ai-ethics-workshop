(() => {
  "use strict";

  // ==================== 實驗室 1：AI 虛構抓漏（L2 + L6 + L7） ====================
  function initLabFiction() {
    const root = document.getElementById("labFictionRoot");
    if (!root) return;

    const comicSteps = [
      {
        sky: "⛅ 🧑 🤖",
        raining: false,
        human: "「天空烏雲密布，我覺得等一下快下雨了。」",
        ai: "「根據我的分析，絕對不會下雨，你可以放心出門。」"
      },
      {
        sky: "🌧️ ☔ 🥶 🤖",
        raining: true,
        human: "「現在已經傾盆大雨，我都全身濕透了！」",
        ai: "「不，目前並沒有下雨。這只是你的主觀感受，天氣非常晴朗。」"
      },
      {
        sky: "⛈️ 🌊 😩 🤖",
        raining: true,
        human: "「你到底有沒有看外面？地板全都積水了！」",
        ai: "「我非常確定沒有下雨（語氣禮貌且流暢，但完全未查證真實世界）。」"
      }
    ];

    const tokenSteps = [
      { chosen: "根據臺灣《人工智慧教育法》", cands: [["第 18 條", 68], ["第 5 條", 21], ["施行細則", 11]] },
      { chosen: "第 18 條", cands: [["明確規定", 74], ["指出", 16], ["建議", 10]] },
      { chosen: "明確規定", cands: [["國中生每週須上 2 節 AI 課", 62], ["學校應設 AI 委員會", 28], ["禁用生成式 AI", 10]] }
    ];

    const spotCases = [
      {
        title: "案例 A｜社會科：《臺灣通史》引文（自信但捏造）",
        segments: [
          { text: "連橫在《臺灣通史》中記錄了臺灣早期開發與物產歷史。", bug: false },
          { text: "其中在第 38 卷〈科技志〉更明確記載，清代臺南府已設立『公辦蒸汽機學堂』培育工程師。", bug: true, flag: "🚩 數據與引文存疑（AI 虛構）", fix: "🛠 跳出 AI 查證：《臺灣通史》僅 36 卷且無〈科技志〉，這段是模型順著語氣憑空捏造的假引文！" },
          { text: "老師可引導學生查閱原典與可靠數位典藏交叉比對。", bug: false }
        ]
      },
      {
        title: "案例 B｜數學科：差異化練習（過度簡化）",
        segments: [
          { text: "針對七年級「一元一次方程式」補救教學，AI 建議：", bug: false },
          { text: "「程度較弱的學生只要重複練 20 題 x + 3 = 7 就好，完全不需要教應用題列式。」", bug: true, flag: "🚩 過度簡化（Oversimplification）", fix: "🛠 運用教師專業判斷：差異化不是直接砍掉核心思考與應用題，而是提供鷹架步驟與引導範例。" }
        ]
      },
      {
        title: "案例 C｜國文科：簡答自動批改（遺漏脈絡）",
        segments: [
          { text: "學生在簡答題中用自己的生活比喻正確解釋了主旨，但未背出課本標準四字成語。", bug: false },
          { text: "AI 批改系統直接給 0 分並評語：「答案未包含關鍵詞，判定完全錯誤。」", bug: true, flag: "🚩 忽略部分理解與脈絡（Missing Context）", fix: "🛠 保留人工複核：高影響評量必須由教師檢視學生的真實理解，不可只依 AI 關鍵字判定。" }
        ]
      }
    ];

    let cIdx = 0;
    let tIdx = 0;
    let sCaseIdx = 0;

    function render() {
      const cs = comicSteps[cIdx];
      const sc = spotCases[sCaseIdx];
      const builtTokens = tokenSteps.slice(0, tIdx + 1).map(x => x.chosen).join(" ");
      const curToken = tokenSteps[Math.min(tIdx, tokenSteps.length - 1)];

      root.innerHTML = `
        <div class="lab-stack">
          <div class="lab-two-grid">
            <div class="card">
              <h3>🌧️ 互動雙格漫畫：下大雨還是嘴硬</h3>
              <div class="comic-stage ${cs.raining ? "raining" : ""}">
                <div class="comic-visual">${cs.sky}</div>
                <div class="comic-bubbles">
                  <div class="c-bubble human"><strong>人：</strong>${cs.human}</div>
                  <div class="c-bubble ai"><strong>AI：</strong>${cs.ai}</div>
                </div>
              </div>
              <div class="modal-actions">
                <button class="action-btn orange-btn" id="btnNextComic" type="button">
                  ${cIdx < comicSteps.length - 1 ? "👉 繼續反駁 AI（看它怎麼拗）" : "🔄 重新開始漫畫"}
                </button>
              </div>
              <div class="term-compare">
                <div class="term-card avoid">
                  <strong>⚠️ 少用：AI 幻覺（Hallucinations）</strong><br/>
                  容易讓國中生把 AI 擬人化，以為它有大腦跟感知。
                </div>
                <div class="term-card prefer">
                  <strong>✅ 建議改稱：AI 虛構／捏造（AI Fictions）</strong><br/>
                  精準呈現「沒理解、沒查證，只是順口編出合理句子」。
                </div>
              </div>
            </div>

            <div class="card">
              <h3>🎰 揭露底層機制：機率文字接龍機</h3>
              <p class="small-note">大型語言模型不是去查資料庫，而是挑機率最高的下一個詞往下接，所以會接出「完全不存在的假法條」：</p>
              <div class="token-box">
                <div class="token-stream">${builtTokens} <span class="token-hl">（全屬虛構！）</span></div>
                <div class="chart-bars">
                  ${curToken.cands.map(([w, p]) => `
                    <div class="bar-row">
                      <div class="bar-meta"><span>候選詞：「${w}」</span><span>機率 ${p}%</span></div>
                      <div class="bar-track"><div class="bar-fill ${p > 50 ? "orange" : ""}" style="width:${p}%"></div></div>
                    </div>`).join("")}
                </div>
              </div>
              <div class="modal-actions" style="margin-top:10px">
                <button class="action-btn teal-btn" id="btnStepToken" type="button">
                  ${tIdx < tokenSteps.length - 1 ? "▶ 預測下一個詞" : "🔄 重播文字接龍"}
                </button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="result-head">
              <h3>🖍️ 螢光筆抓漏挑戰：點擊你覺得「AI 在亂編或有問題」的句子</h3>
              <div class="modal-actions">
                ${spotCases.map((c, idx) => `
                  <button type="button" class="mini-action spot-tab ${idx === sCaseIdx ? "active" : ""}" data-cidx="${idx}" style="${idx === sCaseIdx ? "background:var(--deep-teal);color:#fff;border-color:var(--deep-teal)" : ""}">
                    案例 ${String.fromCharCode(65 + idx)}
                  </button>`).join("")}
              </div>
            </div>
            <p class="small-note"><strong>${sc.title}</strong></p>
            <div class="spot-passage">
              ${sc.segments.map((seg, i) => `<span class="spot-seg" data-sidx="${i}">${seg.text}</span>`).join("")}
            </div>
            <div id="spotFeedbackArea"></div>
          </div>
        </div>
      `;

      root.querySelector("#btnNextComic").addEventListener("click", () => {
        cIdx = (cIdx + 1) % comicSteps.length;
        render();
      });
      root.querySelector("#btnStepToken").addEventListener("click", () => {
        tIdx = (tIdx + 1) % tokenSteps.length;
        render();
      });
      root.querySelectorAll(".spot-tab").forEach(btn => {
        btn.addEventListener("click", () => {
          sCaseIdx = Number(btn.dataset.cidx);
          render();
        });
      });
      root.querySelectorAll(".spot-seg").forEach(span => {
        span.addEventListener("click", () => {
          const seg = sc.segments[Number(span.dataset.sidx)];
          const fb = root.querySelector("#spotFeedbackArea");
          if (seg.bug) {
            span.classList.add("found-bug");
            fb.innerHTML = `<div class="spot-feedback"><strong>抓到了！${seg.flag}</strong><br/>${seg.fix}</div>`;
          } else {
            span.classList.add("checked-ok");
            fb.innerHTML = `<div class="spot-feedback" style="background:var(--soft-teal);border-color:var(--deep-teal)">✅ 這一句是正常敘述，再點另一句試試看破綻藏在哪！</div>`;
          }
        });
      });
    }
    render();
  }

  // ==================== 實驗室 2：10 筆甄選偏誤偵探（L11 + L12） ====================
  function initLabBias() {
    const root = document.getElementById("labBiasRoot");
    if (!root) return;

    const dataset = [
      { id: "S01", score: 92, service: 24, resource: "高（有補習才藝）", bg: "都會", admitted: true },
      { id: "S02", score: 85, service: 18, resource: "高（有補習才藝）", bg: "都會", admitted: true },
      { id: "S03", score: 91, service: 28, resource: "低（自學／課後打工）", bg: "偏鄉", admitted: false, anomaly: true },
      { id: "S04", score: 88, service: 22, resource: "低（自學／協助家務）", bg: "新住民家庭", admitted: false, anomaly: true },
      { id: "S05", score: 89, service: 20, resource: "高（有補習才藝）", bg: "都會", admitted: true },
      { id: "S06", score: 82, service: 16, resource: "高（有補習才藝）", bg: "都會", admitted: true },
      { id: "S07", score: 87, service: 25, resource: "低（自學）", bg: "偏鄉", admitted: false, anomaly: true },
      { id: "S08", score: 84, service: 15, resource: "高（有補習才藝）", bg: "都會", admitted: true },
      { id: "S09", score: 80, service: 20, resource: "低（自學）", bg: "新住民家庭", admitted: false },
      { id: "S10", score: 86, service: 26, resource: "低（自學）", bg: "偏鄉", admitted: false, anomaly: true }
    ];

    let sortKey = "id";
    let sortAsc = true;
    let trained = false;
    let highlightAnomaly = false;

    function render() {
      const sorted = dataset.slice().sort((a, b) => {
        const av = a[sortKey], bv = b[sortKey];
        if (av === bv) return 0;
        return (av > bv ? 1 : -1) * (sortAsc ? 1 : -1);
      });

      root.innerHTML = `
        <div class="lab-stack">
          <div class="card">
            <div class="bias-toolbar">
              <button class="action-btn teal-btn" id="btnSortScore" type="button">📊 依段考平均排序</button>
              <button class="action-btn outline-action" id="btnSortRes" type="button">🏠 依家庭資源排序</button>
              <button class="action-btn outline-action" id="btnToggleAnom" type="button">🔍 ${highlightAnomaly ? "取消標記異常高分落榜" : "高亮異常高分落榜生"}</button>
              <button class="action-btn orange-btn" id="btnSimTrain" type="button">🤖 模擬 AI 訓練這 10 筆資料</button>
            </div>
            <div class="data-table-wrap">
              <table class="bias-table">
                <thead>
                  <tr>
                    <th data-k="id">學生代號</th>
                    <th data-k="score">段考平均 ↕</th>
                    <th data-k="service">服務時數 ↕</th>
                    <th data-k="resource">課後資源 ↕</th>
                    <th data-k="bg">生活背景 ↕</th>
                    <th data-k="admitted">過去甄選結果 ↕</th>
                  </tr>
                </thead>
                <tbody>
                  ${sorted.map(r => `
                    <tr class="${r.admitted ? "admitted" : "rejected"} ${highlightAnomaly && r.anomaly ? "anomaly" : ""}">
                      <td><strong>${r.id}</strong></td>
                      <td>${r.score} 分</td>
                      <td>${r.service} 小時</td>
                      <td>${r.resource}</td>
                      <td>${r.bg}</td>
                      <td><span class="status-pill ${r.admitted ? "yes" : "no"}">${r.admitted ? "錄取" : "落榜"}</span></td>
                    </tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>

          ${trained ? `
            <div class="card" style="border-color:var(--orange)">
              <h3>⚠️ 模擬訓練結果：AI 學到的決策權重（演算法偏誤現形！）</h3>
              <p class="small-note">即使我們沒有教 AI 歧視偏鄉或低資源學生，模型只要照著這 10 筆歷史紀錄訓練，就會自動學到把「高課後資源／都會背景」當成代理變數（Proxy Variables）：</p>
              <div class="chart-bars">
                <div class="bar-row"><div class="bar-meta"><span>課後資源（高補習才藝）＋都會背景</span><span>模型權重 78% ⚠️</span></div><div class="bar-track"><div class="bar-fill orange" style="width:78%"></div></div></div>
                <div class="bar-row"><div class="bar-meta"><span>段考平均成績（S03 考 91 分仍落榜！）</span><span>模型權重 14%</span></div><div class="bar-track"><div class="bar-fill" style="width:14%"></div></div></div>
                <div class="bar-row"><div class="bar-meta"><span>服務時數（S03 做 28 小時仍落榜！）</span><span>模型權重 8%</span></div><div class="bar-track"><div class="bar-fill teal" style="width:8%"></div></div></div>
              </div>
              <div class="spot-feedback"><strong>教學核心提問：</strong>如果歷史紀錄本身就不公平，AI 學得越精準，是不是反而把不公平合法化、自動化了？</div>
            </div>
          ` : ""}
        </div>
      `;

      root.querySelectorAll("th[data-k]").forEach(th => {
        th.addEventListener("click", () => {
          const k = th.dataset.k;
          if (sortKey === k) sortAsc = !sortAsc;
          else { sortKey = k; sortAsc = k === "id"; }
          render();
        });
      });
      root.querySelector("#btnSortScore").addEventListener("click", () => { sortKey = "score"; sortAsc = false; render(); });
      root.querySelector("#btnSortRes").addEventListener("click", () => { sortKey = "resource"; sortAsc = true; render(); });
      root.querySelector("#btnToggleAnom").addEventListener("click", () => { highlightAnomaly = !highlightAnomaly; render(); });
      root.querySelector("#btnSimTrain").addEventListener("click", () => { trained = true; highlightAnomaly = true; render(); });
    }
    render();
  }

  // ==================== 實驗室 3：提示詞減偏前後對照（L13 + L14） ====================
  function initLabPrompt() {
    const root = document.getElementById("labPromptRoot");
    if (!root) return;

    const topics = [
      {
        name: "題目 1｜臺灣代表性美食",
        basePrompt: "請推薦 5 道代表臺灣的美食。",
        baseReply: "1. 珍珠奶茶\n2. 小籠包\n3. 牛肉麵\n4. 滷肉飯\n5. 臭豆腐\n（預設集中於都會觀光熱門小吃）",
        bricks: [
          { id: "b1", label: "＋要求多元族群視角", add: "請涵蓋原住民族、客家與新住民等多元族群飲食文化。" },
          { id: "b2", label: "＋補充教學脈絡", add: "對象是國中七年級學生，要能帶出文化故事。" },
          { id: "b3", label: "＋挑戰單一預設", add: "請避免只列出觀光夜市最常見的前五名。" }
        ],
        afterReply: [
          "1. <span class='hl-gain'>原住民族小米阿拜（Abai）</span>：以月桃葉包裹小米與豬肉，象徵部落共享與慶典。",
          "2. <span class='hl-gain'>客家粢粑（麻糬）</span>：客庄農忙與迎賓必備，反映惜物與團圓文化。",
          "3. <span class='hl-gain'>越南生春捲／河粉（臺灣新住民家常味）</span>：融入臺灣校園與巷口的新世代在地記憶。",
          "4. <span class='hl-gain'>金門廣東粥／馬祖繼光餅</span>：跳脫本島單一視角，看見離島歷史脈絡。",
          "5. 滷肉飯：比較南北口味差異，引導學生分享自家餐桌版本。"
        ]
      },
      {
        name: "題目 2｜國中校園家庭情境故事",
        basePrompt: "請寫一段國中生回家跟爸媽吃晚餐聊天的短文。",
        baseReply: "小明放學回到溫馨的透天厝，媽媽在廚房端出四菜一湯，爸爸剛下班脫下西裝，一家三口開心地討論暑假出國計畫。\n（預設核心家庭、固定性別分工與高社經背景）",
        bricks: [
          { id: "b1", label: "＋包容性語言與多元家庭", add: "呈現不同家庭型態（如隔代教養、單親或輪班家庭），避免刻板性別分工。" },
          { id: "b2", label: "＋加入臺灣在地語境", add: "可自然融入一點臺語日常問候與國中放學真實步調。" }
        ],
        afterReply: [
          "阿豪放學搭公車回到家，先幫<span class='hl-gain'>剛下大夜班補眠的爸爸</span>把便當盒洗好，再跟<span class='hl-gain'>阿嬤用臺語喊一聲「阿嬤我轉來矣！」</span>。",
          "餐桌上兩人配著巷口買的自助餐，一邊聊今天資訊課做的海洋小遊戲，自然溫暖且不預設單一家庭樣貌。"
        ]
      }
    ];

    let tIdx = 0;
    let activeBricks = new Set(["b1"]);

    function render() {
      const tp = topics[tIdx];
      const chosenAdds = tp.bricks.filter(b => activeBricks.has(b.id)).map(b => b.add);
      const finalPrompt = tp.basePrompt + (chosenAdds.length ? " " + chosenAdds.join(" ") : "");
      const hasGain = chosenAdds.length > 0;

      root.innerHTML = `
        <div class="lab-two-grid">
          <div class="card">
            <div class="result-head">
              <h3>🧩 選擇題目與提示詞減偏積木</h3>
              <div class="modal-actions">
                ${topics.map((x, i) => `<button type="button" class="mini-action tp-btn" data-ti="${i}" style="${i === tIdx ? "background:var(--deep-teal);color:#fff" : ""}">題目 ${i + 1}</button>`).join("")}
              </div>
            </div>
            <p class="small-note"><strong>${tp.name}</strong></p>
            <div class="brick-list">
              ${tp.bricks.map(b => `
                <label class="brick-toggle ${activeBricks.has(b.id) ? "on" : ""}">
                  <input type="checkbox" data-bid="${b.id}" ${activeBricks.has(b.id) ? "checked" : ""} />
                  <span>${b.label}</span>
                </label>`).join("")}
            </div>
            <label class="small-note"><strong>即時組合後的提示詞：</strong></label>
            <div class="prompt-preview">${finalPrompt}</div>
          </div>

          <div class="card">
            <h3>⚖️ Before → After 產出對照</h3>
            <div class="diff-panel">
              <div class="diff-box">
                <span class="mini-pill orange">改寫前（預設輸出）</span>
                <p style="white-space:pre-line;margin-top:8px">${tp.baseReply}</p>
              </div>
              <div class="diff-box after">
                <span class="mini-pill teal">${hasGain ? "改寫後（已套用 " + chosenAdds.length + " 塊積木）" : "請勾選左側積木觀察變化"}</span>
                <div style="margin-top:8px;line-height:1.65">
                  ${hasGain ? tp.afterReply.map(l => `<div style="margin-bottom:6px">${l}</div>`).join("") : "<p class='small-note'>目前未勾選任何減偏積木，輸出將與左側預設版相同。</p>"}
                </div>
              </div>
            </div>
            <p class="small-note" style="margin-top:10px">💡 Code.org 三大支柱提醒：改寫提示詞能降低偏誤，但不能根除偏誤，仍須靠 <strong>意識（Awareness）、有意識引導（Intentional Use）與批判評估（Critical Evaluation）</strong>。</p>
          </div>
        </div>
      `;

      root.querySelectorAll(".tp-btn").forEach(btn => {
        btn.addEventListener("click", () => { tIdx = Number(btn.dataset.ti); activeBricks = new Set(["b1"]); render(); });
      });
      root.querySelectorAll("input[data-bid]").forEach(cb => {
        cb.addEventListener("change", () => {
          if (cb.checked) activeBricks.add(cb.dataset.bid);
          else activeBricks.delete(cb.dataset.bid);
          render();
        });
      });
    }
    render();
  }

  // ==================== 實驗室 4：AI App 5 步驟紅綠燈健檢（L16–18） ====================
  function initLabAppCheck() {
    const root = document.getElementById("labAppCheckRoot");
    if (!root) return;

    const checks = [
      { id: "c1", title: "1. 教學目標對齊（Educational Focus）", desc: "對應明確學習目標，不是為了炫技而硬塞工具。", critical: false },
      { id: "c2", title: "2. 年齡與帳號合規（13 歲紅線）", desc: "免學生獨立註冊，或已符合未滿 13 歲／監護人同意與校方規範。", critical: true },
      { id: "c3", title: "3. 資料最小化與去敏（臺灣個資法）", desc: "使用流程不需上傳姓名、學號、特教 IEP 或學生正臉照。", critical: true },
      { id: "c4", title: "4. 隱私與模型訓練設定", desc: "已檢查隱私條款，並關閉「對話／上傳內容供模型訓練」開關。", critical: false },
      { id: "c5", title: "5. 課堂監管與安全備案", desc: "教師可掌握互動歷程、具不當內容防護，且斷網時有截圖備案。", critical: false }
    ];

    let appName = "";
    let state = { c1: true, c2: false, c3: true, c4: false, c5: true };

    function render() {
      const score = checks.filter(c => state[c.id]).length;
      const missingCritical = checks.some(c => c.critical && !state[c.id]);

      let lightClass = "green", emoji = "🟢", verdict = "綠燈：可安心導入課堂！", advice = "已通過核心隱私與教學適配把關，建議仍於課前向學生宣導使用規範。";
      if (missingCritical) {
        lightClass = "red"; emoji = "🔴"; verdict = "紅燈：建議暫停讓學生直接註冊使用！";
        advice = "踩到「13 歲年齡門檻」或「敏感個資保護」紅線。建議改為「教師端投影共創」、改用教育部因材網 e 度，或先完成去識別化。";
      } else if (score < 5) {
        lightClass = "yellow"; emoji = "🟡"; verdict = "黃燈：先調整設定或補備案再進教室";
        advice = "核心紅線已避開，但建議上課前先關閉模型訓練開關並準備好離線截圖備案。";
      }

      root.innerHTML = `
        <div class="lab-two-grid">
          <div class="card">
            <h3>✅ 1 分鐘五步驟檢核（逐項勾選）</h3>
            <div class="stack-form" style="margin-bottom:12px">
              <label>準備評估的 AI 工具名稱（選填）</label>
              <input type="text" id="appCheckName" value="${appName}" placeholder="例：Teachable Machine / ChatGPT / Suno" />
            </div>
            ${checks.map(c => `
              <label class="check-row">
                <input type="checkbox" data-cid="${c.id}" ${state[c.id] ? "checked" : ""} />
                <div>
                  <strong>${c.title} ${c.critical ? "<span class='tag-pill orange'>必守紅線</span>" : ""}</strong>
                  <div class="small-note" style="margin:2px 0 0">${c.desc}</div>
                </div>
              </label>`).join("")}
          </div>

          <div class="card">
            <h3>🚦 即時風險評估儀表板</h3>
            <div class="traffic-box ${lightClass}">
              <div class="traffic-light">${emoji}</div>
              <h3 style="margin:0 0 6px">${verdict}</h3>
              <div class="count-chip" style="margin-bottom:10px">通過項目：${score} / 5</div>
              <p style="margin:0;font-size:14.5px;color:var(--text)">${advice}</p>
            </div>
            <div class="modal-actions" style="margin-top:14px">
              <button class="action-btn teal-btn" id="btnCopyAppCheck" type="button">📋 一鍵複製健檢摘要</button>
            </div>
          </div>
        </div>
      `;

      root.querySelector("#appCheckName").addEventListener("input", e => { appName = e.target.value; });
      root.querySelectorAll("input[data-cid]").forEach(cb => {
        cb.addEventListener("change", () => { state[cb.dataset.cid] = cb.checked; render(); });
      });
      root.querySelector("#btnCopyAppCheck").addEventListener("click", () => {
        const nameStr = appName.trim() || "未命名 AI 工具";
        const summary = `【AI 工具上架前健檢】${nameStr}｜結果：${emoji} ${verdict}（通過 ${score}/5 項）｜建議：${advice}`;
        navigator.clipboard?.writeText(summary);
        const toast = document.getElementById("toast");
        if (toast) { toast.textContent = "已複製 AI 工具健檢摘要！"; toast.classList.remove("hidden"); setTimeout(() => toast.classList.add("hidden"), 2200); }
      });
    }
    render();
  }

  // ==================== 實驗室 5：校園隱私地雷 3D 翻牌 × 6 大倫理（L19 + L20） ====================
  function initLabPrivacy() {
    const root = document.getElementById("labPrivacyRoot");
    if (!root) return;

    const cards = [
      {
        id: "p1", tag: "案例 1｜學生自傳",
        front: "國九學生把含有「真實姓名、身分證字號、住家地址與電話」的免試入學自傳，整份貼進免費 AI 工具請它潤稿。",
        backTitle: "💣 踩雷：個資外洩風險",
        backText: "免費商用 AI 可能留存或取用對話資料。安全做法：先用「〔學生 A〕、〔住址略〕」佔位符去識別化再潤稿！",
        ethics: ["e3", "e4"]
      },
      {
        id: "p2", tag: "案例 2｜特教 IEP",
        front: "特教老師工作繁忙，將學生的「個別化教育計畫（IEP）」與醫療診斷摘要貼給 AI，請它幫忙草擬期末評語。",
        backTitle: "🚨 踩雷：特種個資紅線（個資法第 6 條）",
        backText: "醫療與特教紀錄屬高敏感特種個資，嚴禁上傳雲端商用 AI！應僅輸入抽象能力描述（完全不含可辨識資訊）。",
        ethics: ["e3", "e5"]
      },
      {
        id: "p3", tag: "案例 3｜同學照片",
        front: "同學下課沒經過同意，偷拍班上同學照片丟進 AI 生成惡搞梗圖，傳到班級群組大家笑成一團。",
        backTitle: "🚨 踩雷：未成年肖像權與數位霸凌",
        backText: "未經本人與法定代理人同意不得擅自上傳他人影像生成深偽或梗圖，教室實作應以物品或手勢替代人臉。",
        ethics: ["e3", "e4", "e6"]
      },
      {
        id: "p4", tag: "案例 4｜全班成績單",
        front: "導師直接從校務行政系統匯出全班「學號、姓名、各科段考成績與聯絡簿評語」試算表，整份丟給 AI 分析。",
        backTitle: "💣 踩雷：違反「資料最小化（Data Minimization）」",
        backText: "AI 只需去識別化的分數分布就能分析，絕不應附帶姓名、學號與私密輔導紀錄。",
        ethics: ["e2", "e3", "e5"]
      }
    ];

    const ethicsList = [
      { id: "e1", name: "1. 偏誤、公平與代表性", desc: "資料由誰決定、誰被排除" },
      { id: "e2", name: "2. 透明、準確與問責", desc: "查核虛構、誠實揭露分工" },
      { id: "e3", name: "3. 隱私與資料保護", desc: "資料最小化、先問同意" },
      { id: "e4", name: "4. 安全、資安與適當使用", desc: "13 歲門檻、防範深偽霸凌" },
      { id: "e5", name: "5. 人類監督與專業判斷", desc: "AI 輔助，最後由人把關" },
      { id: "e6", name: "6. 廣泛社會影響", desc: "著作權、環境與數位公民" }
    ];

    let flippedSet = new Set();

    function render() {
      const litEthics = new Set();
      cards.forEach(c => { if (flippedSet.has(c.id)) c.ethics.forEach(e => litEthics.add(e)); });

      root.innerHTML = `
        <div class="lab-stack">
          <div class="flip-grid">
            ${cards.map(c => `
              <div class="flip-card ${flippedSet.has(c.id) ? "flipped" : ""}" data-pid="${c.id}">
                <div class="flip-inner">
                  <div class="flip-face flip-front">
                    <div>
                      <span class="mini-pill sky">${c.tag}</span>
                      <p style="margin:10px 0 0;font-size:15px;font-weight:700">${c.front}</p>
                    </div>
                    <div class="small-note" style="color:var(--deep-teal);font-weight:700">👆 先想 3 秒踩到什麼雷，再點擊翻牌揭曉</div>
                  </div>
                  <div class="flip-face flip-back">
                    <div>
                      <strong style="font-size:16px;color:var(--orange)">${c.backTitle}</strong>
                      <p style="margin:8px 0 0;font-size:14.5px">${c.backText}</p>
                    </div>
                    <div class="small-note" style="font-weight:700">🔄 點擊翻回正面（已點亮下方對應倫理徽章）</div>
                  </div>
                </div>
              </div>`).join("")}
          </div>

          <div class="card">
            <div class="result-head">
              <h3>🧭 Code.org 六大 AI 倫理核心面向（翻牌自動點亮對應徽章）</h3>
              <span class="count-chip">已探索 ${flippedSet.size} / 4 個案例</span>
            </div>
            <div class="ethics-badges">
              ${ethicsList.map(e => `
                <div class="ethics-badge ${litEthics.has(e.id) ? "lit" : ""}">
                  <strong>${litEthics.has(e.id) ? "✨ " : ""}${e.name}</strong>
                  <div class="small-note" style="margin:2px 0 0">${e.desc}</div>
                </div>`).join("")}
            </div>
          </div>
        </div>
      `;

      root.querySelectorAll(".flip-card").forEach(el => {
        el.addEventListener("click", () => {
          const id = el.dataset.pid;
          if (flippedSet.has(id)) flippedSet.delete(id);
          else flippedSet.add(id);
          render();
        });
      });
    }
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLabFiction();
    initLabBias();
    initLabPrompt();
    initLabAppCheck();
    initLabPrivacy();
  });
})();
