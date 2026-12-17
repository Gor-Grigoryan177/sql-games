/* SQL խաղեր — ընդհանուր շարժիչ (engine).
   Ամեն խաղ սահմանում է window.GAME-ը, իսկ այս ֆայլը կառուցում է էջը։ */
(function () {
  const G = window.GAME;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => s.toLowerCase().replace(/["'«»`]/g, "").split(/\s+/).filter(Boolean).join(" ");
  const hash = s => { let h = 5381; for (const ch of norm(s)) h = (Math.imul(h, 33) + ch.charCodeAt(0)) >>> 0; return h; };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- գործիքը՝ DBeaver կամ SQLyog ---------- */
  const TOOLS = {
    dbeaver: {
      name: "DBeaver",
      RUN: "Ctrl + Enter (Mac՝ ⌘ + Enter)",
      RUNALL: "Alt + X (Mac՝ ⌥ + X)",
      RUNSEL: "ընտրիր տեքստը մկնիկով և սեղմիր Ctrl + Enter (Mac՝ ⌘ + Enter)",
      PROC: "DBeaver-ում DELIMITER պետք չէ։ Նախ գործարկիր DROP-ը, հետո մկնիկով ընտրիր CREATE PROCEDURE … END; ամբողջ տեքստը և սեղմիր Ctrl + Enter (Mac՝ ⌘ + Enter), վերջում՝ CALL-ը և SELECT-ը։"
    },
    sqlyog: {
      name: "SQLyog",
      RUN: "F9 (կամ մեկ կանաչ սլաք ▶)",
      RUNALL: "կրկնակի կանաչ սլաքը ▶▶ (Execute All Queries)",
      RUNSEL: "ընտրիր տեքստը մկնիկով և սեղմիր Ctrl + F9",
      PROC: "SQLyog-ում գրիր DELIMITER //, ինչպես դասին։ Կոդը արդեն փոխված է SQLyog-ի համար. գործարկիր ամբողջը կրկնակի կանաչ սլաքով ▶▶։"
    }
  };
  let tool = ls.get("sqlg_tool", "dbeaver");
  if (!TOOLS[tool]) tool = "dbeaver";
  const T = () => TOOLS[tool];
  const tx = s => String(s).replace(/\{(RUN|RUNALL|RUNSEL|PROC|TOOL)\}/g, (_, k) => k === "TOOL" ? T().name : T()[k]);
  const toYog = sql => sql.replace(/(CREATE PROCEDURE[\s\S]*?\nEND);/g, "DELIMITER //\n$1 //\nDELIMITER ;");
  const forTool = (task, sql) => (tool === "sqlyog" && task.proc) ? toYog(sql) : sql;

  /* ---------- վիճակը ---------- */
  const KEY = "sqlg_" + G.id;
  const N = G.tasks.length;
  const fresh = () => ({ lvl: 0, h1: [], h2: [], h3: [], wrong: {}, away: {}, awayMs: {}, blur: {}, blurMs: {}, started: false, variant: 0, t0: Date.now(), t1: 0, name: "" });
  const saved = ls.get(KEY, {}) || {};
  let S = Object.assign(fresh(), saved);
  ["h1", "h2", "h3"].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  ["wrong", "away", "awayMs", "blur", "blurMs"].forEach(k => { if (typeof S[k] !== "object" || !S[k]) S[k] = {}; });
  // games saved before the start button existed: already started if anything was done
  if (typeof saved.started !== "boolean") S.started = S.lvl > 0 || S.h1.length > 0 || S.h2.length > 0 || S.h3.length > 0 || Object.keys(S.wrong).length > 0;
  S.lvl = Math.min(Math.max(+S.lvl || 0, 0), N);
  const save = () => ls.set(KEY, S);
  const MAX2 = G.chances.h2, MAX3 = G.chances.h3;
  const left2 = () => MAX2 - S.h2.length, left3 = () => MAX3 - S.h3.length;

  /* ---------- էջից դուրս գալը (այլ ներդիր, ծալված պատուհան) ---------- */
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const fmtAway = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} վ` : `${Math.floor(s / 60)} ր ${s % 60} վ`; };
  const awayNote = () => {
    const n = sum(S.away), b = sum(S.blur);
    return "⚠ Այլ ներդիր (tab) անցնելը, պատուհանը ծալելը և այլ ծրագիր անցնելը գրանցվում են և երևում են վկայականում։" +
      (n || b ? ` Մինչ այժմ՝ ↗ էջից դուրս ${n} անգամ (${fmtAway(sum(S.awayMs))}), ⇄ այլ պատուհան ${b} անգամ (${fmtAway(sum(S.blurMs))})։` : "");
  };
  /* ---------- ուսանողը և ուղարկելը ուսուցչին ---------- */
  const CFG = window.SQLG_CFG || {};
  const ONLINE = !!(CFG.url && CFG.key);
  const ST_KEY = "sqlg_student";
  let ME = Object.assign({ name: "", group: "" }, ls.get(ST_KEY, {}));
  if (!ME.name && S.name) ME.name = S.name;
  const saveMe = () => ls.set(ST_KEY, ME);
  const meOk = () => ME.name.trim().length >= 2 && ME.group.trim().length >= 1;
  /* ---------- տվյալների տարբերակներ. նույն առաջադրանքները, տարբեր թվեր բազայում ---------- */
  const VN = G.variants || 0;
  // random variant for every new game, chosen once and kept in this browser until the game is finished
  // ("Անցնել նորից" starts a new game with a new random variant). Games from before variants existed use 1.
  if (VN && !S.variant) {
    const r = (crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296));
    S.variant = S.started ? 1 : (r % VN) + 1; save();
  }
  // fixed once the game starts; older games started before variants existed use variant 1
  const curV = () => VN ? S.variant || 1 : 0;
  const vf = x => String(x).replace(/\{V\}/g, curV() || "?");
  const send = async payload => {
    const h = { "Content-Type": "application/json", apikey: CFG.key, Prefer: "return=minimal" };
    if (/^eyJ/.test(CFG.key)) h.Authorization = "Bearer " + CFG.key;
    const r = await fetch(CFG.url.replace(/\/$/, "") + "/rest/v1/results", { method: "POST", headers: h, body: JSON.stringify(payload) });
    if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
  };

  // ↗ away  = page hidden: another browser tab, minimised window (strong signal)
  // ⇄ blur  = page still visible but another window/app has focus (DBeaver, SQLyog, chat…)
  let goneAt = 0, blurAt = 0;
  // a game ends when every task is solved, or when it is handed in early ("submit"), or when time runs out ("timeout")
  const finished = () => S.lvl >= N || !!S.ended;
  const playing = () => S.started && !finished();
  const LIMIT_MIN = G.timeLimit || 60;                    // minutes for one game (a 70-minute lesson minus setup)
  const leftMs = () => S.limitMs ? S.t0 + S.limitMs - Date.now() : Infinity;   // games started before the timer existed have none
  const note = () => { const el = $("awaynote"); if (el) el.textContent = awayNote(); };
  const add = (k, ms) => { const i = S.lvl; S[k][i] = (S[k][i] || 0) + 1; S[k + "Ms"][i] = (S[k + "Ms"][i] || 0) + ms; save(); note(); };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { blurAt = 0; if (playing() && !goneAt) goneAt = Date.now(); return; }
    if (!goneAt) return;
    const ms = Date.now() - goneAt; goneAt = 0;
    if (ms >= 1500 && playing()) add("away", ms);
  });
  window.addEventListener("blur", () => { if (!document.hidden && playing() && !blurAt && !goneAt) blurAt = Date.now(); });
  window.addEventListener("focus", () => {
    if (!blurAt) return;
    const ms = Date.now() - blurAt; blurAt = 0;
    if (ms >= 1500 && playing() && !document.hidden) add("blur", ms);
  });

  const scoreOf = i => {
    let p = 100;
    if (S.h3.includes(i)) p -= 60; else if (S.h2.includes(i)) p -= 30; else if (S.h1.includes(i)) p -= 10;
    p -= Math.min((S.wrong[i] || 0) * 5, 20);
    return Math.max(p, 10);
  };

  /* ---------- կմախքը ---------- */
  document.title = G.title;
  const P = G.palette || {};
  const root = document.documentElement.style;
  Object.entries(P).forEach(([k, v]) => root.setProperty("--" + k, v));

  const app = $("app");
  app.innerHTML = `
  <div class="wrap bar">
    <a class="home" href="${G.home || "../index.html"}">← Բոլոր խաղերը</a>
    <div class="seg" role="group" aria-label="Ծրագիր"><span>Աշխատում եմ</span>
      <button type="button" data-t="dbeaver">DBeaver</button><button type="button" data-t="sqlyog">SQLyog</button></div>
  </div>
  <header class="wrap top">
    <div>
      <div class="badge"><b>${esc(G.badge)}</b><i>${esc(G.diffLabel)}</i></div>
      <h1>${G.titleHTML}</h1>
      <p class="lead">${esc(G.lead)}</p>
      <div class="meter" id="meter" aria-label="Առաջընթաց"></div>
      <div class="small" id="meterTxt"></div>
      <div class="timer" id="timer" role="timer" aria-live="off" hidden></div>
    </div>
    <div class="hero"><svg id="hero" viewBox="0 0 800 500" role="img" aria-label="${esc(G.heroLabel || "Առաջընթացի նկար")}"></svg></div>
  </header>
  <main class="wrap main">
    <section><article class="case" id="case" aria-live="polite"></article></section>
    <aside class="side">
      <div class="box"><h3>1. Ներբեռնիր բազան</h3><div class="dl" id="dl"></div></div>
      <div class="box"><h3 id="stepsTitle"></h3><div id="steps"></div></div>
      <div class="box"><h3>Հուշումների շանսեր</h3><div id="chances"></div>
        <p class="small">Շանսերը ամբողջ խաղի համար են։ Նույն առաջադրանքում արդեն բացված հուշումը նորից նայելը շանս չի ծախսում։ Ամեն հուշում և սխալ պատասխան մի քիչ նվազեցնում է միավորները։</p></div>
      <div class="box"><h3>Բազայի աղյուսակները</h3><div id="schema"></div></div>
    </aside>
  </main>`;

  $("schema").innerHTML = G.schema.map(([n, d, c]) => `<div class="tbl"><strong>${esc(n)}</strong><em>${esc(d)}</em><span>${c.map(esc).join(" · ")}</span></div>`).join("");

  function sideTool() {
    document.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === tool));
    $("dl").innerHTML = (VN ? `<p class="vbadge">Քո տարբերակը՝ <b>${curV()}</b></p>` : "") + ["dbeaver", "sqlyog"].map(k => {
      const f = G.files[k], name = vf(f.name), href = vf(f.href);
      return `<div class="dlc ${k === tool ? "on" : "off"}"><strong>${TOOLS[k].name}-ի համար${k === tool ? " ✓" : ""}</strong>
        <span class="file">${esc(name)}</span>
        <a class="get" href="${esc(href)}" download="${esc(name)}">Ներբեռնել</a></div>`;
    }).join("") + `<p class="small">Ներբեռնիր միայն քո ծրագրի ֆայլը։ ${G.repo ? `Եթե ներբեռնումը չի աշխատում, ֆայլերը կան նաև <a href="${esc(G.repo)}">GitHub-ում</a>։` : ""}</p>`;
    $("stepsTitle").textContent = "2. Ինչպես սկսել " + T().name + "-ում";
    $("steps").innerHTML = G.files[tool].steps.map((s, i) => `<div class="step"><b>${i + 1}</b><p>${tx(vf(s))}</p></div>`).join("") +
      `<p class="small">Ինչ-որ բան փչացրի՞ր։ Նորից գործարկիր ներբեռնված ֆայլը՝ բազան կվերադառնա սկզբնական վիճակին։</p>`;
  }
  document.querySelectorAll(".seg button").forEach(b => b.onclick = () => { tool = b.dataset.t; ls.set("sqlg_tool", tool); sideTool(); render(); });

  function chances() {
    const r = [["Հուշում 1՝ գաղափար", "∞", 0], ["Հուշում 2՝ կիսատ կոդ", left2() + " / " + MAX2, left2() <= 0], ["Հուշում 3՝ պատրաստի պատասխան", left3() + " / " + MAX3, left3() <= 0]];
    $("chances").innerHTML = r.map(([n, v, z]) => `<div class="ch">${n}<b class="${z ? "zero" : ""}">${v}</b></div>`).join("");
  }
  /* ---------- կոչումներ. աճում են առաջընթացի հետ, վերջնականը կախված է միավորներից ---------- */
  const RANKS = G.ranks || {
    yerevan_food: ["Նոր առաքիչ", "Ավագ առաքիչ", "Մենեջեր", "Yerevan Food-ի տնօրեն"],
    cinema: ["Գանձապահ", "Ադմինիստրատոր", "Ծրագրավար", "CineYerevan-ի տնօրեն"],
    detective2: ["Ստաժոր", "Քննիչ", "Ավագ քննիչ", "Շերլոկ SQL"]
  }[G.id] || ["Ստաժոր", "Վերլուծաբան", "Ավագ վերլուծաբան", "SQL վարպետ"];
  const rankAt = (lvl, pct) => lvl >= N ? RANKS[pct >= 0.85 ? 3 : 2] : RANKS[lvl >= N * 2 / 3 ? 2 : lvl >= N / 3 ? 1 : 0];
  function meter() {
    $("meter").innerHTML = G.tasks.map((_, i) => `<i class="${i < S.lvl ? "on" : i === S.lvl ? "cur" : ""}"></i>`).join("");
    $("meterTxt").textContent = S.lvl >= N ? `Բոլոր ${N} առաջադրանքները կատարված են` : S.ended ? `Հանձնված է՝ ${S.lvl} / ${N} առաջադրանք` : `${VN && S.started ? `Տարբերակ ${curV()} · ` : ""}Առաջադրանք ${S.lvl + 1} / ${N} · Կոչում՝ ${rankAt(S.lvl)}`;
  }
  const paint = (s, gaps) => {
    let h = esc(s).replace(/(--[^\n]*)/g, '<span class="c">$1</span>');
    if (gaps) h = h.replace(/_{2,}|(?<=[\s(.=>,])_(?=[;\s),])/g, m => `<span class="gap">${m}</span>`);
    return h;
  };
  const fmtTime = ms => { const m = Math.max(1, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h} ժ ${m % 60} ր` : `${m} ր`; };

  /* ---------- արդյունքի էկրանը ---------- */
  function results() {
    if (!S.t1) { S.t1 = Date.now(); save(); }
    const pts = G.tasks.map((_, i) => i < S.lvl ? scoreOf(i) : 0);   // unsolved tasks (handed in early / time out) get 0
    const solved = Math.min(S.lvl, N), full = solved >= N;
    const total = pts.reduce((a, b) => a + b, 0), max = N * 100, pct = total / max;
    const stars = pct >= 0.85 ? 3 : pct >= 0.6 ? 2 : 1;
    const idLocked = ONLINE ? meOk() : ME.name.trim().length >= 2;   // name/group cannot be changed once the results are shown
    const alone = G.tasks.filter((_, i) => i < solved && !S.h1.includes(i) && !S.h2.includes(i) && !S.h3.includes(i)).length;
    const wrongs = Object.values(S.wrong).reduce((a, b) => a + b, 0);
    const M = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];
    const d0 = new Date(S.t1), date = `${d0.getFullYear()} թ. ${M[d0.getMonth()]} ${d0.getDate()}`;
    $("case").outerHTML = `<article class="cert" id="case" aria-live="polite">
      <div class="kick">ՎԿԱՅԱԿԱՆ · ${esc(G.badge)}</div>
      <h2>${full ? esc(G.finale.title) : S.ended === "timeout" ? "Ժամանակն ավարտվեց" : "Աշխատանքը հանձնված է"}</h2>
      <p><span class="rank" title="${RANKS.map(esc).join(" → ")}">🎖 Քո կոչումը՝ ${esc(rankAt(solved, pct))}</span>${VN ? ` <span class="rank vrank">Տարբերակ ${curV() || 1}</span>` : ""}</p>
      <p class="story">${full ? esc(G.finale.text) : `Կատարված է <b>${solved} / ${N}</b> առաջադրանք${S.ended === "timeout" ? ` ${Math.round(S.limitMs / 60000)} րոպեում։ Աշխատանքը հանձնվեց ինքնաբերաբար։` : "։ Աշխատանքը հանձնվել է ժամանակից շուտ։"}`}</p>
      ${idLocked ? `<div class="who locked"><span class="nm">${esc(ME.name.trim())}</span>${ONLINE ? `<span class="nm grp">${esc(ME.group.trim())}</span>` : ""}</div>` : `<div class="who"><input id="who" placeholder="Անուն Ազգանուն" aria-label="Անուն" value="${esc(ME.name)}">${ONLINE ? `<input id="grp" class="grp" placeholder="Խումբ (օր.՝ PWA-2)" aria-label="Խումբ" value="${esc(ME.group)}">` : ""}</div>`}
      <div class="stars" aria-label="${stars} աստղ 3-ից">${[1, 2, 3].map(n => n <= stars ? "★" : '<span class="off">★</span>').join("")}</div>
      <div class="kpis">
        <div class="kpi"><b>${total} / ${max}</b><span>միավոր (${Math.round(pct * 100)}%)</span></div>
        ${full ? "" : `<div class="kpi alert"><b>${solved} / ${N}</b><span>կատարված առաջադրանք${S.ended === "timeout" ? " · ⏱ ժամանակը վերջացավ" : " · հանձնված է շուտ"}</span></div>`}
        <div class="kpi"><b>${alone} / ${N}</b><span>լուծված առանց հուշման</span></div>
        <div class="kpi"><b>${S.h1.length} · ${S.h2.length} · ${S.h3.length}</b><span>հուշում 1 · 2 · 3</span></div>
        <div class="kpi"><b>${wrongs}</b><span>սխալ պատասխան</span></div>
        <div class="kpi"><b>${fmtTime(S.t1 - S.t0)}</b><span>ժամանակ</span></div>
        <div class="kpi${sum(S.away) ? " alert" : ""}"><b>${sum(S.away)}</b><span>↗ անգամ դուրս է եկել էջից (${fmtAway(sum(S.awayMs))})</span></div>
        <div class="kpi"><b>${sum(S.blur)}</b><span>⇄ անգամ անցել է այլ պատուհան կամ ծրագիր (${fmtAway(sum(S.blurMs))})</span></div>
      </div>
      <div class="rows">${G.tasks.map((t, i) => {
        const ico = i >= solved ? "—" : S.h3.includes(i) ? "3" : S.h2.includes(i) ? "2" : S.h1.includes(i) ? "1" : "✓";
        return `<div class="row${i >= solved ? " undone" : ""}"><span class="ico" title="${ico === "✓" ? "առանց հուշման" : ico === "—" ? "չի կատարվել" : "հուշում " + ico}">${ico}</span><span>${i + 1}. ${esc(t.t)} <span class="legend">· ${esc(t.topic)}</span>${S.away[i] ? ` <span class="awayx" title="էջից դուրս ${fmtAway(S.awayMs[i] || 0)}">↗ ${S.away[i]}</span>` : ""}${S.blur[i] ? ` <span class="blurx" title="այլ պատուհան ${fmtAway(S.blurMs[i] || 0)}">⇄ ${S.blur[i]}</span>` : ""}</span><span class="pts">${pts[i]}</span><span class="bar2"><i style="width:${pts[i]}%"></i></span></div>`;
      }).join("")}</div>
      <p class="legend">✓ = առանց հուշման, 1/2/3 = օգտագործված ամենամեծ հուշումը, — = չի կատարվել։ Միավորներ՝ 100, հուշում 1 −10, հուշում 2 −30, հուշում 3 −60, ամեն սխալ −5 (առավելագույնը −20)։ ↗ = քանի անգամ է խաղացողը անցել այլ ներդիր կամ ծալել պատուհանը, ⇄ = քանի անգամ է անցել այլ պատուհան կամ ծրագիր (օր.՝ DBeaver/SQLyog) այդ առաջադրանքի ժամանակ (1,5 վայրկյանից երկար)։ ${esc(date)}</p>
      <div class="acts">
        <button class="btn" type="button" id="cpy">Պատճենել արդյունքը</button>
        <button class="btn ghost" type="button" id="prn">Տպել / PDF</button>
        <button class="btn ghost" type="button" id="again">Անցնել նորից</button>
      </div>
      <p class="msg" id="cmsg" role="status"></p>
      ${ONLINE ? '<div class="sendbox"><p class="msg" id="smsg" role="status"></p><button class="btn" type="button" id="snd" hidden>Ուղարկել ուսուցչին</button></div>' : ""}
    </article>`;
    if (!idLocked) $("who").oninput = e => { ME.name = e.target.value; S.name = ME.name; saveMe(); save(); sendState(); };
    if (ONLINE && !idLocked) $("grp").oninput = e => { ME.group = e.target.value.trim(); saveMe(); sendState(); };
    const payload = () => ({
      game: G.id, variant: VN ? curV() || 1 : null, student: ME.name.trim().slice(0, 60), group_code: ME.group.trim().slice(0, 20), tool,
      score: total, max_score: max, stars, solved, finish: full ? "done" : S.ended, alone, h1: S.h1.length, h2: S.h2.length, h3: S.h3.length, wrongs,
      away_count: sum(S.away), away_ms: sum(S.awayMs), blur_count: sum(S.blur), blur_ms: sum(S.blurMs), duration_ms: Math.max(0, S.t1 - S.t0),
      tasks: G.tasks.map((t, i) => ({ n: i + 1, t: t.t, done: i < solved, pts: pts[i], hint: S.h3.includes(i) ? 3 : S.h2.includes(i) ? 2 : S.h1.includes(i) ? 1 : 0, wrong: S.wrong[i] || 0, away: S.away[i] || 0, away_ms: S.awayMs[i] || 0, blur: S.blur[i] || 0, blur_ms: S.blurMs[i] || 0 }))
    });
    let busy = false;
    function sendState() {
      if (!ONLINE) return;
      const m = $("smsg"), b = $("snd");
      if (S.sent) { m.className = "msg good"; m.textContent = "✓ Արդյունքն ուղարկված է ուսուցչին" + (S.sentAs ? ` (${S.sentAs})` : "") + "։"; b.hidden = true; return; }
      if (!meOk()) { m.className = "msg bad"; m.textContent = "Գրիր անունդ և խումբը, որ արդյունքը գնա ուսուցչին։"; b.hidden = false; b.disabled = true; return; }
      b.hidden = false; b.disabled = busy;
      if (!busy && !m.textContent.startsWith("Չհաջողվեց")) { m.className = "msg"; m.textContent = ""; }
    }
    async function doSend() {
      if (!ONLINE || S.sent || busy || !meOk()) return sendState();
      busy = true; $("smsg").className = "msg"; $("smsg").textContent = "Ուղարկվում է…"; sendState();
      try { await send(payload()); S.sent = true; S.sentAs = `${ME.name.trim()}, ${ME.group.trim()}`; save(); }
      catch (e) { $("smsg").className = "msg bad"; $("smsg").textContent = "Չհաջողվեց ուղարկել (ստուգիր ինտերնետը) և փորձիր նորից։"; console.warn(e); }
      busy = false; sendState();
    }
    if (ONLINE) { $("snd").onclick = doSend; sendState(); if (meOk() && !S.sent) doSend(); }
    $("cpy").onclick = async () => {
      const txt = `${ME.name || "Ուսանող"}${ME.group ? " (" + ME.group + ")" : ""} — ${G.title}${VN ? ` (տարբերակ ${curV() || 1})` : ""}\nԿոչում՝ ${rankAt(solved, pct)}${full ? "" : `\nԿատարված՝ ${solved}/${N} (${S.ended === "timeout" ? "ժամանակը վերջացավ" : "հանձնված է շուտ"})`}\n${total}/${max} միավոր (${Math.round(pct * 100)}%), ${"★".repeat(stars)}\nԱռանց հուշման՝ ${alone}/${N}, սխալներ՝ ${wrongs}, ժամանակ՝ ${fmtTime(S.t1 - S.t0)}\n↗ Էջից դուրս՝ ${sum(S.away)} անգամ (${fmtAway(sum(S.awayMs))}), ⇄ այլ պատուհան՝ ${sum(S.blur)} անգամ (${fmtAway(sum(S.blurMs))})\n${date}`;
      try { await navigator.clipboard.writeText(txt); $("cmsg").className = "msg good"; $("cmsg").textContent = "Պատճենված է։"; }
      catch (e) { $("cmsg").className = "msg bad"; $("cmsg").textContent = "Չստացվեց պատճենել. արա սքրինշոթ։"; }
    };
    $("prn").onclick = () => { try { window.print(); } catch (e) { $("cmsg").textContent = "Տպելը այստեղ հասանելի չէ. արա սքրինշոթ։"; } };
    $("again").onclick = () => { S = fresh(); save(); location.reload(); };
  }

  /* ---------- մեկնարկի էկրանը. ժամանակը և հսկողությունը սկսվում են «Սկսել» սեղմելուց ---------- */
  function intro() {
    const topics = [...new Set(G.tasks.map(t => t.topic.split("·")[0].trim()))];
    $("case").innerHTML = `<div class="lvl">ԽԱՂԻ ՄԱՍԻՆ<span class="topic">${esc(G.diffLabel)}</span></div>
      <h2>${esc(G.title)}</h2>
      <p class="story">${esc(G.lead)}</p>
      <div class="facts"><div><b>${N}</b><span>առաջադրանք</span></div><div><b>∞ · ${MAX2} · ${MAX3}</b><span>հուշում 1 · 2 · 3</span></div><div><b>${N * 100}</b><span>առավելագույն միավոր</span></div></div>
      <p class="learn">Թեմաներ՝ <b>${topics.map(esc).join(", ")}</b></p>
      <ol class="rules">
        <li>${VN ? `Քեզ պատահականորեն ընկել է <b>տարբերակ ${curV()}</b>-ը (${VN} տարբերակ՝ նույն առաջադրանքներ, տարբեր թվեր)։ Ներբեռնիր հենց այդ բազան աջ կողմից և բաց այն ${T().name}-ում։` : `Նախ ներբեռնիր բազան (աջ կողմում) և բաց այն ${T().name}-ում։`}</li>
        <li>Ամեն առաջադրանքում գրիր SQL հարցում ${T().name}-ում, իսկ այստեղ մուտքագրիր ստացված պատասխանը։</li>
        <li>Հուշումները և սխալ պատասխանները մի քիչ նվազեցնում են միավորները։</li>
        <li><b>Ունես ${LIMIT_MIN} րոպե։</b> Ժամանակն ավարտվելուն պես աշխատանքը ինքնաբերաբար կհանձնվի, և արդյունքը կգնա ուսուցչին՝ այն, ինչ հասցրել ես։ Կարող ես հանձնել նաև ավելի շուտ՝ «Հանձնել» կոճակով։</li>
        <li>Ժամանակը սկսվում է «Սկսել» սեղմելու պահից։ Խաղի ընթացքում այլ ներդիր անցնելը (↗) և այլ պատուհան/ծրագիր անցնելը (⇄) գրանցվում են և երևում են վկայականում։</li>
      </ol>
      <form class="startf" id="sf">
        ${ONLINE ? `<div class="idrow"><input id="sn" placeholder="Անուն Ազգանուն" aria-label="Անուն" value="${esc(ME.name)}"><input id="sg" placeholder="Խումբ (օր.՝ PWA-2)" aria-label="Խումբ" value="${esc(ME.group)}"></div>
        <p class="small">Անունն ու խումբը պետք են, որ խաղի վերջում արդյունքը ինքնաբերաբար գնա ուսուցչին։</p>` : ""}
        ${VN ? `<p class="vbadge" id="vb" aria-live="polite"></p>` : ""}
        <button class="btn start" type="submit">Սկսել խաղը ▶</button>
        <p class="msg" id="sm" role="status"></p>
      </form>`;
    if (VN) $("vb").innerHTML = `Քո տարբերակը՝ <b>${curV()}</b> — ներբեռնիր դրա բազան աջ կողմում`;
    $("sf").onsubmit = e => {
      e.preventDefault();
      if (ONLINE) {
        ME.name = $("sn").value.trim(); ME.group = $("sg").value.trim(); saveMe();
        if (!meOk()) { $("sm").className = "msg bad"; $("sm").textContent = "Գրիր անունդ, ազգանունդ և խումբը։"; return; }
      }
      S.started = true; S.t0 = Date.now(); S.limitMs = LIMIT_MIN * 60000; S.name = ME.name; save(); sideTool(); render();
      $("case").scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }

  /* ---------- առաջադրանքը ---------- */
  /* ---------- ժամաչափ. 60 րոպե, հետո աշխատանքը ինքնաբերաբար հանձնվում է ---------- */
  function endGame(why) {
    if (finished()) return;
    S.ended = why; S.t1 = why === "timeout" ? S.t0 + S.limitMs : Date.now(); save(); render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  let warned = 0;
  function tick(fromRender) {
    const el = $("timer"); if (!el) return;
    if (!playing() || !S.limitMs) { el.hidden = true; return; }
    const ms = leftMs();
    if (ms <= 0) { el.hidden = true; if (!fromRender) endGame("timeout"); return; }
    el.hidden = false;
    el.className = "timer" + (ms <= 5 * 60000 ? " low" : ms <= 10 * 60000 ? " mid" : "");
    el.innerHTML = `⏱ Մնաց <b>${mmss(ms)}</b>`;
    const mark = ms <= 60000 ? 1 : ms <= 5 * 60000 ? 5 : ms <= 10 * 60000 ? 10 : 0;
    if (mark && mark !== warned) { warned = mark; el.setAttribute("aria-live", "assertive"); el.title = `Մնաց ${mark} րոպեից քիչ`; }
  }
  setInterval(tick, 1000);

  function render() {
    if (playing() && leftMs() <= 0) { S.ended = "timeout"; S.t1 = S.t0 + S.limitMs; }   // time ran out while the page was closed
    meter(); chances(); save(); tick(true);
    if (G.hero) { try { G.hero($("hero"), S.lvl, N); } catch (e) {} }
    if (finished()) { results(); return; }
    if ($("case").classList.contains("cert")) $("case").outerHTML = '<article class="case" id="case" aria-live="polite"></article>';
    if (!S.started) { intro(); return; }
    const i = S.lvl, l = G.tasks[i];
    const tpl = forTool(l, l.tpl), sql = forTool(l, l.sql);
    let open = 0;
    const idCard = ONLINE && !meOk() ? `<form class="idcard" id="idf"><b>Ով ես դու։</b> Անունդ և խումբդ պետք են, որ խաղի վերջում արդյունքը ինքնաբերաբար գնա ուսուցչին։
      <div class="idrow"><input id="idn" placeholder="Անուն Ազգանուն" aria-label="Անուն" value="${esc(ME.name)}"><input id="idg" placeholder="Խումբ (օր.՝ PWA-2)" aria-label="Խումբ" value="${esc(ME.group)}"><button class="btn" type="submit">Պահպանել</button></div><p class="msg" id="idm"></p></form>` : (ONLINE ? `<p class="iam">👤 ${esc(ME.name)} · ${esc(ME.group)} <button type="button" class="link" id="idx">փոխել</button></p>` : "");
    $("case").innerHTML = idCard + `<div class="lvl">ԱՌԱՋԱԴՐԱՆՔ ${i + 1} / ${N}<span class="topic">${esc(l.topic)}</span></div>
      <h2>${esc(l.t)}</h2><p class="story">${esc(tx(l.s))}</p><p class="task">${esc(tx(l.q))}</p>
      <p class="learn">Սովորում ես՝ <b>${esc(l.learn)}</b></p>
      <p class="learn">Հարցումը գրիր ${T().name}-ում, իսկ ստորև գրիր այն, ինչ ստացար արդյունքում։${l.proc ? " " + esc(T().PROC) : ""}</p>
      <form class="ans" id="f"><input id="inp" autocomplete="off" placeholder="Պատասխանը՝ թիվ, անուն կամ բառ" aria-label="Պատասխան"><button class="btn" type="submit">Ստուգել</button></form>
      <div class="msg" id="msg" role="status"></div>
      <div class="hints"><button class="btn ghost" type="button" id="b1">Հուշում 1՝ գաղափար (∞)</button><button class="btn ghost" type="button" id="b2"></button><button class="btn ghost" type="button" id="b3"></button></div>
      <div id="w3" class="warn" hidden>Պատրաստի պատասխանների քանակը սահմանափակ է (մնաց ${left3()})։ Վստա՞հ ես, որ ուզում ես օգտագործել այն այստեղ։<br><button class="btn" type="button" id="y3">Այո, բացել պատասխանը</button> <button class="btn ghost" type="button" id="n3">Ոչ, կփորձեմ ինքս</button></div>
      <div id="h1" class="hint" hidden><h4>Գաղափար</h4>${esc(tx(l.h1))}</div>
      <div id="h2" class="hint" hidden><button class="copy" type="button" id="cp2">Պատճենել</button><h4>Լրացրու դեղին տեղերը</h4>Պատճենիր ${T().name}, փոխարինիր <code>____</code>-ները ճիշտ բառերով և գործարկիր։<pre>${paint(tpl, 1)}</pre></div>
      <div id="h3" class="hint" hidden><button class="copy" type="button" id="cp3">Պատճենել</button><h4>Պատրաստի հարցում</h4>Կարդա մեկնաբանությունները (<code>--</code>-ից հետո)՝ հասկանալու համար, ինչ է անում ամեն տողը։<pre>${paint(sql, 0)}</pre></div>
      <div class="handin"><button class="btn ghost" type="button" id="hi">Հանձնել աշխատանքը</button>
        <div id="hiw" class="warn" hidden><b>Վստա՞հ ես, որ ուզում ես հանձնել։</b> Կատարված է ${i} / ${N} առաջադրանք։ Հանձնելուց հետո չես կարող շարունակել, իսկ արդյունքը կգնա ուսուցչին։<br>
          <button class="btn" type="button" id="hiy">Այո, հանձնել</button> <button class="btn ghost" type="button" id="hin">Ոչ, շարունակել</button></div></div>`;
    $("hi").onclick = () => { $("hiw").hidden = false; $("hiy").focus(); };
    $("hin").onclick = () => { $("hiw").hidden = true; };
    $("hiy").onclick = () => endGame("submit");

    if (ONLINE && $("idf")) $("idf").onsubmit = e => {
      e.preventDefault(); ME.name = $("idn").value.trim(); ME.group = $("idg").value.trim(); saveMe();
      if (!meOk()) { $("idm").className = "msg bad"; $("idm").textContent = "Գրիր անունդ, ազգանունդ և խումբը։"; return; }
      render();
    };
    if (ONLINE && $("idx")) $("idx").onclick = () => { ME.group = ""; saveMe(); render(); };
    const has = k => S[k].includes(i);
    const labels = () => {
      $("b2").textContent = has("h2") ? "Հուշում 2՝ կիսատ կոդ ✓" : `Հուշում 2՝ կիսատ կոդ (մնաց ${left2()})`;
      $("b3").textContent = has("h3") ? "Հուշում 3՝ պատասխան ✓" : `Հուշում 3՝ պատասխան (մնաց ${left3()})`;
      $("b2").disabled = !has("h2") && left2() <= 0; $("b3").disabled = !has("h3") && left3() <= 0; chances();
    };
    const show = n => { open = Math.max(open, n); $("h" + n).hidden = false; labels(); };
    if (has("h1")) show(1); if (has("h2")) show(2); if (has("h3")) show(3); labels();
    $("b1").onclick = () => { if (!has("h1")) { S.h1.push(i); save(); } show(1); };
    $("b2").onclick = () => { if (!has("h2")) { if (left2() <= 0) return; S.h2.push(i); save(); } show(2); };
    $("b3").onclick = () => { if (has("h3")) { show(3); return; } if (left3() <= 0) return; $("w3").hidden = false; };
    $("n3").onclick = () => { $("w3").hidden = true; };
    $("y3").onclick = () => { if (!has("h3") && left3() > 0) { S.h3.push(i); save(); } $("w3").hidden = true; show(3); };
    const cp = (id, txt) => { $(id).onclick = async () => { try { await navigator.clipboard.writeText(txt); $(id).textContent = "Պատճենված է"; } catch (e) { $(id).textContent = "Ընտրիր ձեռքով"; } }; };
    cp("cp2", tpl); cp("cp3", sql);
    $("f").onsubmit = e => {
      e.preventDefault(); const v = $("inp").value, m = $("msg");
      if (!v.trim()) { m.className = "msg bad"; m.textContent = "Նախ գրիր պատասխանը։"; return; }
      if (/^\s*(select|with|create|explain|call|start|insert|drop|grant|revoke|show|update|delete)\b(\s+\S+){2,}/i.test(v)) { m.className = "msg bad"; m.textContent = "Սա հարցում է։ Գործարկիր այն " + T().name + "-ում, իսկ այստեղ գրիր միայն արդյունքը։"; return; }
      if ((l.aV ? l.aV[curV() || 1] : l.a).includes(hash(v))) {
        m.className = "msg good"; m.textContent = G.okText || "Ճիշտ է։";
        const before = rankAt(S.lvl), after = S.lvl + 1 < N ? rankAt(S.lvl + 1) : null;
        if (after && after !== before) m.textContent += ` 🎖 Նոր կոչում՝ ${after}։`;
        setTimeout(() => { S.lvl++; render(); $("case").scrollIntoView({ behavior: "smooth", block: "start" }); }, 900);
      } else {
        S.wrong[i] = (S.wrong[i] || 0) + 1; save();
        const fi = $("inp"); fi.classList.remove("shake"); void fi.offsetWidth; fi.classList.add("shake");
        m.className = "msg bad";
        m.textContent = open < 3 ? "Չի համընկնում։ Ստուգիր հարցումը կամ բացիր հուշում (Հուշում 1-ը անսահմանափակ է)։" : "Չի համընկնում։ Համեմատիր քո արդյունքը 3-րդ հուշման հարցման հետ։";
      }
    };
  }
  sideTool();
  render();
})();
