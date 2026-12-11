(function () {
  "use strict";

  const D = window.KURDI_DATA;
  const STORE_KEY = "kurdi12_omar_app_v1";

  // ==================== STATE & PERSISTENCE ====================
  function loadState() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return {
        dark: !!s.dark,
        daysDone: s.daysDone || {},
        radarAnswers: s.radarAnswers || {},
        fcStatus: s.fcStatus || {}, // cardKey -> 'known' | 'review' | 'hard'
        examAnswers: s.examAnswers || {},
        examSubmitted: !!s.examSubmitted,
        examBestScore: typeof s.examBestScore === "number" ? s.examBestScore : null
      };
    } catch {
      return { dark: false, daysDone: {}, radarAnswers: {}, fcStatus: {}, examAnswers: {}, examSubmitted: false, examBestScore: null };
    }
  }
  const state = loadState();
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ==================== THEME & PHONE COPY ====================
  if (state.dark) document.body.classList.add("dark");
  const themeBtn = document.getElementById("themeToggle");
  function syncThemeLabel() {
    themeBtn.textContent = document.body.classList.contains("dark") ? "☀️ دۆخی ڕووناک" : "🌙 دۆخی شەو";
  }
  syncThemeLabel();
  themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    state.dark = document.body.classList.contains("dark");
    saveState();
    syncThemeLabel();
  });

  document.getElementById("copyPhoneBtn").addEventListener("click", () => {
    const num = "07504466708";
    if (window.AndroidBridge && typeof window.AndroidBridge.dialTeacher === "function") {
      window.AndroidBridge.dialTeacher(num);
      showToast("📞 کردنەوەی تەلەفۆن و کۆپیکردنی ژمارەی مامۆستا عمر احمد خدر: " + num);
      return;
    }
    if (navigator.clipboard) navigator.clipboard.writeText(num).catch(() => {});
    showToast("✅ ژمارەی مامۆستا عمر احمد خدر کۆپی کرا: " + num);
  });

  // ==================== NAVIGATION ====================
  const navBtns = Array.from(document.querySelectorAll(".nav-btn"));
  const mnavBtns = Array.from(document.querySelectorAll(".mnav-btn"));
  let currentTabId = "home";
  let somaDrawerOpen = false;

  function switchTab(tabId) {
    currentTabId = tabId;
    somaDrawerOpen = false;
    navBtns.forEach(b => {
      const act = b.dataset.tab === tabId;
      b.classList.toggle("active", act);
      if (act && window.innerWidth <= 760) {
        try { b.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch {}
      }
    });
    mnavBtns.forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + tabId));
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tabId === "home") renderHome();
  }
  navBtns.forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  mnavBtns.forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  // ==================== TAB 1: HOME DASHBOARD ====================
  const SEVEN_DAY_PLAN = [
    { id: "d1", day: "ڕۆژی ١", adab: "شیعری قۆناغی ١ و ٢ (١٩٣٩–١٩٧٠)", gram: "چوار شێوازەکەی کار (ڕاگەیاندن، دانانی، داخوازی، مەرجی)" },
    { id: "d2", day: "ڕۆژی ٢", adab: "شیعری قۆناغی ٣ (١٩٧٠–١٩٩١)", gram: "کاری چاوگی بوون + ١٠ ئەرکی (ە) + جێناوی بکەر" },
    { id: "d3", day: "ڕۆژی ٣", adab: "ڕەخنەی ئەدەبی جیهانی (خۆرئاوایی و خۆرهەڵاتی)", gram: "جێناوی بەرکار + جێناوی تەواوکەری بەیاریدە" },
    { id: "d4", day: "ڕۆژی ٤", adab: "ڕەخنەی ئەدەبی کوردی (کلاسیک و هاوچەرخ)", gram: "هاوەڵناو + هاوەڵکار + ڕادە" },
    { id: "d5", day: "ڕۆژی ٥", adab: "پەخشان و وتار (١٩٣٩–١٩٩١)", gram: "دیارخەرەکانی ناو (ناو + هاوەڵناو/ناوبەند + جێناوی لکاو)" },
    { id: "d6", day: "ڕۆژی ٦", adab: "چیرۆکی کوردی (گەلاوێژ، هاوار، شەفەق، ڕوانگە)", gram: "هەموو ٦ بابەتەکەی ڕەوانبێژی + دێڕە فرەهونەرەکان" },
    { id: "d7", day: "ڕۆژی ٧", adab: "کارتی ژیرانە + ڕاداری تەڵەکان", gram: "تاقیکردنەوەی ٥٠ پرسیاریی پێشبینیکراو + پڕکردنەوەی سۆما" }
  ];

  function renderHome() {
    const totalCards = D.FLASHCARD_DECKS.reduce((s, dk) => s + dk.cards.length, 0);
    const knownCards = Object.values(state.fcStatus).filter(v => v === "known").length;
    const radarIds = Object.keys(state.radarAnswers);
    const radarRight = radarIds.filter(id => {
      const q = D.TRAP_QUESTIONS.find(x => x.id === id);
      return q && state.radarAnswers[id] === q.ans;
    }).length;
    const radarPct = radarIds.length ? Math.round((radarRight / radarIds.length) * 100) : 0;
    const daysCompleted = Object.values(state.daysDone).filter(Boolean).length;

    const el = document.getElementById("tab-home");
    el.innerHTML = `
      <div class="section-head">
        <h2>🏆 نەخشەڕێگای بەدەستهێنانی ١٠٠ لە ١٠٠ لە کوردیی پۆلی ١٢</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="window._appGo('exam')">📝 دەستپێکردنی تاقیکردنەوەی ٥٠ پرسیاری</button>
          <button class="btn btn-gold" onclick="window._appGo('radar')">🎯 تاقیکردنەوەی ڕاداری تەڵەکان</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:20px;">
        <div class="stat-card">
          <div class="stat-ico">🎯</div>
          <div>
            <div class="stat-val">${radarIds.length ? radarPct + "%" : "—"}</div>
            <div class="stat-lbl">بەرگری لە تەڵەکان (${radarRight}/${radarIds.length})</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-ico" style="background:var(--gold-soft)">🃏</div>
          <div>
            <div class="stat-val">${knownCards} / ${totalCards}</div>
            <div class="stat-lbl">کارتی ژیرانەی لەبەرکراو</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-ico" style="background:var(--violet-soft)">📝</div>
          <div>
            <div class="stat-val">${state.examBestScore !== null ? state.examBestScore + " / 100" : "—"}</div>
            <div class="stat-lbl">باشترین نمرەی تاقیکردنەوەی ٥٠ پرسیار</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-ico" style="background:var(--crimson-soft)">📅</div>
          <div>
            <div class="stat-val">${daysCompleted} / 7</div>
            <div class="stat-lbl">ڕۆژەکانی خشتەی پێداچوونەوە</div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="font-size:1.12rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">⚡ دەستگەیشتنی خێرا بە بەشەکان</h3>
          <div class="grid-2" style="gap:10px;">
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('grammar')">📘 ڕێزمان بە وێنەی بیرخەرەوە (٥٠ نمرە)</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('lab')">🧪 مەشقگەی گۆڕینی ڕستە و پشکنەر</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('literature')">📚 ئەدەب و وێنەی ٢٦ شاعیر (٤٠ نمرە)</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('rhetoric')">🎨 ڕەوانبێژی بە وێنەی ڕوونکەرەوە (١٠ نمرە)</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('radar')">🎯 ڕاداری تەڵەکانی وزاری (٨ جۆر)</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" onclick="window._appGo('flashcards')">🃏 کارتی ژیرانە + Anki + جووتە سەرلێشێوێنەرەکان</button>
          </div>

          <div class="trap-box" style="margin-top:16px;">
            <h4>🛡️ پێنج یاسا زێڕینەکەی ناو هۆڵی تاقیکردنەوەی وزاری (١٨٠ خولەک)</h4>
            <ul>
              <li><b>یاسای ١:</b> ئەگەر بژاردەی <b>(هەموویان ڕاستن)</b>، <b>(A+B ڕاستن)</b> یان <b>(هیچیان)</b> هەبوو، قەدەغەیە پێش خوێندنەوەی هەر سێ بژاردەکە بڕیار بدەیت!</li>
              <li><b>یاسای ٢:</b> بە قەڵەم بازنە بخە دەوری وشە نەرێ و سنووردارکەرەکان: <i>(ڕاست نییە، نابێت، تەنها، لە نیوەدێڕی یەکەمدا، لە ڕستەی کاری مەرجدا)</i>.</li>
              <li><b>یاسای ٣:</b> گۆڕانکاریی ڕێزمان هەرگیز بە چاو مەکە — لە پەراوێزدا هەنگاو بە هەنگاو بنووسە و دڵنیابە ئایا هەردوو شێوەی ک١ و ک٢ دەگونجێن.</li>
              <li><b>یاسای ٤:</b> لە ڕەوانبێژیدا پێناسە ناڕاستەوخۆکە بکە بە ناوی زاراوە (بابەتی باس = لێچوو؛ بنەمای بەراورد = لەوچوو) و هەموو ٦ هونەرەکە بپشکنە.</li>
              <li><b>یاسای ٥:</b> دابەشکردنی کات: <b>٥٥ خولەک</b> ئەدەب و ڕەوانبێژی ← <b>٧٥ خولەک</b> ڕێزمان ← <b>٣٥ خولەک</b> پشکنینی تەڵەکان ← <b>١٥ خولەک</b> گواستنەوەی ورد بۆ سۆما.</li>
            </ul>
          </div>
        </div>

        <div class="card">
          <h3 style="font-size:1.12rem;font-weight:800;color:var(--emerald);margin-bottom:4px;">📅 خشتەی پێداچوونەوەی ٧ ڕۆژەی م. عمر احمد خدر (بێ تەرککراوەکان)</h3>
          <p style="font-size:0.86rem;color:var(--muted);margin-bottom:12px;">کلیک لە هەر ڕۆژێک بکە کە تەواوت کرد تا لە ئەپەکەدا پاشەکەوت ببێت:</p>
          <div class="prog-bar" style="margin-bottom:14px;"><div class="prog-fill" style="width:${Math.round((daysCompleted/7)*100)}%"></div></div>
          ${SEVEN_DAY_PLAN.map(item => `
            <label class="day-check ${state.daysDone[item.id] ? "done" : ""}">
              <input type="checkbox" ${state.daysDone[item.id] ? "checked" : ""} onchange="window._toggleDay('${item.id}', this.checked)" />
              <div>
                <div style="font-weight:800;font-size:0.93rem;">${item.day}</div>
                <div style="font-size:0.84rem;color:var(--muted);"><b>ئەدەب:</b> ${item.adab} | <b>ڕێزمان/ڕەوانبێژی:</b> ${item.gram}</div>
              </div>
            </label>
          `).join("")}
        </div>
      </div>
    `;
  }
  window._appGo = switchTab;
  window._toggleDay = (id, checked) => {
    state.daysDone[id] = checked;
    saveState();
    renderHome();
  };

  // ==================== TAB 2: GRAMMAR ====================
  function renderGrammar() {
    const el = document.getElementById("tab-grammar");
    el.innerHTML = `
      <div class="section-head">
        <h2>📘 بەشی ڕێزمان (٥٠ نمرە) — هەموو یاسا ئاسانکراوەکان بە وێنەی بیرخەرەوەوە</h2>
        <span class="badge badge-gold">ک١ (م،مان،ت،تان،ی،یان) | ک٢ (م،ین،یت،ن،ø،ن) | ک٣ (م،ین،یت،ن،ات/ێت،ن) | ک٤ (ە،ن)</span>
      </div>
      <div class="filter-row">
        <button class="chip active" data-gfilter="all">هەموو بابەتەکان (${D.GRAMMAR_LESSONS.length})</button>
        <button class="chip" data-gfilter="وەرزی یەکەم">وەرزی یەکەم</button>
        <button class="chip" data-gfilter="وەرزی دووەم">وەرزی دووەم (بێ جێناوی سەربەخۆ)</button>
      </div>
      <div id="grammarList"></div>
    `;

    function drawList(filter) {
      const list = D.GRAMMAR_LESSONS.filter(g => filter === "all" || g.semester === filter);
      document.getElementById("grammarList").innerHTML = list.map(g => `
        <article class="lesson-card" id="${g.id}">
          <div class="lesson-top">
            <div>
              <div class="lesson-badges">
                <span class="badge badge-em">${g.semester}</span>
                <span class="badge badge-gold">${g.marksWeight}</span>
              </div>
              <h3 class="lesson-title">${g.title}</h3>
              <p class="lesson-summary">${g.summary}</p>
            </div>
            <figure class="ill-frame">
              <img src="${g.illustration}" alt="${esc(g.title)}" loading="lazy" />
              <figcaption class="ill-caption">💡 ${g.illustrationCaption}</figcaption>
            </figure>
          </div>
          <div class="lesson-body">
            ${g.rules.map(r => `
              <div class="rule-block">
                <h4>${r.heading}</h4>
                <ul>${r.points.map(pt => `<li>${pt}</li>`).join("")}</ul>
              </div>
            `).join("")}
            <div class="trap-box">
              <h4>⚠️ تەڵە بەناوبانگەکانی وزاری لەم بابەتەدا و چارەسەرەکانیان</h4>
              <ul>${g.traps.map(tr => `<li>${tr}</li>`).join("")}</ul>
            </div>
          </div>
        </article>
      `).join("");
    }
    drawList("all");
    el.querySelectorAll("[data-gfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        el.querySelectorAll("[data-gfilter]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        drawList(btn.dataset.gfilter);
      });
    });
  }

  // ==================== TAB 3: MUTATION LAB & CLITIC/VOWEL WIZARD ====================
  function renderLab() {
    const el = document.getElementById("tab-lab");
    let activeLabIdx = 0;
    let activeMutIdx = 0;

    el.innerHTML = `
      <div class="section-head">
        <h2>🧪 مەشقگەی گۆڕانکاریی یەک ڕستە + پشکنەری ١٠ چرکەیی</h2>
        <span class="badge badge-em">تەکنیکی داهێنراو بۆ ڕزگاربوون لە قورسترین تەڵەکانی ڕێزمان</span>
      </div>

      <div class="card" style="margin-bottom:22px;">
        <h3 style="font-size:1.15rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">🔄 مەشقگەی گۆڕینی یەک ڕستە (Sentence Mutation Lab)</h3>
        <div class="filter-row" id="labBaseBtns">
          ${D.MUTATION_LAB.map((m, i) => `<button class="chip ${i===0?"active":""}" data-lab="${i}">${m.title}</button>`).join("")}
        </div>
        <div id="labStage"></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="font-size:1.1rem;font-weight:800;color:var(--emerald);margin-bottom:8px;">🧭 پشکنەری ١٠ چرکەیی: ئەرکی جێناوی لکاو چییە؟</h3>
          <p style="font-size:0.86rem;color:var(--muted);margin-bottom:12px;">وەڵامی دوو پرسیاری خێرا بدەرەوە تا ئەرکی جێناوەکەت بە دڵنیاییەوە بۆ دیاری بکات:</p>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <label style="font-weight:700;font-size:0.9rem;">١. جۆر و دەمی کاری ڕستەکە چییە؟
              <select id="wizTense" style="width:100%;margin-top:5px;padding:9px;border-radius:10px;border:1.5px solid var(--border);font-family:inherit;font-weight:700;background:var(--surface-alt);color:var(--ink);">
                <option value="past_tr">ڕابردووی تێپەڕ (گرت، هێنا، نارد، ئاگادارکرد...)</option>
                <option value="pres_tr">ڕانەبردووی تێپەڕ (دەگرێت، دەهێنێت، دەنووسێت...)</option>
                <option value="intr">تێنەپەڕ (هات، گەیشت، دەچێت، دەرچوو...)</option>
                <option value="imp">داخوازی (بنووسە، وەرمگرە، بۆم بڵێ...)</option>
                <option value="pass">بکەرنادیار (تەواوکرا، چاپکران، دەنووسرێت...)</option>
              </select>
            </label>
            <label style="font-weight:700;font-size:0.9rem;">٢. جێناوەکە لە کوێی ڕستەکەدایە؟
              <select id="wizPos" style="width:100%;margin-top:5px;padding:9px;border-radius:10px;border:1.5px solid var(--border);font-family:inherit;font-weight:700;background:var(--surface-alt);color:var(--ink);">
                <option value="after_obj">دوای ناوی بەرکار / دوای نە / دوای دە / دوای بەشی ١ی کار (ک١)</option>
                <option value="after_prep">یەکسەر دوای ئامرازی پەیوەندی (بۆ، لێ، پێ، تێ)</option>
                <option value="end_verb_no_obj">لە کۆتایی کارەکە (ک٢ یان ک٣) و بەرکار ناو نییە</option>
                <option value="end_verb_with_obj">لە کۆتایی کارەکە (ک٢) و بەرکار ناوە و ئامرازی پەیوەندی نییە!</option>
                <option value="end_verb_with_prep">لە کۆتایی کارەکە (ک٢) و ئامرازی (بۆ/لێ/پێ) لە ڕستەکەدایە!</option>
                <option value="after_noun_poss">یەکسەر دوای ناوێک و هیچ ئامرازێکی پەیوەندی نییە</option>
              </select>
            </label>
            <button class="btn btn-primary" id="wizRunBtn">🔍 ئەرکەکەی دیاری بکە</button>
            <div id="wizOut" class="mut-result" style="display:none;"></div>
          </div>
        </div>

        <div class="card">
          <h3 style="font-size:1.1rem;font-weight:800;color:var(--emerald);margin-bottom:8px;">💎 پشکنەری خێرای پیتی بزوێنی (ە)</h3>
          <p style="font-size:0.86rem;color:var(--muted);margin-bottom:12px;">کلیک لە شێوەکەی بکە تا بزانیت چ جۆرە (ە)یەکە:</p>
          <div class="filter-row" id="eQuickBtns">
            <button class="chip" data-ekey="گوڵە سوورەکە = ناوی ناسراو + هاوەڵناوی چۆنیەتی ← ئامرازی دانەپاڵ!">ناوی ناسراو + هاوەڵناو</button>
            <button class="chip" data-ekey="گوڵەباخ / چەپکەگوڵ / ڕەشەبا = دوو وشەی پێکەوەلکاو ← ئامرازی لێکدان!">وشەی لێکدراو</button>
            <button class="chip" data-ekey="ببێتە سەهۆڵ (= بە) / هاتە لامان (= بۆ) ← ئامرازی پەیوەندی!">دوای کار لەجێی بۆ/بە</button>
            <button class="chip" data-ekey="کردە / بردە / کوشتە = قەدی چاوگ + (ە) ← پاشگری هاوەڵناوی کراوی داڕێژراو!">قەدی چاوگ + ە</button>
            <button class="chip" data-ekey="چاکە / سەوزە / سەدە / دەستە / پرسە ← پاشگر بۆ دروستکردنی وشەی نوێ!">هاوەڵناو/ناو/ڕەگ + ە</button>
            <button class="chip" data-ekey="ژنە هەژار بوو / کوڕە هەژارە = کورتکراوەی (ەکە) ← ئامرازی پێناسین!">کورتکراوەی (ەکە)</button>
            <button class="chip" data-ekey="کوڕە، بخوێنە! (دوای ناو + وێرگول) ← ئامرازی بانگکردن!">دوای ناو + بانگکردن</button>
            <button class="chip" data-ekey="بخوێنە / ببە = ٢ی تاکی داخوازی ← جێناوی لکاوی بکەر!">کۆتایی داخوازی</button>
            <button class="chip" data-ekey="ئەو چیڕۆکێ دنڤیسە (کرمانجیی سەروو) ← جێناوی بکەری ٣ی تاک!">کرمانجیی سەروو</button>
            <button class="chip" data-ekey="شەقڵاوە فێنکە (هیچ کاری سەرەکی نییە) ← کاری ناتەواو بۆ ئێستا!">کۆتایی ڕستەی بێ کار</button>
          </div>
          <div id="eQuickOut" class="autopsy-box" style="margin-top:8px;">کلیک لە هەر دۆخێکی سەرەوە بکە بۆ بینینی حوکمە دڵنیاکەی.</div>
        </div>
      </div>
    `;

    function drawLabStage() {
      const m = D.MUTATION_LAB[activeLabIdx];
      const cur = m.mutations[activeMutIdx] || m.mutations[0];
      document.getElementById("labStage").innerHTML = `
        <div class="rule-block">
          <div style="font-size:0.86rem;color:var(--muted);font-weight:700;">ڕستە بنەڕەتییەکە:</div>
          <div style="font-size:1.35rem;font-weight:800;color:var(--navy);margin:4px 0;">${m.base}</div>
          <div style="font-size:0.88rem;"><b>شیکاری بنەڕەت:</b> ${m.baseAnalysis}</div>
        </div>
        <div class="grid-3" style="margin-top:12px;">
          ${m.mutations.map((mt, idx) => `<button class="mut-btn ${idx===activeMutIdx?"active":""}" data-mut="${idx}">${mt.label}</button>`).join("")}
        </div>
        <div class="mut-result">
          <div class="badge badge-gold" style="margin-bottom:6px;">ئەنجامی گۆڕانکارییەکە</div>
          <div class="mut-sentence">${cur.result}</div>
          <div style="font-size:0.93rem;font-weight:700;">💡 ${cur.note}</div>
        </div>
      `;
      document.querySelectorAll("[data-mut]").forEach(b => {
        b.addEventListener("click", () => { activeMutIdx = Number(b.dataset.mut); drawLabStage(); });
      });
    }
    drawLabStage();

    el.querySelectorAll("[data-lab]").forEach(b => {
      b.addEventListener("click", () => {
        el.querySelectorAll("[data-lab]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        activeLabIdx = Number(b.dataset.lab);
        activeMutIdx = 0;
        drawLabStage();
      });
    });

    document.getElementById("wizRunBtn").addEventListener("click", () => {
      const t = document.getElementById("wizTense").value;
      const p = document.getElementById("wizPos").value;
      let res = "";
      if (t === "past_tr") {
        if (p === "after_obj") res = "🧲 ئەرک: <b>بکەرە (ک١)</b> — تەنها ئاگاداربە ئەگەر دوو جێناوی ک١ پێکەوە هاتن لەسەر بەرکار (وەک: کتێبەکە<b>ت</b><b>م</b>)، یەکەمیان دیارخەری ناوە و دووەمیان بکەرە!";
        else if (p === "after_prep") res = "🧲 ئەرک: <b>تەواوکەری بەیاریدەیە (ک١)</b> — وەک: بۆ<b>ت</b> نووسی. ئەگەر بەرکار لابرابێت و دوو جێناو هاتن (بۆ<b>م</b><b>ی</b> چاپکرد)، یەکەم ت.بەیاریدە و دووەم بکەرە!";
        else if (p === "end_verb_no_obj") res = "🧲 ئەرک: <b>بەرکارە (ک٢)</b> — وەک: هەڵیبژارد<b>ین</b>، دامان مەزراند<b>یت</b>!";
        else if (p === "end_verb_with_obj") res = "🔥 تەڵە گەورەکە! ئەرک: <b>دیارخەری ناوە (ک٢)</b> — وەک: نامەکەی نارد<b>ین</b>، نامەکەم گەیاند<b>یت</b>!";
        else if (p === "end_verb_with_prep") res = "🧲 ئەرک: <b>تەواوکەری بەیاریدەیە (ک٢)</b> — وەک: پرسیارەکانی بۆ چاپکرد<b>م</b>، دیارییەکەمان بۆ نارد<b>یت</b>!";
        else res = "🧲 ئەرک: <b>دیارخەری ناوە (ک١)</b> — وەک: کتێبەکە<b>ت</b>م هێنا.";
      } else if (t === "pres_tr") {
        if (p === "after_prep") res = "🧲 ئەرک: <b>تەواوکەری بەیاریدەیە (ک١)</b> — وەک: بۆ<b>یان</b> دەهێنم.";
        else if (p === "after_obj") res = "🧲 ئەگەر دوای (دە/نا/نە) یان بەشی ١ی کار بێت ← <b>بەرکارە (ک١)</b> (دە<b>م</b>ناسێت، هەڵ<b>ت</b>دەبژێرن). ئەگەر دوای بەرکار بێت و ئامرازی (بۆ/لێ/پێ) هەبێت ← <b>تەواوکەری بەیاریدەیە</b> (قەڵەمەکە<b>م</b> لێ دەبات)!";
        else if (p.startsWith("end_verb")) res = "🧲 ئەرک: <b>بکەرە (ک٣)</b> — لە ڕانەبردوودا جێناوی کۆتایی کار هەمیشە بکەرە!";
        else res = "🧲 ئەرک: <b>دیارخەری ناوە (ک١)</b>.";
      } else if (t === "intr") {
        if (p.startsWith("end_verb")) res = "🧲 ئەرک: <b>بکەرە (ک٢ یان ک٣)</b> — وەک: دەرچوو<b>ین</b>، دەچ<b>ێت</b>. (لە ڕابردووی تێنەپەڕی ٣ی تاکدا دەرناکەوێت ø!).";
        else if (p === "after_prep" || p === "after_obj") res = "🧲 ئەگەر ئامرازی (بۆ/لێ/پێ) هەبێت ← <b>تەواوکەری بەیاریدەیە (ک١)</b> (نامەکە<b>م</b> بۆ هات، لەوانەیە هەواڵەکە<b>ی</b> پێ گەیشتبێت)!";
        else res = "🧲 ئەرک: <b>دیارخەری ناوە (ک١)</b> — وەک: هاوڕێکە<b>م</b> چوو.";
      } else if (t === "imp") {
        if (p.startsWith("end_verb")) res = "🧲 ئەرک: <b>بکەرە (ک٤: ە، ن)</b> — تەنها کەسی دووەم!";
        else if (p === "after_prep") res = "🧲 ئەرک: <b>تەواوکەری بەیاریدەیە (ک١ بێ ت/تان)</b> — بۆ<b>م</b> بخوێنەوە.";
        else if (p === "after_obj") res = "🧲 دوای (بـ) یان بەشی ١ی کار ← <b>بەرکارە</b> (ب<b>م</b>بەخشە، وەر<b>م</b>گرە)؛ دوای بەرکار لەگەڵ (بۆ/پێ) ← <b>تەواوکەری بەیاریدە</b> (داڕشتنەکە<b>م</b> بۆ بخوێنەوە).";
        else res = "🧲 ئەرک: <b>دیارخەری ناوە (ک١)</b> — پەیامەکە<b>مان</b> بگەیەنن.";
      } else {
        if (p.startsWith("end_verb")) res = "🧲 ئەرک: <b>جێگری بکەرە</b> (لە کاری بکەرنادیاردا بکەر بوونی نییە!).";
        else if (p === "after_prep" || p === "after_obj") res = "🧲 ئەرک: <b>تەواوکەری بەیاریدەیە (ک١)</b> — وەک: پڕۆژەکە<b>یان</b> بۆ تەواوکرا (وزاری ٢٠٢٦ خ٢ پ٨)!";
        else res = "🧲 ئەرک: <b>دیارخەری ناوە (ک١)</b> — وەک: گوندەکە<b>تان</b> ئاوەدانکرایەوە.";
      }
      const box = document.getElementById("wizOut");
      box.style.display = "block";
      box.innerHTML = `<div style="font-size:0.96rem;line-height:1.8;">${res}</div>`;
    });

    el.querySelectorAll("#eQuickBtns .chip").forEach(c => {
      c.addEventListener("click", () => {
        el.querySelectorAll("#eQuickBtns .chip").forEach(x => x.classList.remove("active"));
        c.classList.add("active");
        document.getElementById("eQuickOut").innerHTML = `<b>✅ ئەنجام:</b> ${c.dataset.ekey}`;
      });
    });
  }

  // ==================== TAB 4: LITERATURE & POETS GALLERY ====================
  function renderLiterature() {
    const el = document.getElementById("tab-literature");
    const eras = ["هەموو", "١٩٣٩–١٩٥٨", "١٩٥٨–١٩٧٠", "١٩٧٠–١٩٧٥", "١٩٧٥–١٩٩١", "ڕەخنەی کلاسیک", "بۆ لەبەرکردن ⭐"];
    el.innerHTML = `
      <div class="section-head">
        <h2>📚 بەشی ئەدەب (٤٠ نمرە) — وێنەی شاعیران، پوختەی ٤ بەشەکە و خشتەی بەرهەمەکان</h2>
        <span class="badge badge-gold">تێبینی: بەشی «ڕۆمان» تەرککراوە و لابراوە</span>
      </div>

      <h3 style="font-size:1.2rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">🖼️ گەلەریی وێنەی شاعیران و شیعرە لەبەرکراوەکان (${D.POETS.length} شاعیر و ئەدیب)</h3>
      <div class="filter-row" id="poetFilterRow">
        ${eras.map((er, i) => `<button class="chip ${i===0?"active":""}" data-pera="${er}">${er}</button>`).join("")}
      </div>
      <div class="grid-3" id="poetsGrid" style="margin-bottom:30px;"></div>

      <h3 style="font-size:1.2rem;font-weight:800;color:var(--emerald);margin:24px 0 12px;">📖 پوختەی ئاسانکراوی هەر ٤ بەشەکەی ئەدەب</h3>
      <div id="litUnitsBox"></div>

      <div class="card" style="margin-top:26px;">
        <div class="section-head" style="margin-bottom:12px;">
          <h3 style="font-size:1.18rem;font-weight:800;color:var(--emerald);">🗂️ خشتەی گەڕانکاری هەموو بەرهەم و نووسەرەکان (${D.WORKS_TABLE.length} بەرهەم)</h3>
          <input type="text" id="worksFilterInput" placeholder="بگەڕێ بەپێی ناوی بەرهەم، نووسەر یان ساڵ..." style="padding:8px 14px;border-radius:10px;border:1.5px solid var(--border);font-family:inherit;min-width:260px;background:var(--surface-alt);color:var(--ink);" />
        </div>
        <div class="table-wrap">
          <table class="k-table">
            <thead><tr><th>#</th><th>ناوی بەرهەم</th><th>نووسەر / خاوەن</th><th>ساڵ / سەردەم</th><th>خانە و جۆری بەرهەم</th></tr></thead>
            <tbody id="worksTableBody"></tbody>
          </table>
        </div>
      </div>
    `;

    function drawPoets(eraFilter) {
      const list = D.POETS.filter(p => {
        if (eraFilter === "هەموو") return true;
        if (eraFilter === "بۆ لەبەرکردن ⭐") return p.memorize;
        return p.era.includes(eraFilter) || (eraFilter === "١٩٣٩–١٩٥٨" && p.era === "١٩٣٩–١٩٧٠") || (eraFilter === "١٩٥٨–١٩٧٠" && p.era === "١٩٣٩–١٩٧٠") || (eraFilter === "١٩٧٠–١٩٧٥" && p.era === "١٩٧٠–١٩٩١") || (eraFilter === "١٩٧٥–١٩٩١" && p.era === "١٩٧٠–١٩٩١");
      });
      document.getElementById("poetsGrid").innerHTML = list.map(p => {
        const initials = p.name.trim().slice(0, 2);
        return `
          <article class="poet-card" id="poet-${p.id}">
            <div class="poet-header">
              <img class="poet-avatar" src="${p.img}" alt="${esc(p.name)}" loading="lazy"
                   onerror="this.outerHTML='<div class=\\'poet-avatar-fallback\\'>${esc(initials)}</div>'" />
              <div>
                <div class="poet-name">${p.name}</div>
                <div class="poet-poem-title">${p.poemTitle}</div>
                <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap;">
                  <span class="badge badge-em">${p.era}</span>
                  ${p.memorize ? `<span class="badge badge-gold">⭐ بۆ لەبەرکردن</span>` : ""}
                </div>
              </div>
            </div>
            <div class="poet-body">
              <div class="poet-role"><b>خاڵی وزاری:</b> ${p.role}</div>
              <div class="verse-box">${esc(p.verse)}</div>
            </div>
          </article>
        `;
      }).join("");
    }
    drawPoets("هەموو");
    el.querySelectorAll("[data-pera]").forEach(b => {
      b.addEventListener("click", () => {
        el.querySelectorAll("[data-pera]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        drawPoets(b.dataset.pera);
      });
    });

    document.getElementById("litUnitsBox").innerHTML = D.LIT_UNITS.map(u => `
      <div class="card" style="margin-bottom:18px;" id="${u.id}">
        <div class="section-head" style="margin-bottom:10px;">
          <h3 style="font-size:1.18rem;font-weight:800;color:var(--navy);">${u.title}</h3>
          <span class="badge badge-gold">${u.weight}</span>
        </div>
        ${u.cards.map(c => `
          <div class="rule-block">
            <h4>${c.heading}</h4>
            <ul>${c.bullets.map(b => `<li>${b}</li>`).join("")}</ul>
          </div>
        `).join("")}
      </div>
    `).join("");

    function drawWorks(q) {
      const term = (q || "").trim();
      const rows = D.WORKS_TABLE.filter(w => !term || (w.title + " " + w.author + " " + w.year + " " + w.type).includes(term));
      document.getElementById("worksTableBody").innerHTML = rows.map((w, i) => `
        <tr><td>${i+1}</td><td><b>${w.title}</b></td><td>${w.author}</td><td>${w.year}</td><td><span class="badge badge-em">${w.type}</span></td></tr>
      `).join("");
    }
    drawWorks("");
    document.getElementById("worksFilterInput").addEventListener("input", e => drawWorks(e.target.value));
  }

  // ==================== TAB 5: RHETORIC ====================
  function renderRhetoric() {
    const el = document.getElementById("tab-rhetoric");
    el.innerHTML = `
      <div class="section-head">
        <h2>🎨 بەشی ڕەوانبێژی (١٠ نمرە) — هەر ٦ هونەرەکە بە وێنەی ڕوونکەرەوەی ئیلیسترەیشنەوە</h2>
        <span class="badge badge-gold">٥ پرسیاری مسۆگەر لە وزاری (پ٤٦–٥٠)</span>
      </div>

      <div class="card" style="margin-bottom:24px;">
        <h3 style="font-size:1.12rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">🔑 خشتەی کردنەوەی کۆدی پێناسە ناڕاستەوخۆکانی وزاری</h3>
        <div class="table-wrap">
          <table class="k-table">
            <thead><tr><th>دەستەواژەی ناو پرسیاری وزاری</th><th>واتای ڕاستەقینە</th><th>نموونەی خێرا</th></tr></thead>
            <tbody>
              ${D.RHETORIC_ROSETTA.map(r => `<tr><td>${r.code}</td><td><span class="badge badge-gold">${r.meaning}</span></td><td>${r.example}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${D.RHETORIC_ARTS.map(a => `
        <article class="lesson-card" id="${a.id}">
          <div class="lesson-top">
            <div>
              <div class="lesson-badges">
                <span class="badge badge-em">${a.semester}</span>
                <span class="badge badge-vi">ڕەوانبێژی</span>
              </div>
              <h3 class="lesson-title">${a.title}</h3>
              <p class="lesson-summary">${a.definition}</p>
              <div style="margin-top:12px;">
                ${a.types.map(tp => `<div class="rule-block" style="margin-bottom:8px;padding:10px 14px;"><h4>${tp.name}</h4><div style="font-size:0.9rem;">${tp.rule}</div></div>`).join("")}
              </div>
            </div>
            <figure class="ill-frame">
              <img src="${a.illustration}" alt="${esc(a.title)}" loading="lazy" />
              <figcaption class="ill-caption">🎨 ${a.illustrationCaption}</figcaption>
            </figure>
          </div>
          <div class="lesson-body">
            <h4 style="font-size:1rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">📜 دێڕە شیعرە گرنگەکان و تەکنیکە شاردراوەکان (پشکنینی فرەهونەر)</h4>
            ${a.verses.map(v => `
              <div class="rhet-verse-card">
                <div class="rhet-verse-text">${v.text} <span style="font-size:0.84rem;color:var(--muted);font-weight:700;">(${v.poet})</span></div>
                <div class="rhet-tags">
                  ${v.devices.map(dv => `<span class="badge badge-em">✨ ${dv}</span>`).join("")}
                </div>
                <div class="rhet-note">⚠️ ${v.trapNote}</div>
              </div>
            `).join("")}
          </div>
        </article>
      `).join("")}
    `;
  }

  // ==================== TAB 6: TRAP RADAR ====================
  function renderRadar() {
    let curCat = "all";
    let onlyWrong = false;
    const el = document.getElementById("tab-radar");

    function draw() {
      const catStats = D.TRAP_CATEGORIES.filter(c => c.id !== "all").map(c => {
        const qs = D.TRAP_QUESTIONS.filter(q => q.cat === c.id);
        const answered = qs.filter(q => state.radarAnswers[q.id] !== undefined);
        const right = answered.filter(q => state.radarAnswers[q.id] === q.ans);
        return { ...c, total: qs.length, answered: answered.length, right: right.length };
      });

      let qs = D.TRAP_QUESTIONS.filter(q => curCat === "all" || q.cat === curCat);
      if (onlyWrong) qs = qs.filter(q => state.radarAnswers[q.id] !== undefined && state.radarAnswers[q.id] !== q.ans);

      el.innerHTML = `
        <div class="section-head">
          <h2>🎯 ڕاداری تەڵەکانی وزاری (Trap-Radar Diagnostic Engine)</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn ${onlyWrong?"btn-danger":"btn-outline"}" id="radarOnlyWrongBtn">🔥 تەنها ئەو تەڵانەی تیایدا هەڵەم کرد</button>
            <button class="btn btn-outline" id="radarResetBtn">🔄 سفرکردنەوەی ڕادار</button>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px;">
          <h3 style="font-size:1.05rem;font-weight:800;color:var(--emerald);margin-bottom:10px;">📊 نەخشەی بەرگریت بەرامبەر ٨ جۆرە تەڵەکەی وزاری</h3>
          <div class="grid-4">
            ${catStats.map(cs => {
              const pct = cs.answered ? Math.round((cs.right / cs.answered) * 100) : 0;
              return `
                <div style="padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface-alt);">
                  <div style="font-weight:800;font-size:0.86rem;">${cs.icon} ${cs.name}</div>
                  <div style="font-size:0.8rem;color:var(--muted);margin-top:2px;">وەڵامدراوە: ${cs.answered}/${cs.total} | ڕاست: <b>${cs.right}</b> (${cs.answered ? pct+"%" : "—"})</div>
                  <div class="prog-bar"><div class="prog-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="filter-row">
          ${D.TRAP_CATEGORIES.map(c => `<button class="chip ${curCat===c.id?"active":""}" data-rcat="${c.id}">${c.icon} ${c.name}</button>`).join("")}
        </div>

        ${qs.length === 0 ? `<div class="card" style="text-align:center;padding:34px;"><b>🎉 هیچ هەڵەیەکی تۆمارکراو نییە لەم پۆلەدا!</b></div>` :
          qs.map((q, idx) => {
            const chosen = state.radarAnswers[q.id];
            const isAns = chosen !== undefined;
            const letters = ["A", "B", "C", "D"];
            return `
              <div class="q-card">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                  <span class="badge badge-red">⚠️ ${q.trapLabel}</span>
                  <span class="badge badge-em">پرسیاری #${idx+1}</span>
                </div>
                <div class="q-stem">${q.q}</div>
                <div class="opts-grid">
                  ${q.opts.map((opt, oi) => {
                    let cls = "opt-btn";
                    if (isAns) {
                      if (oi === q.ans) cls += " correct";
                      else if (oi === chosen) cls += " wrong";
                    }
                    return `<button class="${cls}" data-rq="${q.id}" data-ropt="${oi}"><span class="opt-letter">${letters[oi]}</span><span>${opt}</span></button>`;
                  }).join("")}
                </div>
                ${isAns ? `
                  <div class="autopsy-box">
                    <b>${chosen === q.ans ? "✅ نایابە! لەم تەڵەیە ڕزگارت بوو:" : "❌ ئاگاداربە! کەوتیتە ناو تەڵەکە — شیکار:"}</b>
                    <div style="margin-top:5px;">${q.diagnosis}</div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")
        }
      `;

      el.querySelectorAll("[data-rcat]").forEach(b => b.addEventListener("click", () => { curCat = b.dataset.rcat; draw(); }));
      el.querySelectorAll("[data-rq]").forEach(b => b.addEventListener("click", () => {
        state.radarAnswers[b.dataset.rq] = Number(b.dataset.ropt);
        saveState();
        draw();
      }));
      document.getElementById("radarOnlyWrongBtn").addEventListener("click", () => { onlyWrong = !onlyWrong; draw(); });
      document.getElementById("radarResetBtn").addEventListener("click", () => {
        state.radarAnswers = {};
        saveState();
        draw();
        showToast("🔄 ئاماری ڕاداری تەڵەکان سفر کرایەوە.");
      });
    }
    draw();
  }

  // ==================== TAB 7: SMART FLASHCARDS + ANKI + CONFUSABLE PAIRS ====================
  function renderFlashcards() {
    let deckIdx = 0;
    let cardIdx = 0;
    let flipped = false;
    const el = document.getElementById("tab-flashcards");

    function exportAnkiCSV() {
      const lines = ["Front,Back,Deck"];
      D.FLASHCARD_DECKS.forEach(dk => {
        dk.cards.forEach(c => {
          const f = '"' + c.front.replace(/"/g, '""').replace(/\n/g, "<br>") + '"';
          const b = '"' + c.back.replace(/"/g, '""').replace(/\n/g, "<br>") + '"';
          const d = '"' + dk.title.replace(/"/g, '""') + '"';
          lines.push(`${f},${b},${d}`);
        });
      });
      const csvText = "\uFEFF" + lines.join("\r\n");
      if (window.AndroidBridge && typeof window.AndroidBridge.shareCsv === "function") {
        window.AndroidBridge.shareCsv("Kurdi12_Anki_Flashcards.csv", csvText);
        showToast("📤 پاکێجی کارتی Anki (.csv) ئامادەیە بۆ هاوبەشکردن و ناردن بۆ AnkiDroid!");
        return;
      }
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Kurdi12_Anki_Flashcards_OmarAhmadKhidr.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("✅ پاکێجی کارتی Anki (.csv) داگیرا — ئامادەیە بۆ Import!");
    }

    function draw() {
      const deck = D.FLASHCARD_DECKS[deckIdx];
      const card = deck.cards[cardIdx];
      const key = `${deck.id}_${cardIdx}`;
      const st = state.fcStatus[key] || "";
      const knownInDeck = deck.cards.filter((_, i) => state.fcStatus[`${deck.id}_${i}`] === "known").length;

      el.innerHTML = `
        <div class="section-head">
          <h2>🃏 کارتی ژیرانەی دووبارەکردنەوەی مەودادار + پاکێجی Anki</h2>
          <button class="btn btn-gold" id="exportAnkiBtn">📥 داگرتنی هەموو کارتەکان بۆ Anki (.CSV)</button>
        </div>

        <div class="filter-row">
          ${D.FLASHCARD_DECKS.map((dk, i) => `
            <button class="chip ${i===deckIdx?"active":""}" data-dk="${i}">${dk.title} (${dk.cards.length})</button>
          `).join("")}
        </div>

        <div class="card" style="margin-bottom:26px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <h3 style="font-size:1.1rem;font-weight:800;color:var(--emerald);">${deck.title}</h3>
              <div style="font-size:0.85rem;color:var(--muted);">${deck.subtitle}</div>
            </div>
            <span class="badge badge-gold">کارت ${cardIdx+1} لە ${deck.cards.length} | لەبەرکراو: ${knownInDeck}/${deck.cards.length}</span>
          </div>
          <div class="prog-bar"><div class="prog-fill" style="width:${Math.round((knownInDeck/deck.cards.length)*100)}%"></div></div>

          <div class="fc-stage">
            <div class="fc-card ${flipped?"flipped":""}" id="fcFlipBox">
              <div class="fc-face fc-front">
                <span class="badge badge-em" style="margin-bottom:12px;">پرسیار / نیوەدێڕ ${st==="known"?"✅":st==="hard"?"🔥":""}</span>
                <div class="fc-text">${esc(card.front)}</div>
                <div class="fc-hint">👆 کلیک لەسەر کارتەکە بکە بۆ هەڵدانەوەی وەڵامەکە</div>
              </div>
              <div class="fc-face fc-back">
                <span class="badge badge-gold" style="margin-bottom:12px;">وەڵامی تەواو و ورد</span>
                <div class="fc-text">${esc(card.back)}</div>
                <div class="fc-hint">ئاستی بیرکەوتنەوەت لە خوارەوە هەڵبژێرە</div>
              </div>
            </div>
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <button class="btn btn-outline" id="fcPrev">➡️ کارتی پێشوو</button>
            <button class="btn btn-primary" id="fcKnown">✅ بەباشی دەیزانم</button>
            <button class="btn btn-gold" id="fcReview">🔄 پێویستی بە پێداچوونەوەیە</button>
            <button class="btn btn-danger" id="fcHard">🔥 قورسە (دووبارە)</button>
            <button class="btn btn-outline" id="fcNext">⬅️ کارتی داهاتوو</button>
          </div>
        </div>

        <div class="section-head">
          <h2>⚔️ گۆڕەپانی «دووئەوانە تێکەڵ مەکە!» (١٦ جووتی سەرلێشێوێنەری وزاری)</h2>
        </div>
        <div class="grid-2">
          ${D.CONFUSABLE_PAIRS.map(p => `
            <div class="pair-card">
              <div style="padding:8px 14px;background:var(--navy);color:#FFF;font-size:0.82rem;font-weight:800;">⚡ جیاوازیی ورد — ${p.branch}</div>
              <div class="pair-grid">
                <div class="pair-side pair-left">
                  <div class="pair-title">${p.leftTitle}</div>
                  <div class="pair-desc">${p.leftDesc}</div>
                </div>
                <div class="pair-side pair-right">
                  <div class="pair-title">${p.rightTitle}</div>
                  <div class="pair-desc">${p.rightDesc}</div>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      `;

      document.getElementById("exportAnkiBtn").addEventListener("click", exportAnkiCSV);
      el.querySelectorAll("[data-dk]").forEach(b => b.addEventListener("click", () => {
        deckIdx = Number(b.dataset.dk); cardIdx = 0; flipped = false; draw();
      }));
      document.getElementById("fcFlipBox").addEventListener("click", () => {
        flipped = !flipped;
        document.getElementById("fcFlipBox").classList.toggle("flipped", flipped);
      });
      document.getElementById("fcPrev").addEventListener("click", () => {
        cardIdx = (cardIdx - 1 + deck.cards.length) % deck.cards.length; flipped = false; draw();
      });
      document.getElementById("fcNext").addEventListener("click", () => {
        cardIdx = (cardIdx + 1) % deck.cards.length; flipped = false; draw();
      });
      function markCard(val) {
        state.fcStatus[key] = val;
        saveState();
        cardIdx = (cardIdx + 1) % deck.cards.length;
        flipped = false;
        draw();
      }
      document.getElementById("fcKnown").addEventListener("click", () => markCard("known"));
      document.getElementById("fcReview").addEventListener("click", () => markCard("review"));
      document.getElementById("fcHard").addEventListener("click", () => markCard("hard"));
    }
    draw();
  }

  // ==================== TAB 8: 50-Q PREDICTED EXAM + SOMA + AUTOPSY ====================
  let examTimerSec = 180 * 60;
  let examTimerHandle = null;
  let examFilter = "all"; // all | wrong | ڕێزمان | ئەدەب | ڕەوانبێژی

  function formatTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  }

  function renderExam() {
    const el = document.getElementById("tab-exam");
    const letters = ["A", "B", "C", "D"];

    function calcScores() {
      let tot = 0, g = 0, l = 0, r = 0;
      D.EXAM_50Q.forEach(q => {
        if (state.examAnswers[q.num] === q.ans) {
          tot += 2;
          if (q.branch === "ڕێزمان") g += 2;
          else if (q.branch === "ئەدەب") l += 2;
          else r += 2;
        }
      });
      return { tot, g, l, r };
    }

    function draw() {
      const answeredCount = Object.keys(state.examAnswers).length;
      const sc = calcScores();
      const filteredQs = D.EXAM_50Q.filter(q => {
        if (examFilter === "all") return true;
        if (examFilter === "wrong") return state.examSubmitted && state.examAnswers[q.num] !== q.ans;
        return q.branch === examFilter;
      });

      el.innerHTML = `
        <div class="section-head">
          <h2>📝 تاقیکردنەوەی نموونەیی ٥٠ پرسیاریی پێشبینیکراو (٢٠٢٦–٢٠٢٧) + پەڕەی سۆما</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${!state.examSubmitted ? `<button class="btn btn-primary" id="submitExamBtn">✅ تەواوکردن و هەڵسەنگاندنی سۆما (${answeredCount}/50)</button>` : ""}
            <button class="btn btn-outline" id="resetExamBtn">🔄 تاقیکردنەوەی نوێ</button>
            <button class="btn btn-navy" id="printExamBtn">🖨️ چاپکردنی تاقیکردنەوە / PDF</button>
          </div>
        </div>

        ${state.examSubmitted ? `
          <div class="card" style="margin-bottom:20px;border:2px solid var(--gold);background:linear-gradient(135deg, var(--emerald-soft), var(--gold-soft));">
            <h3 style="font-size:1.35rem;font-weight:800;color:var(--navy);margin-bottom:12px;">🏆 ئەنجامی تاقیکردنەوەکەت: ${sc.tot} لە ١٠٠</h3>
            <div class="grid-4">
              <div class="stat-card"><div class="stat-ico">📘</div><div><div class="stat-val">${sc.g} / 50</div><div class="stat-lbl">نمرەی ڕێزمان</div></div></div>
              <div class="stat-card"><div class="stat-ico">📚</div><div><div class="stat-val">${sc.l} / 40</div><div class="stat-lbl">نمرەی ئەدەب</div></div></div>
              <div class="stat-card"><div class="stat-ico">🎨</div><div><div class="stat-val">${sc.r} / 10</div><div class="stat-lbl">نمرەی ڕەوانبێژی</div></div></div>
              <div class="stat-card"><div class="stat-ico">🎯</div><div><div class="stat-val">${sc.tot >= 90 ? "نایاب!" : sc.tot >= 75 ? "زۆر باشە" : "پێداچوونەوە بکە"}</div><div class="stat-lbl">ئاستی گشتی</div></div></div>
            </div>
            <p style="font-size:0.9rem;margin-top:10px;font-weight:700;">💡 لە ژێر هەموو پرسیارێکدا <b>شیکاری تەواوی هەر ٤ بژاردەکە (بۆچی ڕاستە و بۆچی سێیەکەی تر هەڵەن)</b> کرایەوە!</p>
          </div>
        ` : ""}

        <div class="filter-row">
          <button class="chip ${examFilter==="all"?"active":""}" data-ef="all">هەموو پرسیارەکان (٥٠)</button>
          <button class="chip ${examFilter==="ڕێزمان"?"active":""}" data-ef="ڕێزمان">📘 ڕێزمان (١–٢٥)</button>
          <button class="chip ${examFilter==="ئەدەب"?"active":""}" data-ef="ئەدەب">📚 ئەدەب (٢٦–٤٥)</button>
          <button class="chip ${examFilter==="ڕەوانبێژی"?"active":""}" data-ef="ڕەوانبێژی">🎨 ڕەوانبێژی (٤٦–٥٠)</button>
          ${state.examSubmitted ? `<button class="chip ${examFilter==="wrong"?"active":""}" data-ef="wrong">❌ تەنها هەڵەکانم (${50 - sc.tot/2})</button>` : ""}
        </div>

        <div class="exam-layout">
          <div>
            ${filteredQs.map(q => {
              const chosen = state.examAnswers[q.num];
              return `
                <div class="q-card" id="exq-${q.num}">
                  <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                    <span class="badge badge-em">پرسیاری ${q.num} — ${q.branch} (٢ نمرە)</span>
                    <span class="badge badge-gold">🎯 ${q.tag}</span>
                  </div>
                  <div class="q-stem">${q.q}</div>
                  <div class="opts-grid">
                    ${q.opts.map((opt, oi) => {
                      let cls = "opt-btn";
                      if (!state.examSubmitted) {
                        if (chosen === oi) cls += " selected";
                      } else {
                        if (oi === q.ans) cls += " correct";
                        else if (chosen === oi) cls += " wrong";
                      }
                      return `<button class="${cls}" data-eq="${q.num}" data-eopt="${oi}"><span class="opt-letter">${letters[oi]}</span><span>${opt}</span></button>`;
                    }).join("")}
                  </div>
                  ${state.examSubmitted ? `
                    <div class="autopsy-box">
                      <b>${chosen === q.ans ? "✅ وەڵامەکەت ڕاستە!" : "❌ وەڵامی دروست (" + letters[q.ans] + ")ـە"} — شیکاری هەر چوار بژاردەکە:</b>
                      <ul>${q.autopsy.map(a => `<li>${a}</li>`).join("")}</ul>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>

          <!-- INTERACTIVE SOMA OMR SHEET (Desktop Sticky + Android Slide-Up Sheet) -->
          <div class="soma-backdrop ${somaDrawerOpen ? "open" : ""}" id="somaBackdrop"></div>
          <aside class="soma-panel ${somaDrawerOpen ? "open" : ""}" id="somaPanel">
            <div class="soma-head" style="position:relative;">
              <button type="button" class="soma-close-btn" id="closeSomaBtn" aria-label="داخستن">✖</button>
              <div style="font-weight:800;font-size:1.02rem;color:#F7DA8C;">📋 پەڕەی سۆما (OMR)</div>
              <div style="font-size:0.8rem;color:rgba(235,245,242,0.85);">وەڵامدراوە: ${answeredCount} / ٥٠</div>
              <div class="soma-timer" id="somaTimer">${formatTime(examTimerSec)}</div>
              <div style="margin-top:6px;display:flex;gap:6px;justify-content:center;">
                <button class="chip" id="timerToggleBtn" style="padding:3px 10px;font-size:0.76rem;">${examTimerHandle ? "⏸️ وەستان" : "▶️ دەستپێکی کاتژمێر"}</button>
              </div>
            </div>
            <div>
              ${D.EXAM_50Q.map(q => {
                const chosen = state.examAnswers[q.num];
                return `
                  <div class="soma-row" data-jump="${q.num}">
                    <span style="font-weight:800;width:28px;direction:ltr;text-align:center;">${q.num}</span>
                    <div class="soma-bubbles">
                      ${letters.map((lt, oi) => {
                        let bcls = "bubble";
                        if (!state.examSubmitted) {
                          if (chosen === oi) bcls += " filled";
                        } else {
                          if (oi === q.ans) bcls += " b-ok";
                          else if (chosen === oi) bcls += " b-bad";
                        }
                        return `<span class="${bcls}">${lt}</span>`;
                      }).join("")}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </aside>
        </div>

        <button type="button" class="soma-fab" id="somaFab">
          <span>📋 سۆما (${answeredCount}/50)</span>
          <span style="direction:ltr;opacity:0.9;" id="somaFabTimer">${formatTime(examTimerSec)}</span>
        </button>
      `;

      el.querySelectorAll("[data-ef]").forEach(b => b.addEventListener("click", () => { examFilter = b.dataset.ef; draw(); }));
      el.querySelectorAll("[data-eq]").forEach(b => b.addEventListener("click", () => {
        if (state.examSubmitted) return;
        state.examAnswers[Number(b.dataset.eq)] = Number(b.dataset.eopt);
        saveState();
        draw();
      }));
      el.querySelectorAll("[data-jump]").forEach(r => r.addEventListener("click", () => {
        somaDrawerOpen = false;
        const sp = document.getElementById("somaPanel");
        const sb = document.getElementById("somaBackdrop");
        if (sp) sp.classList.remove("open");
        if (sb) sb.classList.remove("open");
        const target = document.getElementById("exq-" + r.dataset.jump);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      }));
      const somaFab = document.getElementById("somaFab");
      const somaBackdrop = document.getElementById("somaBackdrop");
      const closeSomaBtn = document.getElementById("closeSomaBtn");
      function toggleSoma(open) {
        somaDrawerOpen = open;
        const sp = document.getElementById("somaPanel");
        const sb = document.getElementById("somaBackdrop");
        if (sp) sp.classList.toggle("open", open);
        if (sb) sb.classList.toggle("open", open);
      }
      if (somaFab) somaFab.addEventListener("click", () => toggleSoma(true));
      if (somaBackdrop) somaBackdrop.addEventListener("click", () => toggleSoma(false));
      if (closeSomaBtn) closeSomaBtn.addEventListener("click", () => toggleSoma(false));
      const printBtn = document.getElementById("printExamBtn");
      if (printBtn) printBtn.addEventListener("click", () => {
        if (window.AndroidBridge && typeof window.AndroidBridge.printPage === "function") {
          window.AndroidBridge.printPage();
        } else {
          window.print();
        }
      });
      const subBtn = document.getElementById("submitExamBtn");
      if (subBtn) subBtn.addEventListener("click", () => {
        state.examSubmitted = true;
        const s = calcScores();
        if (state.examBestScore === null || s.tot > state.examBestScore) state.examBestScore = s.tot;
        if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
        saveState();
        draw();
        window.scrollTo({ top: 0, behavior: "smooth" });
        showToast(`🏆 ئەنجامەکەت دەرچوو: ${s.tot} لە ١٠٠!`);
      });
      document.getElementById("resetExamBtn").addEventListener("click", () => {
        state.examAnswers = {};
        state.examSubmitted = false;
        examFilter = "all";
        examTimerSec = 180 * 60;
        if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
        saveState();
        draw();
        showToast("🔄 پەڕەی تاقیکردنەوە و سۆما نوێ کرایەوە.");
      });
      document.getElementById("timerToggleBtn").addEventListener("click", () => {
        if (examTimerHandle) {
          clearInterval(examTimerHandle); examTimerHandle = null;
        } else {
          examTimerHandle = setInterval(() => {
            if (examTimerSec > 0) examTimerSec--;
            const tm = document.getElementById("somaTimer");
            if (tm) tm.textContent = formatTime(examTimerSec);
            const ftm = document.getElementById("somaFabTimer");
            if (ftm) ftm.textContent = formatTime(examTimerSec);
          }, 1000);
        }
        draw();
      });
    }
    draw();
  }

  // ==================== GLOBAL INSTANT SEARCH ====================
  const searchInput = document.getElementById("globalSearch");
  const searchBox = document.getElementById("searchResultsBox");
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim();
    if (q.length < 2) { searchBox.style.display = "none"; return; }
    const hits = [];
    D.GRAMMAR_LESSONS.forEach(g => {
      const hay = g.title + " " + g.summary + " " + g.rules.map(r => r.heading + " " + r.points.join(" ")).join(" ") + " " + g.traps.join(" ");
      if (hay.includes(q)) hits.push({ tab: "grammar", anchor: g.id, badge: "ڕێزمان", title: g.title, sub: g.summary.slice(0, 95) });
    });
    D.POETS.forEach(p => {
      if ((p.name + " " + p.poemTitle + " " + p.role + " " + p.verse).includes(q)) {
        hits.push({ tab: "literature", anchor: "poet-" + p.id, badge: "شاعیر", title: p.name + " — " + p.poemTitle, sub: p.role.slice(0, 95) });
      }
    });
    D.WORKS_TABLE.forEach(w => {
      if ((w.title + " " + w.author + " " + w.type + " " + w.year).includes(q)) {
        hits.push({ tab: "literature", anchor: "worksFilterInput", badge: "بەرهەم", title: w.title + " (" + w.author + ")", sub: w.type + " — " + w.year });
      }
    });
    D.RHETORIC_ARTS.forEach(a => {
      const hay = a.title + " " + a.definition + " " + a.verses.map(v => v.text + " " + v.devices.join(" ")).join(" ");
      if (hay.includes(q)) hits.push({ tab: "rhetoric", anchor: a.id, badge: "ڕەوانبێژی", title: a.title, sub: a.definition.slice(0, 95) });
    });

    searchBox.style.display = "block";
    if (!hits.length) {
      searchBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><span>هیچ ئەنجامێک بۆ «<b>${esc(q)}</b>» نەدۆزرایەوە.</span><button class="chip" id="closeSr">✖ داخستن</button></div>`;
    } else {
      searchBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <b>🔍 ${hits.length} ئەنجام بۆ «${esc(q)}»</b>
          <button class="chip" id="closeSr">✖ داخستن</button>
        </div>
        ${hits.slice(0, 10).map((h, i) => `
          <div class="sr-item" data-sri="${i}">
            <span class="badge badge-gold">${h.badge}</span> <b>${esc(h.title)}</b>
            <div style="font-size:0.83rem;color:var(--muted);">${esc(h.sub)}...</div>
          </div>
        `).join("")}
      `;
      searchBox.querySelectorAll("[data-sri]").forEach(item => {
        item.addEventListener("click", () => {
          const h = hits[Number(item.dataset.sri)];
          searchBox.style.display = "none";
          switchTab(h.tab);
          setTimeout(() => {
            const node = document.getElementById(h.anchor);
            if (node) node.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 120);
        });
      });
    }
    const closeBtn = document.getElementById("closeSr");
    if (closeBtn) closeBtn.addEventListener("click", () => { searchBox.style.display = "none"; searchInput.value = ""; });
  });

  // ==================== INITIAL RENDER ====================
  renderHome();
  renderGrammar();
  renderLab();
  renderLiterature();
  renderRhetoric();
  renderRadar();
  renderFlashcards();
  renderExam();

  // ==================== ANDROID HARDWARE BACK BUTTON HOOK ====================
  window._androidHandleBack = function () {
    if (searchBox.style.display === "block") {
      searchBox.style.display = "none";
      searchInput.value = "";
      return "handled";
    }
    if (somaDrawerOpen) {
      somaDrawerOpen = false;
      const sp = document.getElementById("somaPanel");
      const sb = document.getElementById("somaBackdrop");
      if (sp) sp.classList.remove("open");
      if (sb) sb.classList.remove("open");
      return "handled";
    }
    if (currentTabId !== "home") {
      switchTab("home");
      return "handled";
    }
    return "exit";
  };

  if (location.hash) {
    const hparams = new URLSearchParams(location.hash.slice(1));
    const htab = hparams.get("tab");
    if (htab && document.getElementById("tab-" + htab)) switchTab(htab);
    if (hparams.get("dark") === "1") {
      document.body.classList.add("dark");
      syncThemeLabel();
    }
  }
})();
