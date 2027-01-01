const fmtSigned = (v, d = 2) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) ? "—" : `${Number(v) >= 0 ? "+" : ""}${Number(v).toFixed(d)}%`;
const fmtNum = (v, d = 2) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) ? "—" : Number(v).toFixed(d);
const fmtINR = (v, signed = false) => {
if (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) return "—";
const n = Math.round(Number(v));
const abs = Math.abs(n).toLocaleString("en-IN");
if (n < 0) return `-₹${abs}`;
return signed && n > 0 ? `+₹${abs}` : `₹${abs}`;
};
const getMinRetailMeta = r => {
const odds0 = (r.allotment_odds || []).find(o => /retail|individual/i.test(String(o.category || "")));
const lots = r.min_retail_lots || (r.category === "SME" ? 2 : 1);
if (odds0 && odds0.ev_inr !== null && odds0.ev_inr !== undefined) {
return { ev: Number(odds0.ev_inr), prob: Number(odds0.prob_pct ?? r.est_allotment_pct ?? 0), lots, minCap: Number(odds0.min_capital_inr ?? r.min_ticket_inr ?? 0) };
}
return { ev: r.ev_per_lot_inr !== null && r.ev_per_lot_inr !== undefined ? Number(r.ev_per_lot_inr) : null, prob: Number(r.est_allotment_pct ?? 0), lots, minCap: Number(r.min_ticket_inr ?? 0) };
};
const fmtCr = (v, d = 0) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) ? "—" : "₹" + Number(v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) + " Cr";
const fmtX = (v, d = 2) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) ? "—" : Number(v).toFixed(d) + "×";
const sigClass = s => s === "APPLY" ? "sig-apply" : (s === "SELECTIVE" ? "sig-selective" : "sig-avoid");
const sigColor = s => s === "APPLY" ? "var(--success)" : (s === "SELECTIVE" ? "var(--warning)" : "var(--error)");
const borderlineTag = r => (r && r.signal === "APPLY" && Number(r.pred_listing_gain_pct) >= 10 && Number(r.pred_listing_gain_pct) < 11.5)
? `<span class="borderline-pill" title="Within 1.5 pp of the +10.0% APPLY cutoff — check QIB &amp; fundamentals closely">Borderline</span>` : "";
const sigOrder = s => s === "APPLY" ? 0 : (s === "SELECTIVE" ? 1 : 2);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const _closingCountdownInfo = (closeDateIso, category = "Mainboard") => {
const m = String(closeDateIso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
if (!m) return null;
const isSme = String(category || "").toLowerCase() === "sme";
const startMs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 4, 30, 0);
const cut4Ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 10, 30, 0);
const cut5Ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 11, 30, 0);
const nowMs = Date.now();
const pct = Math.max(0, Math.min(100, ((nowMs - startMs) / (cut5Ms - startMs)) * 100));
const fmtClock = ms => {
const ts = Math.max(0, Math.floor(ms / 1000));
const h = Math.floor(ts / 3600), mm = Math.floor((ts % 3600) / 60), ss = ts % 60;
if (h >= 2) return `${h}h ${String(mm).padStart(2, "0")}m`;
return `${h > 0 ? String(h).padStart(2, "0") + ":" : ""}${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
};
if (nowMs >= cut5Ms) {
return { phase: "Closed", clock: "", cls: "ct-closed", live: false, pct: 100, tip: "Bidding & mandate window closed at 5:00 PM IST" };
}
if (isSme) {
if (nowMs < cut4Ms) {
const rem = cut4Ms - nowMs, mins = rem / 60000;
return { phase: "SME", clock: fmtClock(rem), cls: mins <= 15 ? "ct-urgent" : (mins <= 60 ? "ct-warn" : "ct-normal"), live: true, pct, tip: "SME bidding closes 4:00 PM IST (all categories) · UPI mandate by 5:00 PM IST" };
}
return { phase: "Closed", clock: "", cls: "ct-closed", live: false, pct, tip: "SME bidding closed at 4:00 PM IST (approve any pending UPI mandate by 5:00 PM IST)" };
}
if (nowMs < cut4Ms) {
const rem = cut4Ms - nowMs, mins = rem / 60000;
return { phase: "NII/QIB", clock: fmtClock(rem), cls: mins <= 15 ? "ct-urgent" : (mins <= 60 ? "ct-warn" : "ct-normal"), live: true, pct, tip: "Mainboard: NII/QIB close 4:00 PM IST · Retail closes 5:00 PM IST" };
}
const rem = cut5Ms - nowMs, mins = rem / 60000;
return { phase: "Retail", clock: fmtClock(rem), cls: mins <= 15 ? "ct-urgent" : "ct-warn", live: true, pct, tip: "NII/QIB closed at 4:00 PM IST · Retail closes 5:00 PM IST (UPI mandate by 5:00 PM IST)" };
};
const _renderTimerInner = info => {
const dot = info.live ? `<span class="ct-dot ct-live-dot"></span>` : `<span class="ct-dot"></span>`;
if (!info.clock) return `${dot}<span>${esc(info.phase)}</span>`;
if (info.phase) return `${dot}<span>${esc(info.phase)}</span><span class="ct-t">${esc(info.clock)}</span>`;
return `${dot}<span class="ct-t">${esc(info.clock)}</span>`;
};
const closingBadgeHtml = (r, showDateWhenToday = false) => {
const cd = esc(r?.close_date || "—");
const cat = esc(r?.category || "Mainboard");
if (r?.closing_today === "Yes") {
const lbl = showDateWhenToday && r?.close_date ? `Closes TODAY (${cd})` : "Closes Today";
const info = _closingCountdownInfo(r?.close_date, r?.category);
const timer = info ? `<span class="js-close-timer ct-pill ${info.cls}" data-close="${cd}" data-cat="${cat}" title="${esc(info.tip)}">${_renderTimerInner(info)}</span>` : "";
return `<span class="inline-flex flex-wrap items-center gap-1.5"><span class="px-1.5 py-0.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-[10px] font-extrabold tracking-wide whitespace-nowrap">${lbl}</span>${timer}</span>`;
}
return `<strong class="text-[11px] font-bold text-[var(--foreground)] tabular whitespace-nowrap">Closes ${cd}</strong>`;
};
const closingDrawerStripHtml = r => {
if (r?.closing_today !== "Yes") return "";
const info = _closingCountdownInfo(r?.close_date, r?.category);
if (!info) return "";
const isSme = String(r?.category || "").toLowerCase() === "sme";
const barClr = info.cls === "ct-urgent" ? "var(--error)" : (info.cls === "ct-warn" ? "var(--warning)" : (info.cls === "ct-closed" ? "var(--muted-foreground)" : "var(--primary)"));
const cd = esc(r?.close_date || "");
const cat = esc(r?.category || "Mainboard");
return `<div class="ct-drawer-bar js-close-bar" data-close="${cd}" data-cat="${cat}">
<div class="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
<span class="font-bold text-[var(--foreground)]">${isSme ? "SME Final-Day Window" : "Mainboard Final-Day Window"}</span>
<span class="text-[var(--muted-foreground)] tabular">10 AM · <strong class="text-[var(--foreground)]">4 PM ${isSme ? "All Bids" : "NII/QIB"}</strong> · <strong class="text-[var(--foreground)]">5 PM ${isSme ? "UPI" : "Retail/UPI"}</strong></span>
</div>
<div class="ct-track"><div class="ct-fill js-close-fill" style="width:${info.pct.toFixed(1)}%;background:${barClr}"></div><div class="ct-mark4" style="left:85.7%" title="4:00 PM IST cutoff"></div></div>
</div>`;
};
function tickClosingTimers() {
document.querySelectorAll(".js-close-timer[data-close]").forEach(el => {
const info = _closingCountdownInfo(el.getAttribute("data-close"), el.getAttribute("data-cat"));
if (!info) return;
el.innerHTML = _renderTimerInner(info);
el.className = `js-close-timer ct-pill ${info.cls}`;
el.title = info.tip;
});
document.querySelectorAll(".js-close-bar[data-close]").forEach(bar => {
const info = _closingCountdownInfo(bar.getAttribute("data-close"), bar.getAttribute("data-cat"));
const fill = bar.querySelector(".js-close-fill");
if (!info || !fill) return;
fill.style.width = `${info.pct.toFixed(1)}%`;
fill.style.background = info.cls === "ct-urgent" ? "var(--error)" : (info.cls === "ct-warn" ? "var(--warning)" : (info.cls === "ct-closed" ? "var(--muted-foreground)" : "var(--primary)"));
});
}
if (typeof setInterval === "function") setInterval(tickClosingTimers, 1000);
const WATCH_KEY = "chanakya_watchlist_v1";
const SITE_URL = "https://palashbolia91.github.io/ipochanakya/";
let watchedIds = new Set();
try {
const raw = JSON.parse(localStorage.getItem(WATCH_KEY) || "[]");
if (Array.isArray(raw)) watchedIds = new Set(raw.map(String));
} catch (e) {}
function watchIconSvg(active) {
return active
? `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`
: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
}
function saveWatchlist() {
try { localStorage.setItem(WATCH_KEY, JSON.stringify([...watchedIds])); } catch (e) {}
updateWatchBadge();
}
function isWatched(r) { return watchedIds.has(String(r?.ig_id ?? r?.company_name ?? "")); }
function toggleWatch(id) {
const k = String(id || "");
if (!k) return;
if (watchedIds.has(k)) { watchedIds.delete(k); showToast("Removed from Watchlist"); }
else { watchedIds.add(k); showToast("Saved to watchlist"); }
saveWatchlist();
renderLive();
if (currentTab === "live" && (currentLiveSub === "odds" || currentLiveSub === "optimizer")) {
renderAllotment();
} else {
dirtyPanels.allot = true;
}
}
function updateWatchBadge() {
const openSet = new Set((DATA.live || []).map(r => String(r.ig_id ?? r.company_name ?? "")));
const cnt = [...watchedIds].filter(id => openSet.has(id)).length;
const el = document.getElementById("badgeWatch");
if (el) el.textContent = String(cnt);
}
let toastTimer = null;
function showToast(msg) {
const el = document.getElementById("toastNotice");
if (!el) return;
el.textContent = msg;
el.classList.add("show");
clearTimeout(toastTimer);
toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}
function _sigEmoji(sig) {
return sig === "APPLY" ? "🚀" : (sig === "SELECTIVE" ? "⚖️" : "🚨");
}
function _shortIpoName(nm) {
return String(nm || "IPO").replace(/\s+(Limited|Ltd\.?)$/i, "").trim();
}
function buildXShareText(r) {
const sig = String(r.signal || "AVOID");
const emo = _sigEmoji(sig);
const gainEmo = Number(r.pred_listing_gain_pct) >= 0 ? "📈" : "📉";
const nm = _shortIpoName(r.company_name);
const lines = [
`${emo} ${nm} IPO: ${sig}`,
`${gainEmo} Pred: ${fmtSigned(r.pred_listing_gain_pct, 2)} (₹${fmtNum(r.pred_listing_price, 2)} vs ₹${fmtNum(r.issue_price, 0)})`,
];
const row3 = [];
if (r.live_qib_x !== null && r.live_qib_x !== undefined) row3.push(`🏦 QIB: ${fmtNum(r.live_qib_x, 2)}x`);
if (r.live_sub_total_x !== null && r.live_sub_total_x !== undefined) row3.push(`📊 Sub: ${fmtNum(r.live_sub_total_x, 2)}x`);
if (row3.length) lines.push(row3.join(" | "));
const row4 = [];
if (r.pe_ratio !== null && r.pe_ratio !== undefined) row4.push(`💰 P/E: ${fmtNum(r.pe_ratio, 1)}x`);
if (r.debt_equity !== null && r.debt_equity !== undefined) row4.push(`D/E: ${fmtNum(r.debt_equity, 1)}x`);
if (r.pat_margin_pct !== null && r.pat_margin_pct !== undefined) row4.push(`PAT: ${fmtNum(r.pat_margin_pct, 1)}%`);
if (row4.length) lines.push(row4.join(" | "));
lines.push("🚫 No GMP · Data only · Not SEBI advice");
let txt = lines.join("\n");
if (txt.length > 265) {
lines.splice(3, 1);
txt = lines.join("\n");
}
if (txt.length > 265) {
txt = txt.slice(0, 264).trimEnd();
}
return txt;
}
function buildWhatsAppShareText(r) {
const sig = String(r.signal || "AVOID");
const emo = _sigEmoji(sig);
const sigDot = sig === "APPLY" ? "🟢" : (sig === "SELECTIVE" ? "🟡" : "🔴");
const lines = [
`📊 *${r.company_name}* (${r.category || "IPO"})`,
`${sigDot} *Signal: ${sig}* ${emo}`,
"",
"🎯 *Listing-Day Forecast*",
`• Issue Price: ₹${fmtNum(r.issue_price, 0)}`,
`• Pred. Listing: ₹${fmtNum(r.pred_listing_price, 2)} (${fmtSigned(r.pred_listing_gain_pct, 2)})`,
];
if (r.range_pm5_price) lines.push(`• ±5% Band: ${r.range_pm5_price}`);
if (r.prob_positive_pct !== null && r.prob_positive_pct !== undefined) lines.push(`• Chance of Profit: ${fmtNum(r.prob_positive_pct, 0)}%`);
lines.push("", "📈 *Live Subscription*");
lines.push(`• Total: ${fmtX(r.live_sub_total_x, 2)} | QIB: ${fmtX(r.live_qib_x, 2)}`);
lines.push(`• NII: ${fmtX(r.live_nii_x, 2)} | Retail: ${fmtX(r.live_retail_x, 2)}`);
const fund = [];
if (r.pe_ratio !== null && r.pe_ratio !== undefined) fund.push(`P/E (RHP): ${fmtNum(r.pe_ratio, 1)}x`);
if (r.debt_equity !== null && r.debt_equity !== undefined) fund.push(`D/E: ${fmtNum(r.debt_equity, 1)}x`);
const fund2 = [];
if (r.roe_pct !== null && r.roe_pct !== undefined) fund2.push(`ROE: ${fmtNum(r.roe_pct, 1)}%`);
if (r.pat_margin_pct !== null && r.pat_margin_pct !== undefined) fund2.push(`PAT: ${fmtNum(r.pat_margin_pct, 1)}%`);
if (fund.length || fund2.length || r.rhp_scan?.governance_score !== undefined) {
lines.push("", "🧾 *Fundamentals*");
if (fund.length) lines.push(`• ${fund.join(" | ")}`);
if (fund2.length) lines.push(`• ${fund2.join(" | ")}`);
if (r.rhp_scan && r.rhp_scan.governance_score !== undefined && r.rhp_scan.governance_score !== null) {
lines.push(`• RHP Score: ${r.rhp_scan.governance_score}/100 (${r.rhp_scan.risk_grade || "Checked"})`);
}
}
lines.push("");
if (r.close_date) lines.push(`📅 Closes: ${r.close_date}${r.closing_today === "Yes" ? " (TODAY)" : ""}`);
if (r.best_allot_cat) lines.push(`🎲 Best Allotment: ${r.best_allot_cat}`);
lines.push("", "🚫 Strictly No GMP · Data-driven only · Not SEBI advice");
return lines.join("\n");
}
function _xWeightedLen(s) {
let n = 0;
for (const ch of String(s || "")) {
n += ch.codePointAt(0) > 0x10FF ? 2 : 1;
}
return n;
}
function copyTextFallback(text) {
const ta = document.createElement("textarea");
ta.value = text;
ta.setAttribute("readonly", "");
ta.style.position = "fixed";
ta.style.top = "-9999px";
document.body.appendChild(ta);
ta.select();
let ok = false;
try { ok = document.execCommand("copy"); } catch (e) {}
document.body.removeChild(ta);
return ok;
}
let activeShareTexts = { x: "", wa: "", mode: "x" };
function _syncSharePreview(mode) {
activeShareTexts.mode = mode;
const txt = mode === "wa" ? activeShareTexts.wa : activeShareTexts.x;
const box = document.getElementById("sharePreviewBox");
const cnt = document.getElementById("shareCharCount");
if (box) box.textContent = txt;
if (cnt) cnt.textContent = mode === "x" ? `${_xWeightedLen(txt)}/280 chars` : "WhatsApp (no limit)";
document.getElementById("shareTabX")?.classList.toggle("active", mode === "x");
document.getElementById("shareTabWa")?.classList.toggle("active", mode === "wa");
}
function closeShareModal() {
document.getElementById("shareModal")?.classList.add("hidden");
}
function shareIpo(r) {
if (!r) return;
const xTxt = buildXShareText(r);
const waTxt = buildWhatsAppShareText(r);
activeShareTexts = { x: xTxt, wa: waTxt, mode: "x" };
const modal = document.getElementById("shareModal");
if (!modal) return;
document.getElementById("shareModalSub").textContent = `${r.company_name} · ${r.signal}`;
document.getElementById("shareXLink").href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(xTxt)}`;
document.getElementById("shareWaLink").href = `https://wa.me/?text=${encodeURIComponent(waTxt)}`;
_syncSharePreview("x");
modal.classList.remove("hidden");
trackEvent("ipo_share_open", { ipo: r.company_name, signal: r.signal || "" });
}
document.getElementById("shareBackdrop")?.addEventListener("click", closeShareModal);
document.getElementById("shareCloseBtn")?.addEventListener("click", closeShareModal);
document.getElementById("shareTabX")?.addEventListener("click", () => _syncSharePreview("x"));
document.getElementById("shareTabWa")?.addEventListener("click", () => _syncSharePreview("wa"));
document.getElementById("shareXLink")?.addEventListener("click", () => trackEvent("ipo_share_click", { channel: "x" }));
document.getElementById("shareWaLink")?.addEventListener("click", () => trackEvent("ipo_share_click", { channel: "whatsapp" }));
document.getElementById("shareCopyBtn")?.addEventListener("click", () => {
const txt = activeShareTexts.mode === "wa" ? activeShareTexts.wa : activeShareTexts.x;
const lbl = activeShareTexts.mode === "wa" ? "WhatsApp" : "X";
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(txt).then(
() => showToast(`Copied ${lbl} message!`),
() => showToast(copyTextFallback(txt) ? `Copied ${lbl} message!` : "Could not copy")
);
} else {
showToast(copyTextFallback(txt) ? `Copied ${lbl} message!` : "Could not copy");
}
});
let currentFilter = "all";
let currentLiveView = (typeof window !== "undefined" && window.innerWidth < 768) ? "cards" : "table";
let lastSortedLive = [];
let lastDrawerTrigger = null;
function getFilteredLive() {
let rows = [...(DATA.live || [])];
if (currentFilter === "today") rows = rows.filter(r => r.closing_today === "Yes");
else if (currentFilter === "watchlist") rows = rows.filter(r => isWatched(r));
else if (currentFilter === "Mainboard" || currentFilter === "SME") rows = rows.filter(r => r.category === currentFilter);
const sortBy = document.getElementById("sortLive")?.value || "close_asc";
rows.sort((a, b) => {
if (sortBy === "gain_desc") return (b.pred_listing_gain_pct ?? -999) - (a.pred_listing_gain_pct ?? -999);
if (sortBy === "prob_desc") return (b.prob_positive_pct ?? -1) - (a.prob_positive_pct ?? -1);
if (sortBy === "ev_desc") return (getMinRetailMeta(b).ev ?? -9e9) - (getMinRetailMeta(a).ev ?? -9e9);
if (sortBy === "sub_desc") return (b.live_sub_total_x ?? -1) - (a.live_sub_total_x ?? -1);
if (sortBy === "close_asc") return String(a.close_date || "9999-12-31").localeCompare(String(b.close_date || "9999-12-31")) || (sigOrder(a.signal) - sigOrder(b.signal)) || ((b.pred_listing_gain_pct ?? -999) - (a.pred_listing_gain_pct ?? -999));
return (sigOrder(a.signal) - sigOrder(b.signal)) || ((b.pred_listing_gain_pct ?? -999) - (a.pred_listing_gain_pct ?? -999));
});
return rows;
}
function getTraj(companyName) {
const map = DATA.trajectories || {};
return map[companyName] || null;
}
const TRAJ_PALETTE = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7", "#14b8a6", "#f97316"];
let openTrendMode = "daily";
let openTrendHidden = new Set();
function trajTrendBadge(traj) {
if (!traj || !(traj.daily_points || []).length) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">No snapshots</span>`;
const dp = traj.daily_points;
if (dp.length < 2) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">New (${esc(dp[0].day)} only)</span>`;
const diff = Number(dp[dp.length - 1].gain) - Number(dp[0].gain);
if (Math.abs(diff) < 0.25) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">Flat since ${esc(dp[0].day)}</span>`;
if (diff > 0) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold sig-apply tabular">▲ +${diff.toFixed(1)} pp since ${esc(dp[0].day)}</span>`;
return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold sig-avoid tabular">▼ ${diff.toFixed(1)} pp fading</span>`;
}
function trajSparklineHtml(r) {
const t = getTraj(r.company_name);
const pts = t?.daily_points || [];
if (pts.length < 2) {
const lbl = pts.length === 1 ? esc(pts[0].day) : "D1";
return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[10px] text-[var(--muted-foreground)] tabular" title="Only 1 subscription day logged so far — no line interpolated"><span class="w-1.5 h-1.5 rounded-full" style="background:${sigColor(r.signal)}"></span>${lbl}</span>`;
}
const W = 68, H = 22, px = 5, py = 4;
const vals = pts.map(p => Number(p.gain));
const lo = Math.min(...vals, 0), hi = Math.max(...vals, 0);
const span = Math.max(hi - lo, 6);
const sx = i => px + (i / (pts.length - 1)) * (W - px * 2);
const sy = v => (H - py) - ((v - lo) / span) * (H - py * 2);
const line = pts.map((p, i) => `${sx(i).toFixed(1)},${sy(p.gain).toFixed(1)}`).join(" ");
const strokeClr = pts[pts.length - 1].gain >= pts[0].gain ? "var(--success)" : "var(--error)";
const tip = pts.map(p => `${p.day}: ${fmtSigned(p.gain, 1)}`).join(" → ");
return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="inline-block align-middle overflow-visible" aria-label="Trajectory ${esc(tip)}"><title>${esc(tip)}</title><line x1="${px}" y1="${sy(0).toFixed(1)}" x2="${W-px}" y2="${sy(0).toFixed(1)}" stroke="var(--border)" stroke-dasharray="2,2" stroke-width="1"/><polyline points="${line}" fill="none" stroke="${strokeClr}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${sx(i).toFixed(1)}" cy="${sy(p.gain).toFixed(1)}" r="2.2" fill="${sigColor(p.signal)}"/>`).join("")}</svg>`;
}
function renderSingleTrajectoryChart(wrapEl, tipEl, traj, mode) {
if (!wrapEl) return;
const pts = mode === "all" ? (traj?.intraday_points || []) : (traj?.daily_points || []);
if (!pts.length) {
wrapEl.innerHTML = `<div class="p-4 text-center text-xs text-[var(--muted-foreground)] bg-[var(--content)] rounded-xl border border-[var(--border)]">No logged prediction snapshots yet for this IPO.</div>`;
return;
}
const hasActual = traj.actual_gain_pct !== null && traj.actual_gain_pct !== undefined;
const vals = pts.map(p => Number(p.gain));
if (hasActual) vals.push(Number(traj.actual_gain_pct));
let lo = Math.min(...vals, 0), hi = Math.max(...vals, 0);
const padY = Math.max((hi - lo) * 0.22, 5);
lo = Math.floor(lo - padY);
hi = Math.ceil(hi + padY);
const W = 440, H = 190, PL = 46, PR = 38, PT = 18, PB = 34;
const totalSlots = pts.length + (hasActual ? 1 : 0);
const sx = i => totalSlots === 1 ? (PL + W - PR) / 2 : PL + (i / (totalSlots - 1)) * (W - PL - PR);
const sy = v => (H - PB) - ((v - lo) / Math.max(hi - lo, 1)) * (H - PT - PB);
const ticks = [lo, Math.round((lo + hi) / 2), hi];
if (!ticks.includes(0) && lo < 0 && hi > 0) ticks.push(0);
ticks.sort((a, b) => a - b);
const linePts = pts.map((p, i) => `${sx(i).toFixed(1)},${sy(p.gain).toFixed(1)}`).join(" ");
const actIdx = pts.length;
const actLine = (hasActual && pts.length) ? `<line x1="${sx(pts.length - 1).toFixed(1)}" y1="${sy(pts[pts.length - 1].gain).toFixed(1)}" x2="${sx(actIdx).toFixed(1)}" y2="${sy(traj.actual_gain_pct).toFixed(1)}" stroke="var(--link)" stroke-width="1.5" stroke-dasharray="4,3" opacity="0.8"/>` : "";
const actX = sx(actIdx), actY = sy(hasActual ? traj.actual_gain_pct : 0);
const actDiamond = hasActual ? `<polygon class="traj-act-dot" points="${actX},${actY - 7} ${actX + 7},${actY} ${actX},${actY + 7} ${actX - 7},${actY}" fill="var(--link)" stroke="var(--card)" stroke-width="1.6" style="cursor:pointer;"/>` : "";
const xLabels = pts.map((p, i) => {
if (mode === "all" && pts.length > 6 && i !== 0 && i !== pts.length - 1 && i !== Math.floor(pts.length / 2)) return "";
const lbl = mode === "all" ? `${p.day} ${String(p.ts).slice(11, 16)}` : `${p.day} (${String(p.date).slice(5)})`;
return `<text x="${sx(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10">${esc(lbl)}</text>`;
}).join("") + (hasActual ? `<text x="${sx(actIdx).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="var(--link)" font-size="10" font-weight="700">Actual</text>` : "");
wrapEl.innerHTML = `
<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;max-width:100%;height:auto;" role="img" aria-label="Predicted listing gain trajectory">
${ticks.map(t => `<line x1="${PL}" y1="${sy(t).toFixed(1)}" x2="${W - PR}" y2="${sy(t).toFixed(1)}" stroke="${t === 0 ? "var(--muted-foreground)" : "var(--border)"}" stroke-width="1" stroke-dasharray="${t === 0 ? "4,4" : "none"}" opacity="${t === 0 ? 0.85 : 0.45}"/><text x="${PL - 7}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" fill="var(--muted-foreground)" font-size="10">${t > 0 ? "+" : ""}${t}%</text>`).join("")}
${pts.length >= 2 ? `<polyline points="${linePts}" fill="none" stroke="var(--foreground)" stroke-width="2" opacity="0.72" stroke-linejoin="round"/>` : ""}
${actLine}
${pts.map((p, i) => `<circle class="traj-dot" data-ti="${i}" cx="${sx(i).toFixed(1)}" cy="${sy(p.gain).toFixed(1)}" r="${mode === "all" ? 4.2 : 5.5}" fill="${sigColor(p.signal)}" stroke="var(--card)" stroke-width="1.5" style="cursor:pointer;"/>`).join("")}
${actDiamond}
${xLabels}
</svg>
<div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--muted-foreground)] px-1 pt-0.5">
<div class="flex flex-wrap items-center gap-3">
<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:var(--success)"></span>APPLY</span>
<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:var(--warning)"></span>SELECTIVE</span>
<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:var(--error)"></span>AVOID</span>
${hasActual ? `<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rotate-45 inline-block" style="background:var(--link)"></span>Actual Listing</span>` : ""}
</div>
<span>${pts.length === 1 && mode === "daily" ? "1 day logged so far (future days blank)" : `${pts.length} ${mode === "all" ? "snapshots" : "day(s)"} plotted`}</span>
</div>
`;
if (!tipEl) return;
const showTip = (html, e) => {
tipEl.innerHTML = html;
tipEl.classList.remove("hidden");
tipEl.style.left = Math.min((e.clientX || 120) + 12, window.innerWidth - 210) + "px";
tipEl.style.top = Math.max(8, (e.clientY || 120) - 78) + "px";
};
wrapEl.querySelectorAll(".traj-dot").forEach(dot => {
const p = pts[Number(dot.dataset.ti)];
const html = `<div class="font-bold">${esc(p.day)} · ${esc(p.signal)}</div><div class="text-[var(--muted-foreground)]">${esc(p.ts)}</div><div class="mt-1 tabular">Pred: <strong>${fmtSigned(p.gain, 2)}</strong>${p.price ? ` (₹${fmtNum(p.price, 2)})` : ""}</div><div class="tabular text-[var(--muted-foreground)]">Sub ${fmtX(p.sub_x, 2)} · P(&gt;0%) ${fmtNum(p.prob_pos, 0)}%</div>`;
dot.addEventListener("mouseenter", e => showTip(html, e));
dot.addEventListener("mousemove", e => showTip(html, e));
dot.addEventListener("click", e => { e.stopPropagation(); showTip(html, e); });
dot.addEventListener("mouseleave", () => tipEl.classList.add("hidden"));
});
wrapEl.querySelectorAll(".traj-act-dot").forEach(dm => {
const html = `<div class="font-bold" style="color:var(--link)">Actual Listing</div><div class="text-[var(--muted-foreground)]">${esc(traj.listing_date || "")}</div><div class="mt-1 tabular">Actual: <strong>${fmtSigned(traj.actual_gain_pct, 2)}</strong>${traj.actual_listing_price ? ` (₹${fmtNum(traj.actual_listing_price, 2)})` : ""}</div>`;
dm.addEventListener("mouseenter", e => showTip(html, e));
dm.addEventListener("mousemove", e => showTip(html, e));
dm.addEventListener("click", e => { e.stopPropagation(); showTip(html, e); });
dm.addEventListener("mouseleave", () => tipEl.classList.add("hidden"));
});
}
function renderOpenTrendChart(rows) {
const wrap = document.getElementById("openTrendChartWrap");
const togWrap = document.getElementById("openTrendToggles");
const tip = document.getElementById("openTrendTip");
const meta = document.getElementById("openTrendMeta");
if (!wrap || !togWrap) return;
const list = rows.map((r, i) => ({ r, t: getTraj(r.company_name), color: TRAJ_PALETTE[i % TRAJ_PALETTE.length] })).filter(x => x.t && (x.t.daily_points || []).length);
if (!list.length) {
togWrap.innerHTML = "";
wrap.innerHTML = `<div class="p-4 text-center text-xs text-[var(--muted-foreground)]">No logged snapshots for currently filtered open IPOs yet.</div>`;
return;
}
const maxDays = Math.max(...list.map(x => (x.t.daily_points || []).length));
if (meta) meta.textContent = maxDays >= 2 ? `· ${list.length} IPOs · up to ${maxDays} days` : `· ${list.length} IPOs (D1 logged — toggle All Snapshots for intraday)`;
togWrap.innerHTML = list.map(x => {
const active = !openTrendHidden.has(x.r.company_name);
const shortNm = x.r.company_name.replace(/\s+(Ltd\.?|Limited|India)$/i, "").slice(0, 18);
return `<button type="button" data-tname="${esc(x.r.company_name)}" class="px-2 py-1 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${active ? "bg-[var(--card)] border-[var(--border)] text-[var(--foreground)]" : "opacity-45 bg-[var(--content)] border-transparent text-[var(--muted-foreground)]"}"><span class="w-2 h-2 rounded-full" style="background:${x.color}"></span>${esc(shortNm)}</button>`;
}).join("");
togWrap.querySelectorAll("[data-tname]").forEach(btn => btn.addEventListener("click", () => {
const nm = btn.dataset.tname;
if (openTrendHidden.has(nm)) openTrendHidden.delete(nm); else openTrendHidden.add(nm);
renderOpenTrendChart(rows);
}));
const activeList = list.filter(x => !openTrendHidden.has(x.r.company_name));
if (!activeList.length) {
wrap.innerHTML = `<div class="p-4 text-center text-xs text-[var(--muted-foreground)]">Toggle at least one IPO pill above to display lines.</div>`;
return;
}
const getPts = x => openTrendMode === "all" ? (x.t.intraday_points || []) : (x.t.daily_points || []);
const allVals = activeList.flatMap(x => getPts(x).map(p => Number(p.gain)));
let lo = Math.min(...allVals, 0), hi = Math.max(...allVals, 0);
const padY = Math.max((hi - lo) * 0.18, 4);
lo = Math.floor(lo - padY); hi = Math.ceil(hi + padY);
const xKeys = [...new Set(activeList.flatMap(x => getPts(x).map(p => openTrendMode === "all" ? p.ts.slice(5, 16) : p.day)))].sort();
const W = 720, H = 220, PL = 46, PR = 20, PT = 16, PB = 34;
const sx = k => {
const i = xKeys.indexOf(k);
return xKeys.length <= 1 ? (PL + W - PR) / 2 : PL + (i / (xKeys.length - 1)) * (W - PL - PR);
};
const sy = v => (H - PB) - ((v - lo) / Math.max(hi - lo, 1)) * (H - PT - PB);
const ticks = [lo, Math.round((lo + hi) / 2), hi];
if (!ticks.includes(0) && lo < 0 && hi > 0) ticks.push(0);
ticks.sort((a, b) => a - b);
const seriesSvg = activeList.map((x, si) => {
const pts = getPts(x);
const poly = pts.map(p => `${sx(openTrendMode === "all" ? p.ts.slice(5, 16) : p.day).toFixed(1)},${sy(p.gain).toFixed(1)}`).join(" ");
const dots = pts.map((p, pi) => `<circle class="ot-dot" data-si="${si}" data-pi="${pi}" cx="${sx(openTrendMode === "all" ? p.ts.slice(5, 16) : p.day).toFixed(1)}" cy="${sy(p.gain).toFixed(1)}" r="${openTrendMode === "all" ? 3.8 : 5}" fill="${x.color}" stroke="var(--card)" stroke-width="1.4" style="cursor:pointer;"/>`).join("");
return `${pts.length >= 2 ? `<polyline points="${poly}" fill="none" stroke="${x.color}" stroke-width="2.2" stroke-linejoin="round" opacity="0.9"/>` : ""}${dots}`;
}).join("");
const xLabels = xKeys.filter((_, i) => xKeys.length <= 7 || i === 0 || i === xKeys.length - 1 || i % Math.ceil(xKeys.length / 5) === 0)
.map(k => `<text x="${sx(k).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10">${esc(k)}</text>`).join("");
wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto" role="img" aria-label="Open IPOs predicted gain trend">
${ticks.map(t => `<line x1="${PL}" y1="${sy(t).toFixed(1)}" x2="${W - PR}" y2="${sy(t).toFixed(1)}" stroke="${t === 0 ? "var(--muted-foreground)" : "var(--border)"}" stroke-width="1" stroke-dasharray="${t === 0 ? "4,4" : "none"}" opacity="${t === 0 ? 0.85 : 0.4}"/><text x="${PL - 7}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" fill="var(--muted-foreground)" font-size="10">${t > 0 ? "+" : ""}${t}%</text>`).join("")}
${seriesSvg}
${xLabels}
</svg>`;
if (tip) {
wrap.querySelectorAll(".ot-dot").forEach(dot => {
const s = activeList[Number(dot.dataset.si)];
const p = getPts(s)[Number(dot.dataset.pi)];
const show = e => {
tip.innerHTML = `<div class="font-bold" style="color:${s.color}">${esc(s.r.company_name)}</div><div class="text-[var(--muted-foreground)]">${esc(p.day)} · ${esc(p.ts)}</div><div class="mt-1 tabular">Pred: <strong>${fmtSigned(p.gain, 2)}</strong> · Sub ${fmtX(p.sub_x, 2)} · ${esc(p.signal)}</div>`;
tip.classList.remove("hidden");
tip.style.left = Math.min((e.clientX || 120) + 12, window.innerWidth - 220) + "px";
tip.style.top = Math.max(8, (e.clientY || 120) - 70) + "px";
};
dot.addEventListener("mouseenter", show);
dot.addEventListener("mousemove", show);
dot.addEventListener("click", e => { e.stopPropagation(); show(e); });
dot.addEventListener("mouseleave", () => tip.classList.add("hidden"));
});
}
}
function renderLiveSummaryStrip(rows) {
const el = document.getElementById("liveSummaryStrip");
if (!el) return;
const total = rows.length;
const mainCnt = rows.filter(r => r.category === "Mainboard").length;
const smeCnt = rows.filter(r => r.category === "SME").length;
const applyCnt = rows.filter(r => r.signal === "APPLY").length;
const selCnt = rows.filter(r => r.signal === "SELECTIVE").length;
const avoidCnt = rows.filter(r => r.signal === "AVOID").length;
const avgGain = total ? rows.reduce((a, r) => a + Number(r.pred_listing_gain_pct || 0), 0) / total : null;
const l15 = DATA.last_15 || [];
const l15Sum = l15.length ? {
n: l15.length,
hits: l15.filter(r => r.check === "HIT" || r.check === "CLOSE").length,
avg_ape: l15.reduce((a, r) => a + Number(r.price_ape_pct || 0), 0) / l15.length,
} : (DATA.l15_summary || null);
const hits = l15Sum ? Number(l15Sum.hits || 0) : 0;
const l15N = l15Sum ? Number(l15Sum.n || 0) : 0;
const avgApe = l15Sum && l15N ? Number(l15Sum.avg_ape) : null;
const pillCls = avgApe !== null && avgApe <= 8 && l15N && hits / l15N >= 0.7 ? "sig-apply" : (avgApe !== null && avgApe <= 12 ? "sig-selective" : "sig-avoid");
const splitPart = (currentFilter === "Mainboard" || currentFilter === "SME") ? `${total} ${currentFilter}` : `${total} Open (${mainCnt} Main · ${smeCnt} SME)`;
el.innerHTML = `
<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular">
<strong class="text-[var(--foreground)]">${splitPart}</strong>
<span class="opacity-40">·</span>
<span class="font-semibold" style="color:var(--success)">${applyCnt} APPLY</span>
<span class="opacity-40">·</span>
<span class="font-semibold" style="color:var(--warning)">${selCnt} SELECTIVE</span>
<span class="opacity-40">·</span>
<span class="font-semibold" style="color:var(--error)">${avoidCnt} AVOID</span>
${avgGain !== null ? `<span class="opacity-40">·</span><span class="text-[var(--muted-foreground)]">Avg <strong class="text-[var(--foreground)]">${fmtSigned(avgGain, 2)}</strong></span>` : ""}
</div>
${l15N ? `<button type="button" data-jump="track" class="jump-btn px-2.5 py-1 rounded-full text-[11px] font-semibold ${pillCls} tabular cursor-pointer hover:opacity-90 transition whitespace-nowrap" title="Strict Price Check: HIT ≤5%, CLOSE 5–12%, MISS >12%">Last ${l15N}: ${hits}/${l15N} ≤12% err · ${avgApe.toFixed(1)}% avg →</button>` : ""}
`;
const link = document.getElementById("liveTrackLink");
if (link && l15N) link.textContent = `Last ${l15N} Price Check: ${hits}/${l15N} within ±12% (${avgApe.toFixed(1)}% avg err) → View Track Record`;
}
function initHeader() {
const span = DATA.model?.dataset_span || {};
const tracked = span.total || DATA.model.trained_rows;
const maxDt = span.max_date || DATA.model.trained_through_date;
const trained = DATA.model.trained_rows;
const trDt = DATA.model.trained_through_date;
document.getElementById("subtitle").textContent =
`Updated ${DATA.run_timestamp_ist} · Dataset: ${tracked} IPOs (through ${maxDt}) · Active model trained: ${trained} (through ${trDt})`;
document.getElementById("badgeLive").textContent = (DATA.live || []).length;
updateWatchBadge();
const first = (DATA.live || [])[0] || {};
const chips = [];
if (first.nifty_20d_ret !== null && first.nifty_20d_ret !== undefined) {
const up = Number(first.nifty_20d_ret) >= 0;
chips.push(`<span class="px-2.5 py-1 rounded-full card-surface inline-flex items-center gap-1.5 tabular"><span class="w-1.5 h-1.5 rounded-full" style="background:${up ? "var(--success)" : "var(--error)"}"></span>Nifty 20d <strong>${fmtSigned(first.nifty_20d_ret, 1)}</strong></span>`);
}
if (first.vix_level !== null && first.vix_level !== undefined) {
const calm = Number(first.vix_level) < 16;
chips.push(`<span class="px-2.5 py-1 rounded-full card-surface inline-flex items-center gap-1.5 tabular"><span class="w-1.5 h-1.5 rounded-full" style="background:${calm ? "var(--success)" : "var(--warning)"}"></span>VIX <strong>${fmtNum(first.vix_level, 1)}</strong></span>`);
}
document.getElementById("headerStats").innerHTML = chips.join("");
const fp = document.getElementById("liveFreshnessPill");
if (fp) {
const nextLbl = computeNextRunIst();
const updTime = String(DATA.run_timestamp_ist || "").replace(/^\d{4}-\d{2}-\d{2}\s*/, "");
fp.innerHTML = `<span class="w-2 h-2 rounded-full pulse-dot" style="background:var(--success)"></span><span>Upd <strong>${esc(updTime || "—")}</strong></span><span class="opacity-40">·</span><span class="text-[var(--muted-foreground)]">Next <strong class="text-[var(--foreground)]">${esc(nextLbl)}</strong></span>`;
}
const optBadge = document.getElementById("optAiBadgeSlot");
if (optBadge) optBadge.innerHTML = aiInsightBadge();
const convBadge = document.getElementById("convAiBadgeSlot");
if (convBadge) convBadge.innerHTML = aiInsightBadge();
renderFooterCheckpoints();
}
function renderFooterCheckpoints() {
const el = document.getElementById("footerCheckpoints");
if (!el) return;
const cp = DATA.schedule_checkpoints;
if (!cp || !cp.mode) { el.style.display = "none"; return; }
el.style.display = "";
const now = new Date();
const ist = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 5.5 * 3600000);
const istIso = `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(2, "0")}-${String(ist.getDate()).padStart(2, "0")}`;
const istMins = ist.getHours() * 60 + ist.getMinutes();
const isToday = cp.date === istIso;
const slots = Array.isArray(cp.slots) ? cp.slots : [];
let doneCnt = 0;
const pillsHtml = slots.map(s => {
let st = s.status || "pending";
if (st === "pending" && isToday && typeof s.mins === "number" && istMins > s.mins + 55) st = "overdue";
if (st === "done") doneCnt++;
const icon = st === "done" ? "✓" : (st === "missed" ? "✗" : (st === "overdue" ? "!" : "○"));
const cls = st === "done" ? "cp-done" : (st === "missed" ? "cp-missed" : (st === "overdue" ? "cp-overdue" : "cp-pending"));
const statusTxt = st === "done" ? "Done" : (st === "missed" ? "Missed" : (st === "overdue" ? "Delayed" : "Due"));
const actualSub = (st === "done" && s.actual && s.actual !== s.time) ? ` <span class="cp-sub">(${esc(s.actual)})</span>` : "";
const tip = st === "done"
? `${s.time} IST — Completed${s.actual ? ` at ${s.actual} IST` : ""}${s.source ? ` (${s.source})` : ""}`
: (st === "missed" ? `${s.time} IST — No run logged in window` : (st === "overdue" ? `${s.time} IST — Waiting for GitHub Actions` : `${s.time} IST — Scheduled`));
return `<span class="cp-pill ${cls}" title="${esc(tip)}">${icon} ${esc(s.label)}${actualSub} <span class="cp-sub">· ${statusTxt}</span></span>`;
}).join("");
const rightMeta = slots.length
? `<span class="tabular text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">${doneCnt}/${slots.length}</strong> done · ${esc(cp.date)}</span>`
: `<span class="tabular text-[var(--muted-foreground)]">${esc(cp.date)}</span>`;
const extraHtml = (cp.extra_runs && cp.extra_runs.length)
? `<span class="cp-pill cp-done">✓ Manual: ${esc(cp.extra_runs.join(", "))} IST</span>`
: "";
const bodyHtml = pillsHtml || `<span class="cp-pill cp-pending">No daily runs · Next: Sun 20:00 IST (Retrain)</span>${extraHtml}`;
el.innerHTML = `<div class="cp-head"><span class="font-bold text-[var(--foreground)]">${esc(cp.label)}</span>${rightMeta}</div><div class="cp-list">${bodyHtml}</div><div class="text-[10px] opacity-80">${esc(cp.note || "")}</div>`;
}
function aiInsightBadge(shortLbl = false) {
return `<span class="ai-insight-badge"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2L14.2 8.8L21 11L14.2 13.2L12 20L9.8 13.2L3 11L9.8 8.8L12 2Z" fill="#ECCB92"/><path d="M19 16L19.8 18.2L22 19L19.8 19.8L19 22L18.2 19.8L16 19L18.2 18.2L19 16Z" fill="#93CBFA"/></svg>${shortLbl ? "AI" : "Chanakya AI Insight"}</span>`;
}
function computeNextRunIst() {
try {
const holidays = new Set(Array.isArray(DATA.nse_holidays) ? DATA.nse_holidays : []);
const now = new Date();
const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
const ist = new Date(utcMs + 5.5 * 3600000);
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const isTrading = d => d.getDay() >= 1 && d.getDay() <= 5 && !holidays.has(isoOf(d));
const mins = ist.getHours() * 60 + ist.getMinutes();
const slots = [[9 * 60, "9:00 AM IST"], [14 * 60 + 30, "2:30 PM IST"], [15 * 60 + 30, "3:30 PM IST"], [17 * 60, "5:00 PM IST"], [20 * 60, "8:00 PM IST"]];
if (isTrading(ist)) {
for (const [m, lbl] of slots) {
if (m > mins + 1) return lbl;
}
}
const nextD = new Date(ist.getTime());
for (let i = 1; i <= 10; i++) {
nextD.setDate(nextD.getDate() + 1);
if (nextD.getDay() === 0) return "Sun 8:00 PM IST (Retrain)";
if (isTrading(nextD)) {
if (i === 1) return "Tomorrow 9:00 AM IST";
const dn = nextD.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
return `${dn} 9:00 AM IST`;
}
}
return "Mon 9:00 AM IST";
} catch (e) {
return "3:30 PM IST";
}
}
function trackEvent(eventName, params = {}) {
try {
if (typeof window.gtag === "function") {
window.gtag("event", eventName, params);
} else {
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ event: eventName, ...params });
}
} catch (e) {}
}
function downloadMandateIcs(r) {
if (!r || !r.close_date) return;
trackEvent("mandate_reminder_set", { ipo: r.company_name, signal: r.signal || "" });
const cd = String(r.close_date).replace(/-/g, "");
const dtStart = `${cd}T110000Z`;
const dtEnd = `${cd}T111500Z`;
const safeName = String(r.company_name || "IPO").replace(/[,;\n]/g, " ");
const ics = [
"BEGIN:VCALENDAR",
"VERSION:2.0",
"PRODID:-//IPO Chanakya.AI//Mandate Reminder//EN",
"BEGIN:VEVENT",
`UID:${cd}-${String(r.ig_id || safeName).replace(/[^a-zA-Z0-9]/g, "")}@ipochanakya`,
`DTSTAMP:${dtStart}`,
`DTSTART:${dtStart}`,
`DTEND:${dtEnd}`,
`SUMMARY:IPO Mandate Reminder — ${safeName} (${r.signal || "APPLY"})`,
`DESCRIPTION:Approve UPI/ASBA mandate before 5:00 PM IST cutoff. Pred listing: ${fmtSigned(r.pred_listing_gain_pct, 1)} | Best cat: ${r.best_allot_cat || "Retail"}. Source: IPO Chanakya.AI (No GMP).`,
"END:VEVENT",
"END:VCALENDAR",
].join("\r\n");
try {
const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = `ipo-mandate-${cd}.ics`;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
setTimeout(() => URL.revokeObjectURL(url), 1000);
showToast("Calendar invite saved (4:30 PM IST)");
} catch (e) {
showToast("Could not create calendar invite");
}
}
let optPanCount = 1;
let optSandboxOn = false;
function getSandboxBatch() {
const src = (DATA.last_15 || []).slice(0, 4);
return src.map(r => {
const iss = Number(r.issue_price || 100);
const isSme = r.category === "SME";
const lotCost = isSme ? Math.max(240000, Math.round(250000 / Math.max(iss, 1)) * iss) : Math.max(14500, Math.round(15000 / Math.max(iss, 1)) * iss);
const estProfit = Math.round(lotCost * Number(r.pred_gain_pct || 0) / 100);
const subX = Math.max(Number(r.final_sub_total_x || 2), 1);
const prob = Math.min(100, Math.max(2, Math.round(100 / subX * 10) / 10));
const ev = Math.round((prob / 100) * estProfit);
return {
ig_id: r.ig_id, company_name: r.company_name, category: r.category,
close_date: r.listing_date, closing_today: "No", signal: r.signal,
issue_price: iss, pred_listing_price: r.pred_listing_price, pred_listing_gain_pct: r.pred_gain_pct,
live_sub_total_x: r.final_sub_total_x, prob_positive_pct: r.actual_gain_pct > 0 ? 75 : 35,
best_allot_cat: isSme ? "Retail (2 lots)" : "Retail",
_sandbox: true,
allotment_odds: [
{ category: isSme ? "Retail (2 lots min)" : "Retail (Individual)", prob_pct: prob, min_capital_inr: lotCost, allotted_value_inr: lotCost, profit_if_allotted_inr: estProfit, ev_inr: ev, status: prob >= 90 ? "SURE-SHOT" : (prob >= 40 ? "GOOD" : "LOTTERY"), rule_note: "Sandbox estimate from closed IPO final subscription" },
],
};
});
}
function renderEmptyStateShowcase() {
const el = document.getElementById("emptyStateShowcase");
if (!el) return;
const l15 = DATA.last_15 || [];
const topWin = [...l15].filter(x => x.signal === "APPLY" && Number(x.actual_gain_pct) > 0).sort((a, b) => Number(b.actual_gain_pct) - Number(a.actual_gain_pct))[0];
const saves = l15.filter(x => x.signal === "AVOID" && Number(x.final_sub_total_x || 0) >= 2.0 && Number(x.actual_gain_pct) <= 0.0)
.sort((a, b) => Number(a.actual_gain_pct) - Number(b.actual_gain_pct)).slice(0, 2);
const winsAndSaves = [topWin, ...saves].filter(Boolean).slice(0, 3);
const pending = Object.values(DATA.trajectories || {}).filter(t => t.status === "awaiting_listing").slice(0, 4);
el.innerHTML = `
<div class="card-surface rounded-2xl p-4 sm:p-5 space-y-3">
<div class="flex flex-wrap items-center justify-between gap-2">
<div class="flex flex-wrap items-center gap-2">
<h3 class="text-sm font-bold">Market Window Closed — Recent Accurate Predictions</h3>
${aiInsightBadge(true)}
</div>
<button type="button" data-jump="track" class="jump-btn text-xs font-semibold text-[var(--link)] hover:underline cursor-pointer">Full Track Record →</button>
</div>
<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
${winsAndSaves.map(r => {
const isWin = r.signal === "APPLY";
return `
<div class="rounded-xl p-3.5 bg-[var(--content)] border border-[var(--border)] ${isWin ? "apply-glow" : ""} space-y-1.5">
<div class="flex items-center justify-between gap-2">
<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isWin ? "sig-apply" : "nogmp-pill"}">${isWin ? "ACCURATE CALL" : "GOOD SKIP"}</span>
<span class="text-[11px] tabular text-[var(--muted-foreground)]">${esc(r.listing_date)}</span>
</div>
<div class="font-bold text-sm leading-snug">${esc(r.company_name)}</div>
<div class="text-xs tabular text-[var(--muted-foreground)]">Called <strong class="text-[var(--foreground)]">${esc(r.signal)}</strong> · Sub ${fmtX(r.final_sub_total_x, 1)}</div>
<div class="text-sm font-bold tabular" style="color:${Number(r.actual_gain_pct) >= 0 ? "var(--success)" : "var(--error)"}">Actual: ${fmtSigned(r.actual_gain_pct, 1)}</div>
</div>`;
}).join("")}
</div>
</div>
${pending.length ? `
<div class="card-surface rounded-2xl p-4 sm:p-5 space-y-2.5">
<div class="flex flex-wrap items-center justify-between gap-2">
<h3 class="text-sm font-bold">Recently Closed · Awaiting Listing (${pending.length})</h3>
<span class="text-[11px] text-[var(--muted-foreground)]">Click any IPO to inspect its real D1→D3 trajectory</span>
</div>
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
${pending.map(t => `
<button type="button" data-pend-name="${esc(t.company_name)}" class="text-left rounded-xl p-3 bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] transition cursor-pointer space-y-1">
<div class="font-semibold text-xs leading-snug">${esc(t.company_name)}</div>
<div class="text-[10px] text-[var(--muted-foreground)] tabular">${esc(t.category)} · Closed ${esc(t.close_date)}</div>
<div class="text-xs font-bold tabular" style="color:${Number(t.last_gain) >= 0 ? "var(--success)" : "var(--error)"}">${t.last_gain !== null ? fmtSigned(t.last_gain, 1) : "—"} (${esc(t.last_day || "D3")})</div>
</button>`).join("")}
</div>
</div>` : ""}
`;
el.querySelectorAll("[data-pend-name]").forEach(btn => btn.addEventListener("click", () => openTrajectoryDrawer(btn.dataset.pendName)));
}
function renderLive() {
const rows = getFilteredLive();
lastSortedLive = rows;
renderLiveSummaryStrip(rows);
renderOpenTrendChart(rows);
const tbody = document.getElementById("liveTableBody");
const empty = document.getElementById("liveEmpty");
const cardsWrap = document.getElementById("liveCardsWrap");
const showcase = document.getElementById("emptyStateShowcase");
if (!rows.length) {
tbody.innerHTML = "";
const isWatchEmpty = currentFilter === "watchlist";
const emptyMsg = isWatchEmpty
? "No saved IPOs yet — switch to All and save any IPO to pin it here."
: "No open IPOs in this filter right now — browse Recent Wins & Saves or try Sandbox Mode in the ₹ Capital Optimizer below.";
empty.innerHTML = `<div class="text-center text-xs sm:text-sm text-[var(--muted-foreground)] py-4">${emptyMsg}</div>`;
empty.classList.remove("hidden");
cardsWrap.innerHTML = `<div class="col-span-full card-surface rounded-2xl py-6 px-4 text-center text-xs text-[var(--muted-foreground)]">${emptyMsg}</div>`;
if (showcase) showcase.classList.toggle("hidden", isWatchEmpty);
if (!isWatchEmpty) renderEmptyStateShowcase();
return;
}
empty.classList.add("hidden");
if (showcase) showcase.classList.add("hidden");
const needTable = window.innerWidth >= 768 && currentLiveView === "table";
const needCards = !needTable;
tbody.innerHTML = !needTable ? "" : rows.map((r, idx) => {
const wid = String(r.ig_id ?? r.company_name ?? "");
const watched = isWatched(r);
const gainClr = Number(r.pred_listing_gain_pct) >= 10 ? "var(--success)" : (Number(r.pred_listing_gain_pct) >= 0 ? "var(--foreground)" : "var(--error)");
const prob = Number(r.prob_positive_pct || 0);
const w5p = (r.emp_within_5pct !== null && r.emp_within_5pct !== undefined) ? `${r.emp_within_5pct}%` : "—";
const mm = getMinRetailMeta(r);
const bestLabel = r.best_allot_cat || "Retail";
return `
<tr data-idx="${idx}" class="row-clickable transition">
<td class="py-2 px-3 whitespace-nowrap">
<div class="flex items-center gap-1.5">
<button type="button" data-watch="${esc(wid)}" class="watch-btn w-7 h-7 shrink-0 ${watched ? "is-watched" : ""}" aria-label="${watched ? "Remove from saved" : "Save IPO"}" aria-pressed="${watched}" title="${watched ? "Remove from saved" : "Save IPO"}">${watchIconSvg(watched)}</button>
<span class="seal-tilt ${sigClass(r.signal)}">${esc(r.signal)}</span>
</div>
</td>
<td class="py-2 px-3">
<div class="flex flex-wrap items-center gap-2">
<span class="font-bold text-[var(--foreground)] text-xs sm:text-sm leading-snug">${esc(r.company_name)}</span>
${trajSparklineHtml(r)}
</div>
<div class="flex flex-wrap items-center gap-1.5 mt-1">
<span class="px-1.5 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] micro-chip text-[var(--muted-foreground)]">${esc(r.category)}</span>
${closingBadgeHtml(r)}
</div>
</td>
<td class="py-2 px-3 text-right tabular whitespace-nowrap">
<div class="font-semibold">₹${fmtNum(r.issue_price, 0)} <span class="text-[var(--muted-foreground)] font-normal">· ${fmtCr(r.issue_size_cr, 0)}</span></div>
<div class="text-[11px] text-[var(--muted-foreground)] mt-0.5">Total <strong class="text-[var(--foreground)]">${fmtX(r.live_sub_total_x, 2)}</strong> · QIB ${fmtX(r.live_qib_x, 1)}</div>
</td>
<td class="py-2 px-3 text-right tabular whitespace-nowrap">
<div class="inline-flex items-center gap-1.5 justify-end">
${aiInsightBadge(true)}
<span class="font-extrabold text-sm" style="color:${gainClr}">${fmtSigned(r.pred_listing_gain_pct, 1)}</span>
</div>
<div class="text-[11px] text-[var(--muted-foreground)] mt-0.5 flex items-center justify-end gap-1 flex-wrap" title="Chance of listing above issue price (0%+)">${borderlineTag(r)}<span>₹${fmtNum(r.pred_listing_price, 1)} · <strong>${fmtNum(prob, 0)}%</strong> Profit Odds · ±5%: ${w5p}</span></div>
</td>
<td class="py-2 px-3 text-right tabular whitespace-nowrap">
<div class="font-semibold text-[var(--foreground)]">${esc(bestLabel)}</div>
<div class="text-[11px] mt-0.5" title="Avg. Expected Profit = Allotment Odds × Profit if Allotted">${mm.ev !== null ? `<strong style="color:${mm.ev >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(mm.ev, true)} EV</strong> <span class="text-[var(--muted-foreground)]">(${mm.lots}L)</span>` : "—"}</div>
</td>
<td class="py-2 px-3 text-right whitespace-nowrap">
<div class="inline-flex items-center gap-1.5">
<button type="button" data-share="${idx}" class="share-btn px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] text-[11px] font-semibold text-[var(--foreground)]" title="Share on X or WhatsApp">Share</button>
<a href="#capitalOptimizerCard" data-addopt="${idx}" class="px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-[11px] font-semibold text-[var(--foreground)] transition">+ Optimizer</a>
<span class="text-[11px] font-semibold text-[var(--link)]">Details →</span>
</div>
</td>
</tr>
`;
}).join("");
cardsWrap.innerHTML = !needCards ? "" : rows.map((r, idx) => {
const wid = String(r.ig_id ?? r.company_name ?? "");
const watched = isWatched(r);
const gainClr = Number(r.pred_listing_gain_pct) >= 10 ? "var(--success)" : (Number(r.pred_listing_gain_pct) >= 0 ? "var(--foreground)" : "var(--error)");
const mm = getMinRetailMeta(r);
return `
<div data-idx="${idx}" class="card-surface card-hover rounded-2xl p-3 space-y-2 row-clickable flex flex-col justify-between ${r.signal === "APPLY" ? "apply-glow" : ""}">
<div class="space-y-2.5">
<div class="flex items-start justify-between gap-2">
<div class="min-w-0">
<div class="flex items-center gap-1.5">
<button type="button" data-watch="${esc(wid)}" class="watch-btn w-7 h-7 shrink-0 ${watched ? "is-watched" : ""}" aria-label="${watched ? "Remove from saved" : "Save IPO"}" aria-pressed="${watched}">${watchIconSvg(watched)}</button>
<div class="font-bold text-sm leading-tight break-words">${esc(r.company_name)}</div>
</div>
<div class="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] mt-1 pl-7">
<span>${esc(r.category)}</span>·${closingBadgeHtml(r)}
</div>
</div>
<div class="col-end shrink-0"><span class="seal-tilt shrink-0 ${sigClass(r.signal)}">${esc(r.signal)}</span>${borderlineTag(r)}</div>
</div>
<div class="grid grid-cols-3 gap-2 text-center bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
<div><div class="text-[10px] text-[var(--muted-foreground)]">Issue ₹</div><div class="font-bold tabular text-xs sm:text-sm">₹${fmtNum(r.issue_price, 0)}</div></div>
<div><div class="text-[10px] text-[var(--muted-foreground)]">Pred Gain</div><div class="font-bold tabular text-xs sm:text-sm" style="color:${gainClr}">${fmtSigned(r.pred_listing_gain_pct, 1)}</div></div>
<div><div class="text-[10px] text-[var(--muted-foreground)]">Profit Odds</div><div class="font-bold tabular text-xs sm:text-sm">${fmtNum(r.prob_positive_pct, 0)}%</div></div>
</div>
<div class="flex flex-wrap items-center justify-between gap-2 text-xs">
<span class="text-[var(--muted-foreground)] tabular">Sub <strong class="text-[var(--foreground)]">${fmtX(r.live_sub_total_x, 2)}</strong> · QIB ${fmtX(r.live_qib_x, 1)}</span>
<span class="inline-flex items-center gap-1.5">${aiInsightBadge(true)} ${trajSparklineHtml(r)}</span>
</div>
<div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)] tabular">
<span>Best: <strong class="text-[var(--foreground)]">${esc(r.best_allot_cat || "—")}</strong></span>
<span>${mm.ev !== null ? `Avg. EV (${mm.lots}L): <strong style="color:${mm.ev >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(mm.ev, true)}</strong>` : ""}</span>
</div>
</div>
<div class="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)] text-xs">
<a href="#capitalOptimizerCard" data-addopt="${idx}" class="px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] text-[11px] font-semibold text-[var(--foreground)]">+ Optimizer</a>
<div class="flex items-center gap-1.5 shrink-0">
<button type="button" data-share="${idx}" class="share-btn px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--content)] text-[11px] font-semibold text-[var(--foreground)]">Share</button>
<span class="text-[11px] font-semibold text-[var(--link)]">Details →</span>
</div>
</div>
</div>
`;
}).join("");
document.querySelectorAll("#liveTableBody [data-addopt], #liveCardsWrap [data-addopt]").forEach(a => {
a.addEventListener("click", e => {
e.preventDefault();
e.stopPropagation();
switchLiveSub("optimizer");
});
});
document.querySelectorAll("#liveTableBody [data-watch], #liveCardsWrap [data-watch]").forEach(btn => {
btn.addEventListener("click", e => { e.stopPropagation(); toggleWatch(btn.dataset.watch); });
});
document.querySelectorAll("#liveTableBody [data-share], #liveCardsWrap [data-share]").forEach(btn => {
btn.addEventListener("click", e => { e.stopPropagation(); shareIpo(lastSortedLive[Number(btn.dataset.share)]); });
});
document.querySelectorAll("#liveTableBody tr[data-idx], #liveCardsWrap [data-idx]").forEach(el => {
el.addEventListener("click", () => openDrawer(lastSortedLive[Number(el.dataset.idx)]));
});
}
function smartTrimJs(txt, maxLen) {
const s = String(txt || "").trim();
if (s.length <= maxLen) return s;
const cut = s.slice(0, maxLen);
for (const sep of [". ", "! ", "? "]) {
const idx = cut.lastIndexOf(sep);
if (idx >= Math.floor(maxLen * 0.5)) return cut.slice(0, idx + 1).trim();
}
const sp = cut.lastIndexOf(" ");
return (sp > 0 ? cut.slice(0, sp).replace(/[ ,;:-]+$/, "") : cut) + "…";
}
function openTrajectoryDrawer(companyName) {
const liveMatch = (DATA.live || []).find(x => x.company_name === companyName);
if (liveMatch) { openDrawer(liveMatch); return; }
const t = getTraj(companyName);
if (!t) return;
lastDrawerTrigger = document.activeElement;
document.body.style.overflow = "hidden";
const dp = t.daily_points || [];
const lastPt = dp[dp.length - 1] || {};
const gainClr = Number(lastPt.gain ?? 0) >= 10 ? "var(--success)" : (Number(lastPt.gain ?? 0) >= 0 ? "var(--foreground)" : "var(--error)");
const actBadge = t.actual_gain_pct !== null && t.actual_gain_pct !== undefined
? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--content)] border border-[var(--border)] text-[var(--link)] tabular">Actual: ${fmtSigned(t.actual_gain_pct, 2)}</span>`
: `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">${t.status === "awaiting_listing" ? "Awaiting listing" : "Tracked"}</span>`;
document.getElementById("drawerContent").innerHTML = `
<div class="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
<div class="min-w-0">
<div class="flex flex-wrap items-center gap-1.5">
<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${sigClass(lastPt.signal || "AVOID")}">${esc(lastPt.signal || "—")}</span>
<span class="text-xs text-[var(--muted-foreground)]">${esc(t.category)}</span>
${actBadge}
</div>
<h3 class="text-lg font-bold mt-1.5 leading-tight">${esc(t.company_name)}</h3>
<div class="text-xs text-[var(--muted-foreground)] mt-1 tabular flex flex-wrap items-center gap-1.5">
${closingBadgeHtml({ close_date: t.close_date, closing_today: "No" })}
${t.listing_date ? `<span>· Listed ${esc(t.listing_date)}</span>` : ""}
</div>
</div>
<button id="closeDrawerBtn" type="button" class="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--border)] text-xs font-bold cursor-pointer shrink-0" aria-label="Close">×</button>
</div>
<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">First (${esc(t.first_day || "—")})</div>
<div class="text-base font-bold tabular mt-0.5">${t.first_gain !== null ? fmtSigned(t.first_gain, 2) : "—"}</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">Latest (${esc(t.last_day || "—")})</div>
<div class="text-base font-bold tabular mt-0.5" style="color:${gainClr}">${t.last_gain !== null ? fmtSigned(t.last_gain, 2) : "—"}</div>
</div>
<div class="col-span-2 sm:col-span-1 bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">Actual Listing</div>
<div class="text-base font-bold tabular mt-0.5" style="color:var(--link)">${t.actual_gain_pct !== null ? fmtSigned(t.actual_gain_pct, 2) : "Pending"}</div>
</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
<div class="flex flex-wrap items-center justify-between gap-2">
<div class="flex flex-wrap items-center gap-1.5">
<span class="text-xs font-bold">D1 → D3 Trajectory</span>
${trajTrendBadge(t)}
</div>
<div class="inline-flex p-0.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[10px]">
<button id="drawerTrajDaily" type="button" class="tab-seg active px-2 py-0.5 rounded-md text-[var(--muted-foreground)] cursor-pointer">Daily D1–D3</button>
<button id="drawerTrajAll" type="button" class="tab-seg px-2 py-0.5 rounded-md text-[var(--muted-foreground)] cursor-pointer">All Snapshots</button>
</div>
</div>
<div id="drawerTrajChart" class="w-full relative"></div>
<div id="drawerTrajTip" class="scatter-tip hidden fixed z-[60] px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs"></div>
</div>
<div class="text-[11px] text-[var(--muted-foreground)]">Built strictly from real logged intraday snapshots. Missing subscription days are left blank (never interpolated).</div>
`;
document.getElementById("detailDrawer").classList.remove("hidden");
document.getElementById("closeDrawerBtn")?.addEventListener("click", closeDrawer);
document.getElementById("closeDrawerBtn")?.focus();
const cw = document.getElementById("drawerTrajChart");
const tp = document.getElementById("drawerTrajTip");
renderSingleTrajectoryChart(cw, tp, t, "daily");
document.getElementById("drawerTrajDaily")?.addEventListener("click", e => {
e.currentTarget.classList.add("active");
document.getElementById("drawerTrajAll")?.classList.remove("active");
renderSingleTrajectoryChart(cw, tp, t, "daily");
});
document.getElementById("drawerTrajAll")?.addEventListener("click", e => {
e.currentTarget.classList.add("active");
document.getElementById("drawerTrajDaily")?.classList.remove("active");
renderSingleTrajectoryChart(cw, tp, t, "all");
});
}
function openDrawer(r) {
if (!r) return;
if (!fullDataLoaded && window.__DATA_URL) {
ensureFullData().then(() => openDrawer(r));
return;
}
trackEvent("ipo_drawer_open", { ipo: r.company_name, signal: r.signal || "", category: r.category || "" });
lastDrawerTrigger = document.activeElement;
document.body.style.overflow = "hidden";
const gainClr = Number(r.pred_listing_gain_pct) >= 10 ? "var(--success)" : (Number(r.pred_listing_gain_pct) >= 0 ? "var(--foreground)" : "var(--error)");
const odds = r.allotment_odds || [];
const stClr = st => (st === "SURE-SHOT" || st === "HIGH") ? "var(--success)" : (st === "MODERATE" ? "var(--warning)" : "var(--error)");
const stCls = st => (st === "SURE-SHOT" || st === "HIGH") ? "sig-apply" : (st === "MODERATE" ? "sig-selective" : "sig-avoid");
const wid = String(r.ig_id ?? r.company_name ?? "");
const watched = isWatched(r);
const traj = getTraj(r.company_name);
const ins = r.ai_insight;
const sc = r.rhp_scan;
const rhpScore = sc?.governance_score;
const topRedFlag = (sc?.red_flags || [])[0];
const isZip = r.rhp_url && /\.zip(\?|$)/i.test(String(r.rhp_url));
let stalePill = "";
if (ins) {
const subMoved = (ins.source_sub_total_x !== null && ins.source_sub_total_x !== undefined && r.live_sub_total_x !== null && r.live_sub_total_x !== undefined && ins.source_sub_total_x > 0)
? Math.abs(Number(r.live_sub_total_x) - Number(ins.source_sub_total_x)) / Math.max(Number(ins.source_sub_total_x), 0.1) > 0.15 : false;
const gainMoved = (ins.source_pred_gain_pct !== null && ins.source_pred_gain_pct !== undefined)
? Math.abs(Number(r.pred_listing_gain_pct) - Number(ins.source_pred_gain_pct)) > 1.5 : false;
const stageMoved = (ins.source_prediction_stage && r.prediction_stage) ? (ins.source_prediction_stage !== r.prediction_stage) : false;
const timeStale = (ins.generated_at_ist && DATA.run_timestamp_ist)
? (ins.generated_at_ist.slice(0, 10) < DATA.run_timestamp_ist.slice(0, 10) || (ins.generated_at_ist.slice(0, 10) === DATA.run_timestamp_ist.slice(0, 10) && ins.generated_at_ist !== DATA.run_timestamp_ist && (ins.source_sub_total_x === undefined || subMoved || gainMoved || stageMoved)))
: false;
if (subMoved || gainMoved || stageMoved || timeStale) {
stalePill = `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold sig-selective" title="Underlying live subscription, forecast, or model stage moved since this memo was generated">Stale vs. live ML</span>`;
}
}
const bullTxt = ins?.bull_case ? smartTrimJs(ins.bull_case, 190) : (sc?.green_flags?.[0] ? `${sc.green_flags[0].title} — ${sc.green_flags[0].detail}` : "Demand & structure drivers captured in ML forecast.");
const bearTxt = ins?.bear_case ? smartTrimJs(ins.bear_case, 190) : (r.drivers ? smartTrimJs(r.drivers, 170) : "Monitor final-day QIB & NII bids before close.");
const flagTxt = topRedFlag ? `${topRedFlag.title} — ${smartTrimJs(topRedFlag.detail, 140)}` : (ins?.key_risk ? smartTrimJs(ins.key_risk, 170) : "No major structural red flag triggered by rubric.");
const verdictTs = ins?.generated_at_ist || DATA.run_timestamp_ist;
document.getElementById("drawerContent").innerHTML = `
<div class="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
<div class="min-w-0">
<div class="flex flex-wrap items-center gap-1.5">
<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${sigClass(r.signal)}">${esc(r.signal)}</span>
${borderlineTag(r)}
<span class="text-xs text-[var(--muted-foreground)]">${esc(r.category)} · ${r.prediction_stage === "closing_day_awaiting_d3_bids" ? "D3 awaiting bids · Day-2 model" : (r.prediction_stage === "closing_day_early" ? "D3 early (<2 PM) · Day-2 model" : (r.model_used === "day2_fallback" ? "Day-2 model" : "Closing-day model"))}</span>
</div>
<h3 class="text-lg font-bold mt-1.5 leading-tight break-words">${esc(r.company_name)}</h3>
<div class="text-xs text-[var(--muted-foreground)] mt-1.5 tabular drawer-meta-row">${closingBadgeHtml(r, true)}<span>Size ${fmtCr(r.issue_size_cr, 1)}</span><span>Bid upd. ${esc(r.latest_bid_time || "—")}</span>${r.prediction_stage === "closing_day_awaiting_d3_bids" ? `<span class="stage-wait-pill" title="Exchange D3 bids have not arrived yet — holding Day-2 model to avoid false midnight drop">D3 bids pending</span>` : (r.prediction_stage === "closing_day_early" ? `<span class="stage-wait-pill" title="Before 2:00 PM IST closing bids are still immature — holding Day-2 model">Early D3 · Day-2 model</span>` : "")}<span class="src-tag src-fact" title="Exchange / RHP verified facts">FACT</span></div>
${closingDrawerStripHtml(r)}
${(r.allotment_date || r.listing_date || r.registrar_name) ? `<div class="text-[11px] text-[var(--muted-foreground)] mt-1 tabular drawer-dates-row">${r.allotment_date ? `<span>Allot: <strong class="text-[var(--foreground)]">${esc(r.allotment_date)}</strong></span>` : ""}${r.refund_date ? `<span>Unblock: <strong class="text-[var(--foreground)]">${esc(r.refund_date)}</strong></span>` : ""}${r.listing_date ? `<span>Lists: <strong class="text-[var(--foreground)]">${esc(r.listing_date)}</strong></span>` : ""}${r.registrar_name ? `<span>Reg: <strong class="text-[var(--foreground)]">${esc(r.registrar_name)}</strong></span>` : ""}</div>` : ""}
${r.company_about ? `<p class="text-[11.5px] leading-relaxed text-[var(--muted-foreground)] mt-2 pt-2 border-t border-[var(--border)]"><strong class="text-[var(--foreground)]">What they do:</strong> ${esc(r.company_about)}</p>` : ""}
</div>
<div class="flex items-center gap-1.5 shrink-0">
<button id="drawerWatchBtn" type="button" class="watch-btn w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--content)] ${watched ? "is-watched" : ""}" aria-label="${watched ? "Remove from saved" : "Save IPO"}" aria-pressed="${watched}" title="${watched ? "Remove from saved" : "Save IPO"}">${watchIconSvg(watched)}</button>
<button id="closeDrawerBtn" type="button" class="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--border)] text-xs font-bold cursor-pointer" aria-label="Close">×</button>
</div>
</div>
<!-- Single Merged QUICK VERDICT Card -->
<div class="rounded-2xl p-3.5 sm:p-4 space-y-3 border border-[var(--border)]" style="background: linear-gradient(180deg, color-mix(in srgb, var(--primary) 7%, var(--content)) 0%, var(--content) 65%);">
<div class="flex flex-wrap items-center justify-between gap-1.5">
<div class="flex flex-wrap items-center gap-1.5">
${aiInsightBadge()}
${rhpScore !== undefined && rhpScore !== null ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular ${rhpScore >= 70 ? "sig-apply" : (rhpScore >= 50 ? "sig-selective" : "sig-avoid")}">RHP ${rhpScore}/100</span>` : ""}
</div>
<div class="flex flex-wrap items-center gap-1.5">
<span class="px-2 py-0.5 rounded-full text-[10px] bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]">As of ${esc(verdictTs)}</span>
${stalePill}
</div>
</div>
<div class="drawer-kpis bg-[var(--background)] border border-[var(--border)] rounded-xl p-2.5">
<div>
<div class="text-[10px] text-[var(--muted-foreground)]">Pred. Listing <span class="src-tag src-est">EST</span></div>
<div class="text-sm sm:text-base font-bold tabular mt-0.5" style="color:${gainClr}">₹${fmtNum(r.pred_listing_price, 2)}</div>
<div class="text-[10px] font-semibold tabular" style="color:${gainClr}">${fmtSigned(r.pred_listing_gain_pct, 2)}</div>
</div>
<div>
<div class="text-[10px] text-[var(--muted-foreground)]">±5% Band <span class="src-tag src-est">EST</span></div>
<div class="text-[11px] sm:text-sm font-bold tabular mt-1">${esc(r.range_pm5_price || "—")}</div>
<div class="text-[10px] text-[var(--muted-foreground)] tabular">P(±5%): ${(r.emp_within_5pct !== null && r.emp_within_5pct !== undefined) ? `${r.emp_within_5pct}%` : "—"}</div>
</div>
<div>
<div class="text-[10px] text-[var(--muted-foreground)]">Profit Odds <span class="src-tag src-est">EST</span></div>
<div class="text-sm sm:text-base font-bold tabular mt-0.5">${fmtNum(r.prob_positive_pct, 0)}%</div>
<div class="text-[10px] text-[var(--muted-foreground)] tabular">Sub ${fmtX(r.live_sub_total_x, 2)}</div>
</div>
</div>
<div class="drawer-bullets">
<span class="font-bold" style="color:var(--success)">Bull</span><span class="text-[var(--foreground)]">${esc(bullTxt)}</span>
<span class="font-bold" style="color:var(--warning)">Bear</span><span class="text-[var(--foreground)]">${esc(bearTxt)}</span>
<span class="font-bold" style="color:var(--error)">Red Flag</span><span class="text-[var(--foreground)]">${esc(flagTxt)}</span>
</div>
</div>
<!-- D1 → D2 → D3 Predicted Gain Line Chart -->
<div id="drawerTrajSection" class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
<div class="flex flex-wrap items-center justify-between gap-2">
<div class="flex flex-wrap items-center gap-1.5">
<span class="text-xs font-bold">D1 → D3 Gain Trajectory</span>
${trajTrendBadge(traj)}
</div>
<div class="drawer-traj-toggle">
<button id="drawerTrajDaily" type="button" class="drawer-traj-btn active">Daily D1–D3</button>
<button id="drawerTrajAll" type="button" class="drawer-traj-btn">All Snapshots</button>
</div>
</div>
<div id="drawerTrajChart" class="w-full relative overflow-hidden"></div>
<div id="drawerTrajTip" class="scatter-tip hidden fixed z-[60] px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs"></div>
${ins?.verdict_rationale ? `<p class="text-[11px] text-[var(--muted-foreground)] pt-2 border-t border-[var(--border)] leading-relaxed">${esc(smartTrimJs(ins.verdict_rationale, 320))}</p>` : `<p class="text-[11px] text-[var(--muted-foreground)] pt-2 border-t border-[var(--border)] leading-relaxed">${esc(smartTrimJs(r.drivers || "Quantitative forecast derived strictly from demand, anchor & macro inputs (no GMP).", 260))}</p>`}
</div>
<div class="drawer-subs text-xs">
<div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2"><div class="text-[10px] text-[var(--muted-foreground)]">Total</div><div class="font-bold tabular mt-0.5">${fmtX(r.live_sub_total_x, 2)}</div></div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2"><div class="text-[10px] text-[var(--muted-foreground)]">QIB</div><div class="font-bold tabular mt-0.5">${fmtX(r.live_qib_x, 2)}</div></div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2"><div class="text-[10px] text-[var(--muted-foreground)]">NII</div><div class="font-bold tabular mt-0.5">${fmtX(r.live_nii_x, 2)}</div></div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-lg p-2"><div class="text-[10px] text-[var(--muted-foreground)]">Retail</div><div class="font-bold tabular mt-0.5">${fmtX(r.live_retail_x, 2)}</div></div>
</div>
<!-- Collapsible Allotment Odds -->
<details open class="bg-[var(--content)] border border-[var(--border)] rounded-xl overflow-hidden">
<summary class="px-3.5 py-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] cursor-pointer select-none">
<span>Category-Wise Allotment Odds <span class="src-tag src-calc">CALC</span> · Best: ${esc(r.best_allot_cat || "—")}</span>
<span class="text-[var(--link)] text-[11px] normal-case font-semibold">▾</span>
</summary>
<div class="p-3 pt-1 space-y-2 border-t border-[var(--border)]">
${odds.map(o => `
<div class="bg-[var(--background)] border border-[var(--border)] rounded-xl p-2.5 space-y-1.5 text-xs">
<div class="flex items-center justify-between gap-2">
<span class="font-semibold">${esc(o.category)} <span class="ml-1 px-1.5 py-0.5 rounded-full font-semibold ${stCls(o.status)}">${esc(o.status)}</span></span>
<strong class="tabular" style="color:${stClr(o.status)}">${fmtNum(o.prob_pct, 1)}%</strong>
</div>
<div class="w-full h-2 rounded-full bg-[var(--content)] overflow-hidden">
<div class="h-full rounded-full" style="width:${Math.min(Math.max(o.prob_pct, 1), 100)}%; background:${stClr(o.status)}"></div>
</div>
<div class="flex flex-wrap justify-between text-[var(--muted-foreground)]">
<span>Min: ${fmtINR(o.min_capital_inr)} · Lot: ${fmtINR(o.allotted_value_inr)}</span>
<span>EV: <strong style="color:${(o.ev_inr ?? 0) >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(o.ev_inr, true)}</strong></span>
</div>
<div class="text-[11px] text-[var(--muted-foreground)] opacity-85">${esc(o.rule_note)}</div>
</div>
`).join("")}
</div>
</details>
<!-- Collapsible Anchor Book -->
<details class="bg-[var(--content)] border border-[var(--border)] rounded-xl overflow-hidden">
<summary class="px-3.5 py-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] cursor-pointer select-none">
<span>Anchor Book (${r.anchor_total_count || (r.anchor_roster || []).length} Funds)</span>
<span class="text-[var(--link)] text-[11px] normal-case font-semibold">▾</span>
</summary>
<div id="drawerAnchorSection" class="p-3 pt-2 border-t border-[var(--border)] space-y-2 text-xs"></div>
</details>
<!-- Collapsible Full RHP Details -->
<details class="bg-[var(--content)] border border-[var(--border)] rounded-xl overflow-hidden">
<summary class="px-3.5 py-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] cursor-pointer select-none">
<span>Full RHP Details ${rhpScore !== undefined && rhpScore !== null ? `· Rubric ${rhpScore}/100` : ""}</span>
<span class="text-[var(--link)] text-[11px] normal-case font-semibold">▾</span>
</summary>
<div id="drawerRhpSection" class="p-3 pt-2 border-t border-[var(--border)] space-y-2 text-xs"></div>
</details>
<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
<button id="drawerShareBtn" type="button" class="share-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs bg-[var(--content)] border border-[var(--border)] text-[var(--foreground)] cursor-pointer">
Share (X / WhatsApp)
</button>
${r.allotment_url ? `<a href="${esc(r.allotment_url)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-[var(--link)] transition">Check Allotment ↗</a>` : ""}
${r.rhp_url ? `<a href="${esc(r.rhp_url)}" target="_blank" rel="noopener noreferrer" title="${isZip ? "Downloads a ZIP archive from NSE/SEBI" : "Opens official SEBI RHP filing"}" class="drawer-rhp-full w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition">Official SEBI RHP${isZip ? " (ZIP)" : ""} ↗</a>` : ""}
</div>
`;
document.getElementById("detailDrawer").classList.remove("hidden");
document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
document.getElementById("closeDrawerBtn")?.focus();
document.getElementById("drawerShareBtn")?.addEventListener("click", () => shareIpo(r));
document.getElementById("drawerWatchBtn")?.addEventListener("click", e => {
toggleWatch(wid);
const nowW = isWatched(r);
const b = e.currentTarget;
b.classList.toggle("is-watched", nowW);
b.innerHTML = watchIconSvg(nowW);
b.setAttribute("aria-pressed", String(nowW));
b.setAttribute("aria-label", nowW ? "Remove from watchlist" : "Add to watchlist");
});
const cw = document.getElementById("drawerTrajChart");
const tp = document.getElementById("drawerTrajTip");
renderSingleTrajectoryChart(cw, tp, traj, "daily");
document.getElementById("drawerTrajDaily")?.addEventListener("click", e => {
e.currentTarget.classList.add("active");
document.getElementById("drawerTrajAll")?.classList.remove("active");
renderSingleTrajectoryChart(cw, tp, traj, "daily");
});
document.getElementById("drawerTrajAll")?.addEventListener("click", e => {
e.currentTarget.classList.add("active");
document.getElementById("drawerTrajDaily")?.classList.remove("active");
renderSingleTrajectoryChart(cw, tp, traj, "all");
});
renderDrawerRhp(r);
renderDrawerAnchor(r);
if (!fullDataLoaded) {
ensureFullData().then(() => {
const dr = document.getElementById("detailDrawer");
if (dr && !dr.classList.contains("hidden")) renderDrawerAnchor(r);
});
}
}
function renderDrawerRhp(r) {
const el = document.getElementById("drawerRhpSection");
if (!el) return;
const sc = r.rhp_scan;
if (!sc) { el.innerHTML = ""; return; }
const score = Number(sc.governance_score || 0);
const clr = score >= 70 ? "var(--success)" : (score >= 50 ? "var(--warning)" : "var(--error)");
const cls = score >= 70 ? "sig-apply" : (score >= 50 ? "sig-selective" : "sig-avoid");
const sevCls = s => s === "HIGH" ? "sig-avoid" : (s === "MED" ? "sig-selective" : "bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]");
const promLine = (r.promoter_pre_pct !== null && r.promoter_pre_pct !== undefined && r.promoter_post_pct !== null && r.promoter_post_pct !== undefined)
? `Promoter: ${fmtNum(r.promoter_pre_pct, 1)}% → ${fmtNum(r.promoter_post_pct, 1)}%` : "";
const lmLine = (r.lead_managers && r.lead_managers.length) ? `BRLM: ${esc(r.lead_managers[0])}` : "";
const isZip = r.rhp_url && /\.zip(\?|$)/i.test(String(r.rhp_url));
const rhpLink = r.rhp_url ? `<a href="${esc(r.rhp_url)}" target="_blank" rel="noopener noreferrer" title="${isZip ? "Downloads a ZIP archive from NSE/SEBI" : "Opens official SEBI RHP filing"}" class="text-[var(--link)] hover:underline font-semibold whitespace-nowrap">SEBI RHP${isZip ? " (ZIP)" : ""} ↗</a>` : "";
const cleanFlagDetail = txt => {
const s = String(txt || "").trim();
if (!s) return "";
if (s.length >= 90 && !/[.!?…"')]$/.test(s) && s.includes(" ")) {
const i = s.lastIndexOf(" ");
return (i > 40 ? s.slice(0, i).replace(/[,;:\s]+$/, "") : s) + "…";
}
return s;
};
el.innerHTML = `
<div class="flex flex-wrap items-center justify-between gap-2">
${rhpLink}
<span class="px-2 py-0.5 rounded-full micro-chip ${cls} tabular" title="Rubric score: >=70 Low Risk, 50-69 Moderate Risk, <50 High Risk">Rubric: ${score}/100 · ${esc(sc.risk_grade)}</span>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
<div class="space-y-1">
<div class="w-full h-2 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--border)]">
<div class="h-full rounded-full" style="width:${Math.min(Math.max(score, 4), 100)}%; background:${clr}"></div>
</div>
<div class="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[var(--muted-foreground)]">
<span>Proceeds: <strong class="text-[var(--foreground)]">${esc(sc.proceeds_verdict)}</strong></span>
<span>${[promLine, lmLine].filter(Boolean).join(" · ")}</span>
</div>
</div>
${(sc.red_flags || []).length ? `<div class="space-y-1.5">${sc.red_flags.map(f => `
<div class="flex items-start gap-2 bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
<span class="px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 mt-0.5 ${sevCls(f.severity)}">${esc(f.severity)}</span>
<div class="leading-snug"><strong class="text-[var(--foreground)]">${esc(f.title)}</strong> <span class="text-[var(--muted-foreground)]">— ${esc(cleanFlagDetail(f.detail))}</span></div>
</div>`).join("")}</div>` : ""}
${(sc.green_flags || []).length ? `<div class="space-y-1">${sc.green_flags.map(g => `
<div class="flex items-start gap-1.5 text-[11px] leading-snug"><span style="color:var(--success);font-weight:700;">OK</span><span><strong class="text-[var(--foreground)]">${esc(g.title)}</strong> <span class="text-[var(--muted-foreground)]">— ${esc(cleanFlagDetail(g.detail))}</span></span></div>`).join("")}</div>` : ""}
<div class="text-[11px] text-[var(--muted-foreground)] pt-1.5 border-t border-[var(--border)] space-y-1">
<div><strong class="text-[var(--foreground)]">Qualitative note:</strong> ${esc((() => { const s = smartTrimJs(sc.summary, 280); if (s && !/[.!?…"']$/.test(s) && s.includes(" ")) { const i = s.lastIndexOf(" "); return (i > 60 ? s.slice(0, i).replace(/[,;:\s]+$/, "") : s) + "…"; } return s; })())}</div>
<div class="text-[10px] opacity-75">${sc.powered_by === "rule_engine" ? "Deterministic rule engine" : "Qualitative summary separate from rubric score"}</div>
</div>
</div>
`;
}
function renderDrawerAnchor(r) {
const el = document.getElementById("drawerAnchorSection");
if (!el) return;
const ap = (DATA.anchor_perf || {})[r.category] || (DATA.anchor_perf || {}).all;
const roster = r.anchor_roster || [];
const hasAnc = r.has_anchor === "Yes";
const benchHtml = ap ? `
<div class="flex flex-wrap justify-between gap-1 text-[10px] text-[var(--muted-foreground)] pt-1.5 border-t border-[var(--border)]">
<span>${esc(r.category)} history: With anchor <strong class="text-[var(--foreground)]">${ap.with_anc.win_pos}% win</strong> (avg ${fmtSigned(ap.with_anc.avg, 1)})</span>
<span>No anchor: <strong class="text-[var(--foreground)]">${ap.without_anc.win_pos}% win</strong> (avg ${fmtSigned(ap.without_anc.avg, 1)})</span>
</div>` : "";
if (!hasAnc || !roster.length) {
el.innerHTML = `
<div class="flex items-center justify-between gap-2">
<span class="font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Anchor Book</span>
<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${hasAnc ? "sig-selective" : "sig-avoid"}">${hasAnc ? "Roster pending" : "No Anchor"}</span>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3 space-y-1.5">
<div class="text-[var(--muted-foreground)]">${hasAnc ? "Anchor book active — individual fund roster not yet published." : "No institutional anchor book committed before bidding."}</div>
${benchHtml}
</div>
`;
return;
}
const t1 = r.anchor_tier1_pct;
const top3 = r.anchor_top3_pct;
const totalFunds = r.anchor_total_count || roster.length;
const hasMore = roster.length > 6;
const renderRows = list => list.map(a => `
<div class="px-2.5 py-1.5 flex items-start justify-between gap-2 text-[11px]">
<div class="min-w-0 flex items-start gap-1.5">
${a.tier1 ? `<span class="px-1 py-0.5 mt-0.5 rounded text-[9px] font-bold sig-apply shrink-0">T1</span>` : ""}
<span class="break-words font-medium leading-snug" title="${esc(a.name)}">${esc(a.name)}</span>
</div>
<div class="shrink-0 tabular text-right whitespace-nowrap">
<strong>₹${fmtNum(a.amt_cr, 1)} Cr</strong>
${a.pct_alloc !== null ? `<span class="text-[var(--muted-foreground)]"> (${fmtNum(a.pct_alloc, 0)}%)</span>` : ""}
</div>
</div>`).join("");
el.innerHTML = `
<div class="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 space-y-2">
<div class="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular">
<span>Total: <strong>₹${fmtNum(r.anchor_amount_cr, 1)} Cr</strong> (${fmtNum(r.anchor_pct, 1)}% of issue)</span>
<div class="flex items-center gap-1.5">
${t1 !== null && t1 !== undefined ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${t1 >= 40 ? "sig-apply" : (t1 > 0 ? "sig-selective" : "sig-avoid")}">T1: ${fmtNum(t1, 0)}%</span>` : ""}
${top3 !== null && top3 !== undefined && top3 >= 70 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold sig-selective">Top-3: ${fmtNum(top3, 0)}%</span>` : ""}
<span class="text-[var(--muted-foreground)]">${r.anchor_tier1_count || 0}/${totalFunds} T1</span>
</div>
</div>
<div id="anchorRosterList" class="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden">
${renderRows(roster.slice(0, 6))}
</div>
${totalFunds > 6 ? `<div class="flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
<span id="anchorShownLbl">Top 6 of ${totalFunds} shown</span>
${hasMore ? `<button id="anchorToggleBtn" type="button" class="text-[var(--link)] font-semibold hover:underline cursor-pointer">Show all ${roster.length} loaded →</button>` : ""}
</div>` : ""}
${benchHtml}
</div>
`;
if (hasMore) {
let expanded = false;
document.getElementById("anchorToggleBtn")?.addEventListener("click", () => {
expanded = !expanded;
const listEl = document.getElementById("anchorRosterList");
const lblEl = document.getElementById("anchorShownLbl");
const btnEl = document.getElementById("anchorToggleBtn");
if (listEl) listEl.innerHTML = renderRows(expanded ? roster : roster.slice(0, 6));
if (lblEl) lblEl.textContent = expanded ? `Showing ${roster.length} of ${totalFunds}` : `Top 6 of ${totalFunds} shown`;
if (btnEl) btnEl.textContent = expanded ? "Show top 6" : `Show all ${roster.length} loaded →`;
});
}
}
function closeDrawer() {
document.getElementById("detailDrawer").classList.add("hidden");
document.body.style.overflow = "";
if (lastDrawerTrigger && typeof lastDrawerTrigger.focus === "function") {
try { lastDrawerTrigger.focus(); } catch (e) {}
lastDrawerTrigger = null;
}
}
document.getElementById("drawerBackdrop").addEventListener("click", closeDrawer);
document.addEventListener("keydown", e => {
if (e.key === "Escape") {
const ny = document.getElementById("nyOverlay");
if (ny && !ny.classList.contains("hidden")) { closeNyOverlay(); return; }
const sm = document.getElementById("shareModal");
if (sm && !sm.classList.contains("hidden")) { closeShareModal(); return; }
closeDrawer();
} else if (e.key === "Enter") {
const ny = document.getElementById("nyOverlay");
if (ny && !ny.classList.contains("hidden")) { closeNyOverlay(); }
}
});
let nyTimer = null, nyRaf = null, nyClosed = false;
function closeNyOverlay() {
if (nyClosed) return;
nyClosed = true;
if (nyTimer) { clearInterval(nyTimer); nyTimer = null; }
if (nyRaf) { cancelAnimationFrame(nyRaf); nyRaf = null; }
const ov = document.getElementById("nyOverlay");
if (!ov) return;
ov.classList.add("ny-hide");
document.body.style.overflow = "";
setTimeout(() => ov.classList.add("hidden"), 390);
trackEvent("new_year_2027_dismiss");
}
function initNewYearBanner() {
const ov = document.getElementById("nyOverlay");
if (!ov) return;
const nowIst = new Date(Date.now() + new Date().getTimezoneOffset() * 60000 + 5.5 * 3600000);
const iso = `${nowIst.getFullYear()}-${String(nowIst.getMonth() + 1).padStart(2, "0")}-${String(nowIst.getDate()).padStart(2, "0")}`;
if (iso > "2027-01-07" && !window.__FORCE_NY) return;
ov.classList.remove("hidden");
document.body.style.overflow = "hidden";
document.getElementById("nyEnterBtn")?.addEventListener("click", closeNyOverlay);
let left = 5;
const lbl = document.getElementById("nyCountdown");
const fill = document.getElementById("nyBarFill");
if (fill) requestAnimationFrame(() => { fill.style.transform = `scaleX(${(left - 1) / 5})`; });
nyTimer = setInterval(() => {
left -= 1;
if (left <= 0) { closeNyOverlay(); return; }
if (lbl) lbl.textContent = `Entering site in ${left}s…`;
if (fill) fill.style.transform = `scaleX(${Math.max(0, (left - 1) / 5)})`;
}, 1000);
const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cvs = document.getElementById("nyCanvas");
if (!cvs || reduce) return;
const ctx = cvs.getContext("2d");
if (!ctx) return;
const resize = () => { cvs.width = window.innerWidth; cvs.height = window.innerHeight; };
resize();
window.addEventListener("resize", resize);
const palette = ["#FFF3C4", "#ECCB92", "#F59E0B", "#34D399", "#FB7185", "#7DD3FC", "#FDE68A"];
const parts = [];
const spawnBurst = (cx, cy, count, scale = 1) => {
const clr = palette[Math.floor(Math.random() * palette.length)];
for (let i = 0; i < count; i++) {
const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
const spd = (2.6 + Math.random() * 6.8) * scale;
parts.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, decay: 0.008 + Math.random() * 0.011, r: 1.6 + Math.random() * 2.5, clr, ring: true });
}
};
const w = () => cvs.width, h = () => cvs.height;
spawnBurst(w() * 0.16, h() * 0.24, 46, 1.15);
spawnBurst(w() * 0.84, h() * 0.22, 46, 1.15);
spawnBurst(w() * 0.50, h() * 0.13, 38, 0.95);
spawnBurst(w() * 0.12, h() * 0.68, 36, 0.95);
spawnBurst(w() * 0.88, h() * 0.66, 36, 0.95);
spawnBurst(w() * 0.30, h() * 0.84, 28, 0.8);
let tick = 0;
const loop = () => {
if (nyClosed) return;
tick++;
ctx.fillStyle = "rgba(7, 6, 13, 0.18)";
ctx.fillRect(0, 0, w(), h());
if (tick % 20 === 0) {
spawnBurst(w() * (0.08 + Math.random() * 0.84), h() * (0.10 + Math.random() * 0.68), 32 + Math.floor(Math.random() * 22), 0.85 + Math.random() * 0.45);
}
for (let i = parts.length - 1; i >= 0; i--) {
const p = parts[i];
p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.986; p.life -= p.decay;
if (p.life <= 0) { parts.splice(i, 1); continue; }
ctx.globalAlpha = p.life;
ctx.fillStyle = p.clr;
ctx.beginPath();
ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
ctx.fill();
if (p.life > 0.25) {
ctx.strokeStyle = p.clr;
ctx.lineWidth = 1.1;
ctx.beginPath();
ctx.moveTo(p.x, p.y);
ctx.lineTo(p.x - p.vx * 4.5, p.y - p.vy * 4.5);
ctx.stroke();
}
}
ctx.globalAlpha = 1;
nyRaf = requestAnimationFrame(loop);
};
loop();
}
initNewYearBanner();
function solveCapitalOptimizer(rows, totalBudget, posOnly, minOdds, incSpecial, panCount = 1) {
const pans = Math.max(1, Math.min(10, Math.round(Number(panCount || 1))));
const minP = Number(minOdds || 0);
const perPanBudget = totalBudget / pans;
const ipoOptions = [];
rows.forEach(r => {
if (posOnly && String(r.signal) === "AVOID") return;
const opts = [];
(r.allotment_odds || []).forEach(o => {
const cat = String(o.category || "");
if (!incSpecial && (cat === "Employee" || cat === "Shareholder")) return;
const cost = Number(o.min_capital_inr || 0);
const prob = Number(o.prob_pct || 0);
const ev = Number(o.ev_inr || 0);
const profit = Number(o.profit_if_allotted_inr || 0);
if (cost <= 0 || cost > perPanBudget) return;
if (posOnly && ev <= 0) return;
if (prob < minP) return;
opts.push({ r, o, cat, cost, prob, ev, profit, score: ev, pansUsed: 1 });
});
if (opts.length) ipoOptions.push(opts);
});
if (!ipoOptions.length) return [];
let bestScore = -1e18, bestPick = [];
if (ipoOptions.length <= 12) {
const suffixMax = new Array(ipoOptions.length + 1).fill(0);
for (let i = ipoOptions.length - 1; i >= 0; i--) {
suffixMax[i] = suffixMax[i + 1] + Math.max(0, ...ipoOptions[i].map(x => x.score));
}
const cur = [];
const dfs = (idx, rem, sc) => {
if (sc + suffixMax[idx] <= bestScore) return;
if (idx === ipoOptions.length) {
if (sc > bestScore || (sc === bestScore && cur.reduce((a, b) => a + b.prob, 0) > bestPick.reduce((a, b) => a + b.prob, 0))) {
bestScore = sc;
bestPick = [...cur];
}
return;
}
for (const opt of ipoOptions[idx]) {
if (opt.cost <= rem) {
cur.push(opt);
dfs(idx + 1, rem - opt.cost, sc + opt.score);
cur.pop();
}
}
dfs(idx + 1, rem, sc);
};
dfs(0, perPanBudget, 0);
} else {
let rem = perPanBudget;
const ranked = ipoOptions.map(opts => opts.reduce((a, b) => (b.score / b.cost) > (a.score / a.cost) ? b : a))
.sort((a, b) => (b.score / b.cost) - (a.score / a.cost));
for (const opt of ranked) {
if (opt.cost <= rem) { bestPick.push(opt); rem -= opt.cost; }
}
}
return bestPick
.map(p => ({ ...p, pansUsed: pans, totalCost: p.cost * pans, totalEv: p.ev * pans, totalProfit: p.profit * pans }))
.sort((a, b) => (b.totalEv - a.totalEv) || String(a.r.close_date || "9999-12-31").localeCompare(String(b.r.close_date || "9999-12-31")));
}
function renderCapitalOptimizer() {
const sumEl = document.getElementById("optSummary");
const basketEl = document.getElementById("optBasketCards");
const resEl = document.getElementById("optResults");
const sbBtn = document.getElementById("optSandboxToggle");
if (!sumEl || !resEl) return;
const liveRows = getFilteredLive();
const useSandbox = !liveRows.length && optSandboxOn;
if (sbBtn) {
sbBtn.classList.toggle("hidden", liveRows.length > 0);
sbBtn.textContent = useSandbox ? "Exit Sandbox (0 Live)" : "Try Sandbox: Recent Batch";
}
const rows = liveRows.length ? liveRows : (useSandbox ? getSandboxBatch() : []);
const budget = Math.max(0, Number(document.getElementById("optBudgetInput")?.value || 200000));
const posOnly = Boolean(document.getElementById("optPosOnly")?.checked);
const minOdds = Number(document.getElementById("optMinOdds")?.value || 0);
const incSpecial = Boolean(document.getElementById("optIncludeSpecial")?.checked);
const picks = solveCapitalOptimizer(rows, budget, posOnly, minOdds, incSpecial, optPanCount);
const deployed = picks.reduce((a, p) => a + p.totalCost, 0);
const idle = Math.max(0, budget - deployed);
const totalEv = picks.reduce((a, p) => a + p.totalEv, 0);
const avgProb = picks.length ? picks.reduce((a, p) => a + p.prob, 0) / picks.length : 0;
sumEl.innerHTML = [
["Deployed ₹", fmtINR(deployed), `${picks.length} IPO${picks.length === 1 ? "" : "s"} × ${optPanCount} PAN${optPanCount > 1 ? "s" : ""}`, "var(--primary)"],
["Idle Cash ₹", fmtINR(idle), `${budget > 0 ? Math.round(idle / budget * 100) : 0}% · ${fmtINR(Math.floor(budget / optPanCount))}/PAN`, "var(--muted-foreground)"],
["Avg. Expected Profit", fmtINR(totalEv, true), useSandbox ? "Sandbox estimate" : "Sum of prob × profit", totalEv >= 0 ? "var(--success)" : "var(--error)"],
["Avg Allot Odds", picks.length ? `${avgProb.toFixed(1)}%` : "—", minOdds > 0 ? `Min odds ≥${minOdds >= 99 ? 100 : minOdds}%` : "SEBI 1 app / PAN / IPO", "var(--link)"],
].map(([k, v, sub, clr]) => `
<div class="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[11px] text-[var(--muted-foreground)]">${k}</div>
<div class="text-base sm:text-lg font-bold tabular mt-0.5" style="color:${clr}">${v}</div>
<div class="text-[10px] text-[var(--muted-foreground)]">${sub}</div>
</div>
`).join("");
if (!picks.length) {
if (basketEl) basketEl.innerHTML = "";
const asbaEl = document.getElementById("optAsbaTimeline");
if (asbaEl) { asbaEl.classList.add("hidden"); asbaEl.innerHTML = ""; }
const msg = !liveRows.length && !useSandbox
? `No live IPOs open right now. Click <strong>"Try Sandbox: Recent Batch"</strong> above to test Multi-PAN EV math on the latest closed IPOs.`
: (posOnly ? "No positive-EV IPOs fit this per-PAN budget. Try lowering PAN count, increasing budget, or unchecking 'Only positive-EV plays'." : "No IPO categories fit inside this per-PAN budget (min ~₹15,000 for Mainboard Retail).");
resEl.innerHTML = `<div class="p-5 text-center text-xs text-[var(--muted-foreground)]">${msg}</div>`;
return;
}
if (basketEl) {
basketEl.innerHTML = picks.map((p, idx) => `
<div class="rounded-xl p-3.5 bg-[var(--background)] border border-[var(--border)] ${p.r.signal === "APPLY" ? "apply-glow" : ""} space-y-2">
<div class="flex items-start justify-between gap-2">
<div class="min-w-0">
<div class="flex flex-wrap items-center gap-1.5">
<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${sigClass(p.r.signal)}">${esc(p.r.signal)}</span>
${useSandbox ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold nogmp-pill">SANDBOX</span>` : ""}
</div>
<div class="font-bold text-sm leading-snug mt-1">${esc(p.r.company_name)}</div>
<div class="text-[11px] text-[var(--muted-foreground)]">${esc(p.cat)} · ${p.pansUsed} PAN${p.pansUsed > 1 ? "s" : ""}</div>
</div>
<div class="text-right tabular shrink-0">
<div class="text-[10px] text-[var(--muted-foreground)]">Avg. EV</div>
<div class="text-sm font-extrabold" style="color:${p.totalEv >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(p.totalEv, true)}</div>
</div>
</div>
<div class="grid grid-cols-2 gap-2 text-[11px] tabular bg-[var(--content)] rounded-lg px-2.5 py-1.5">
<div><span class="text-[var(--muted-foreground)]">ASBA / PAN</span><div class="font-bold">${fmtINR(p.cost)}</div></div>
<div class="text-right"><span class="text-[var(--muted-foreground)]">Allot Odds</span><div class="font-bold">${fmtNum(p.prob, 1)}%</div></div>
</div>
<div class="flex items-center justify-between gap-2 pt-0.5">
${closingBadgeHtml(p.r)}
${(!useSandbox && p.r.signal === "APPLY") ? `<button type="button" data-remind="${idx}" class="px-2 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-[10px] font-semibold cursor-pointer whitespace-nowrap">Remind 4:30 PM</button>` : `<span class="text-[10px] text-[var(--muted-foreground)]">Total: ${fmtINR(p.totalCost)}</span>`}
</div>
</div>
`).join("");
basketEl.querySelectorAll("[data-remind]").forEach(btn => btn.addEventListener("click", e => {
e.stopPropagation();
downloadMandateIcs(picks[Number(btn.dataset.remind)].r);
}));
}
renderAsbaTimeline(picks, useSandbox);
const riskBadge = p => p >= 80 ? ["Safe", "sig-apply"] : (p >= 30 ? ["Balanced", "sig-selective"] : ["Lottery", "sig-avoid"]);
resEl.innerHTML = `
<table class="w-full text-xs text-left">
<thead class="border-b border-[var(--border)] text-[var(--muted-foreground)] bg-[var(--content)]">
<tr>
<th class="py-2.5 px-3.5 font-semibold">IPO</th>
<th class="py-2.5 px-3 font-semibold">Category</th>
<th class="py-2.5 px-3 font-semibold text-right">ASBA / PAN</th>
<th class="py-2.5 px-3 font-semibold text-right">PANs</th>
<th class="py-2.5 px-3 font-semibold text-right">Allot %</th>
<th class="py-2.5 px-3 font-semibold text-right">If Allotted</th>
<th class="py-2.5 px-3 font-semibold text-right" title="Avg. Expected Profit = Allotment Odds × Profit if Allotted × PANs">Avg. EV ₹</th>
<th class="py-2.5 px-3.5 font-semibold text-center">Risk</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">
${picks.map((p, idx) => {
const [rl, rc] = riskBadge(p.prob);
return `
<tr data-optidx="${idx}" class="row-clickable">
<td class="py-2.5 px-3.5 font-semibold">
<div>${esc(p.r.company_name)} <span class="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${sigClass(p.r.signal)}">${esc(p.r.signal)}</span></div>
<div class="mt-0.5">${closingBadgeHtml(p.r)}</div>
</td>
<td class="py-2.5 px-3">${esc(p.cat)}</td>
<td class="py-2.5 px-3 text-right tabular font-semibold">${fmtINR(p.cost)}</td>
<td class="py-2.5 px-3 text-right tabular">${p.pansUsed}</td>
<td class="py-2.5 px-3 text-right tabular font-semibold">${fmtNum(p.prob, 1)}%</td>
<td class="py-2.5 px-3 text-right tabular" style="color:${p.totalProfit >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(p.totalProfit, true)}</td>
<td class="py-2.5 px-3 text-right tabular font-bold" style="color:${p.totalEv >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(p.totalEv, true)}</td>
<td class="py-2.5 px-3.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${rc}">${rl}</span></td>
</tr>
`;
}).join("")}
</tbody>
</table>
<div class="double-rule-total px-4 py-3 flex flex-wrap items-baseline justify-between gap-3 text-xs tabular bg-[var(--content)]">
<span class="text-[var(--muted-foreground)]">Total deployed · <strong class="text-[var(--foreground)]">${fmtINR(deployed)}</strong> (${optPanCount} PAN${optPanCount > 1 ? "s" : ""})</span>
<span class="text-sm font-extrabold" style="color:${totalEv >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(totalEv, true)} EV</span>
</div>
`;
if (!useSandbox) {
resEl.querySelectorAll("[data-optidx]").forEach(tr => tr.addEventListener("click", () => openDrawer(picks[Number(tr.dataset.optidx)].r)));
}
}
function fmtINRShort(v) {
const n = Math.abs(Number(v || 0));
if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")}L`;
if (n >= 1000) return `₹${Math.round(n / 1000)}K`;
return `₹${Math.round(n)}`;
}
function shortCatName(cat) {
const s = String(cat || "");
if (/^retail/i.test(s)) return s.includes("2 lots") ? "Retail (2 lots)" : "Retail";
if (/^shni/i.test(s)) return "sHNI";
if (/^bhni/i.test(s)) return "bHNI";
if (/employee/i.test(s)) return "Employee";
if (/shareholder/i.test(s)) return "Shareholder";
return s;
}
function renderAllotment() {
renderCapitalOptimizer();
const rows = getFilteredLive();
const wrap = document.getElementById("allotmentCards");
if (!wrap) return;
if (!rows.length) {
const msg = currentFilter === "watchlist"
? "No starred IPOs yet — star IPOs on the Live IPOs tab to compare odds here."
: "No running IPOs match this filter.";
wrap.innerHTML = `<div class="col-span-full card-surface rounded-2xl py-10 px-4 text-center text-sm text-[var(--muted-foreground)]">${msg}</div>`;
return;
}
const oddsTier = p => p >= 90 ? ["Sure-Shot", "sig-apply", "var(--success)"]
: (p >= 40 ? ["Good", "sig-selective", "var(--warning)"] : ["Lottery", "sig-avoid", "var(--error)"]);
wrap.innerHTML = rows.map((r, ridx) => {
const sortedOdds = [...(r.allotment_odds || [])].sort((a, b) => Number(b.prob_pct || 0) - Number(a.prob_pct || 0));
const best = sortedOdds[0];
const bestLabel = best ? `${shortCatName(best.category)} · ${fmtNum(best.prob_pct, 0)}%` : (r.best_allot_cat || "—");
const isAvoid = String(r.signal) === "AVOID";
return `
<div class="card-surface rounded-2xl p-3.5 sm:p-4 space-y-2.5">
<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
<div class="min-w-0">
<div class="flex flex-wrap items-center gap-1.5">
<button type="button" data-allot-idx="${ridx}" class="font-bold text-sm hover:text-[var(--link)] hover:underline text-left cursor-pointer leading-tight">${esc(r.company_name)}</button>
<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${sigClass(r.signal)}">${esc(r.signal)}</span>
</div>
<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5 text-[11px] text-[var(--muted-foreground)] tabular">
<span>${esc(r.category)}</span>·${closingBadgeHtml(r)}·<span>Pred <strong style="color:${Number(r.pred_listing_gain_pct) >= 0 ? "var(--success)" : "var(--error)"}">${fmtSigned(r.pred_listing_gain_pct, 1)}</strong></span>
</div>
</div>
<div class="text-right shrink-0">
<span class="px-2 py-0.5 rounded-lg ${isAvoid ? "bg-[var(--content)] border border-[var(--border)] text-[var(--foreground)]" : "sig-apply"} text-[11px] font-bold tabular">Best: ${esc(bestLabel)}</span>
${r.best_allot_note ? `<div class="text-[10px] text-[var(--muted-foreground)] mt-0.5">${esc(r.best_allot_note)}</div>` : ""}
</div>
</div>
${isAvoid ? `<div class="rounded-lg px-2.5 py-1 text-[10px] sig-avoid"><strong>Caution:</strong> Negative listing predicted (${fmtSigned(r.pred_listing_gain_pct, 1)}) — high odds ≠ profit.</div>` : ""}
<div class="overflow-x-auto">
<table class="w-full text-[11px] sm:text-xs text-left">
<thead class="text-[10px] uppercase tracking-wider text-[var(--muted-foreground)] border-b border-[var(--border)]">
<tr>
<th class="py-1 pr-2 font-semibold">Category</th>
<th class="py-1 px-1.5 font-semibold text-right whitespace-nowrap">Min Invest</th>
<th class="py-1 px-2 font-semibold text-right">Odds</th>
<th class="py-1 pl-1.5 font-semibold text-right whitespace-nowrap" title="Expected Value = Allotment Odds × Profit if Allotted">EV ₹</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">
${sortedOdds.map((o, oi) => {
const prob = Number(o.prob_pct || 0);
const [lbl, cls, clr] = oddsTier(prob);
const ev = Number(o.ev_inr ?? 0);
return `
<tr class="${oi === 0 ? "bg-[var(--content)]" : ""}">
<td class="py-1.5 pr-2 whitespace-nowrap">
<span class="inline-flex items-center gap-1.5">
<span class="w-2 h-2 rounded-full shrink-0" style="background:${clr}" title="${lbl}"></span>
<strong class="font-semibold text-[var(--foreground)]">${esc(shortCatName(o.category))}</strong>
</span>
</td>
<td class="py-1.5 px-1.5 text-right tabular whitespace-nowrap font-medium text-[var(--foreground)]">${fmtINR(o.min_capital_inr)}</td>
<td class="py-1.5 px-2 text-right tabular whitespace-nowrap">
<span class="inline-flex items-center justify-end gap-1.5">
<span class="hidden sm:inline-block w-12 h-1.5 rounded-full bg-[var(--content)] overflow-hidden border border-[var(--border)]">
<span class="block h-full rounded-full" style="width:${Math.min(Math.max(prob, 3), 100)}%; background:${clr}"></span>
</span>
<strong style="color:${clr}">${fmtNum(prob, prob >= 10 ? 0 : 1)}%</strong>
</span>
</td>
<td class="py-1.5 pl-1.5 text-right tabular whitespace-nowrap font-bold" style="color:${ev >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(ev, true)}</td>
</tr>
`;
}).join("")}
</tbody>
</table>
</div>
<details class="text-[10px] sm:text-[11px] text-[var(--muted-foreground)] pt-0.5">
<summary class="cursor-pointer select-none font-semibold text-[var(--link)] hover:underline">Rules &amp; details ▾</summary>
<ul class="mt-1.5 space-y-1 pl-3 list-disc">
${sortedOdds.map(o => `<li><strong class="text-[var(--foreground)]">${esc(o.category)}</strong> · Sub ${fmtX(o.share_sub_x, 2)}${o.profit_if_allotted_inr !== undefined ? ` · If allotted: <strong style="color:${Number(o.profit_if_allotted_inr) >= 0 ? "var(--success)" : "var(--error)"}">${fmtINR(o.profit_if_allotted_inr, true)}</strong>` : ""} — ${esc(o.rule_note || "Standard SEBI rule.")}</li>`).join("")}
</ul>
</details>
</div>
`;
}).join("");
wrap.querySelectorAll("[data-allot-idx]").forEach(btn => btn.addEventListener("click", () => openDrawer(rows[Number(btn.dataset.allotIdx)])));
}
function errorBarHtml(signedErrPct) {
const se = Number(signedErrPct || 0); // (Pred ₹ - Actual ₹) / Actual ₹ * 100
const ape = Math.abs(se);
const mag = Math.min(ape / 20 * 50, 50);
const clr = ape <= 5 ? "var(--success)" : (ape <= 10 ? "var(--warning)" : "var(--error)");
const left = se >= 0 ? 50 : 50 - mag;
return `
<div class="flex items-center gap-2">
<div class="relative w-24 h-2 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden shrink-0" title="Pred − Actual: ${se >= 0 ? "+" : ""}${se.toFixed(2)}%">
<div class="absolute top-0 bottom-0 left-1/2 w-px bg-[var(--muted-foreground)] opacity-60"></div>
<div class="absolute top-0 bottom-0 rounded-full" style="left:${left.toFixed(1)}%; width:${mag.toFixed(1)}%; background:${clr}"></div>
</div>
<span class="tabular text-xs font-medium whitespace-nowrap" style="color:${clr}">${se >= 0 ? "+" : ""}${se.toFixed(1)}%</span>
</div>
`;
}
function renderConvergence() {
const el = document.getElementById("convergenceBody");
if (!el) return;
const st = DATA.convergence || {};
const allTrajs = Object.values(DATA.trajectories || {}).filter(t => {
if (currentFilter === "Mainboard" || currentFilter === "SME") return t.category === currentFilter;
return true;
});
const multi = allTrajs.filter(t => (t.daily_points || []).length >= 2);
const listedMulti = multi.filter(t => t.actual_gain_pct !== null && t.actual_gain_pct !== undefined);
const pendingMulti = multi.filter(t => t.status !== "open" && (t.actual_gain_pct === null || t.actual_gain_pct === undefined));
const openMulti = multi.filter(t => t.status === "open");
const pillEl = document.getElementById("convSummaryPill");
const detEl = document.getElementById("convergenceDetails");
if (pillEl) {
pillEl.textContent = listedMulti.length
? `${listedMulti.length} listed multi-day IPO${listedMulti.length === 1 ? "" : "s"} tracked`
: `Awaiting first listings (${pendingMulti.length} closed)`;
}
if (detEl && listedMulti.length > 0 && !detEl.dataset.autoOpened) {
detEl.open = true;
detEl.dataset.autoOpened = "1";
}
const closer = listedMulti.filter(t => t.converged === "Closer").length;
const avgE1 = listedMulti.length ? listedMulti.reduce((a, t) => a + t.err_first, 0) / listedMulti.length : null;
const avgE2 = listedMulti.length ? listedMulti.reduce((a, t) => a + t.err_last, 0) / listedMulti.length : null;
const headHtml = listedMulti.length
? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3"><div class="text-[10px] text-[var(--muted-foreground)]">Moved Closer to Actual</div><div class="text-base font-bold tabular mt-0.5" style="color:var(--success)">${closer} / ${listedMulti.length} IPOs</div></div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3"><div class="text-[10px] text-[var(--muted-foreground)]">Avg |Error| First Day → Final</div><div class="text-base font-bold tabular mt-0.5">${avgE1.toFixed(1)}% → <span style="color:${avgE2 <= avgE1 ? "var(--success)" : "var(--error)"}">${avgE2.toFixed(1)}%</span></div></div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3"><div class="text-[10px] text-[var(--muted-foreground)]">Tracking Started</div><div class="text-base font-bold tabular mt-0.5">${esc(st.tracking_start_date || "—")}</div></div>
</div>`
: `<div class="rounded-xl bg-[var(--content)] border border-[var(--border)] px-3.5 py-2.5 text-[var(--muted-foreground)]">
<strong class="text-[var(--foreground)]">Tracking started on ${esc(st.tracking_start_date || "2026-12-23")}</strong> — convergence stats unlock automatically as tracked multi-day IPOs list (${pendingMulti.length} closed IPO${pendingMulti.length === 1 ? "" : "s"} awaiting listing below).
</div>`;
const displayRows = [...listedMulti, ...pendingMulti, ...openMulti].sort((a, b) => String(b.close_date || "").localeCompare(String(a.close_date || "")));
const convBadge = t => {
if (t.actual_gain_pct === null || t.actual_gain_pct === undefined) return `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]">${t.status === "open" ? "Open" : "Awaiting listing"}</span>`;
if (t.converged === "Closer") return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold sig-apply">Moved Closer</span>`;
if (t.converged === "Away") return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold sig-avoid">Moved Away</span>`;
return `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold sig-selective">Flat</span>`;
};
const tableHtml = displayRows.length ? `
<div class="overflow-x-auto rounded-xl border border-[var(--border)]">
<table class="w-full text-xs text-left">
<thead class="border-b border-[var(--border)] bg-[var(--content)] text-[var(--muted-foreground)]">
<tr>
<th class="py-2.5 px-3 font-semibold">IPO</th>
<th class="py-2.5 px-2.5 font-semibold text-right">First Day</th>
<th class="py-2.5 px-2.5 font-semibold text-right">Final (D3)</th>
<th class="py-2.5 px-2.5 font-semibold text-right">Shift (pp)</th>
<th class="py-2.5 px-2.5 font-semibold text-right">Actual %</th>
<th class="py-2.5 px-3 font-semibold text-center">Status</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">
${displayRows.map(t => `
<tr data-traj-name="${esc(t.company_name)}" class="row-clickable">
<td class="py-2.5 px-3 font-semibold">${esc(t.company_name)} <span class="text-[var(--muted-foreground)] font-normal">· ${esc(t.category)}</span><div class="text-[10px] font-normal text-[var(--muted-foreground)] mt-0.5">Closes <strong class="text-[var(--foreground)]">${esc(t.close_date)}</strong></div></td>
<td class="py-2.5 px-2.5 text-right tabular">${fmtSigned(t.first_gain, 1)} <div class="text-[10px] text-[var(--muted-foreground)]">${esc(t.first_day)}</div></td>
<td class="py-2.5 px-2.5 text-right tabular font-semibold">${fmtSigned(t.last_gain, 1)} <div class="text-[10px] text-[var(--muted-foreground)]">${esc(t.last_day)}</div></td>
<td class="py-2.5 px-2.5 text-right tabular font-semibold" style="color:${(t.shift_pp ?? 0) >= 0 ? "var(--success)" : "var(--error)"}">${t.shift_pp !== null ? `${t.shift_pp >= 0 ? "+" : ""}${t.shift_pp.toFixed(1)} pp` : "—"}</td>
<td class="py-2.5 px-2.5 text-right tabular font-bold" style="color:var(--link)">${t.actual_gain_pct !== null ? fmtSigned(t.actual_gain_pct, 1) : "—"}</td>
<td class="py-2.5 px-3 text-center whitespace-nowrap">${convBadge(t)}</td>
</tr>
`).join("")}
</tbody>
</table>
</div>
<div class="text-[11px] text-[var(--muted-foreground)]">Older historical IPOs before ${esc(st.tracking_start_date || "2026-12-23")} lack logged D1 snapshots (never backfilled).</div>
` : `<div class="text-[var(--muted-foreground)]">No IPOs with 2+ logged subscription days in this filter yet.</div>`;
el.innerHTML = headHtml + tableHtml;
el.querySelectorAll("[data-traj-name]").forEach(tr => tr.addEventListener("click", () => openTrajectoryDrawer(tr.dataset.trajName)));
}
function renderTrackCatStrip() {
const el = document.getElementById("trackCatStrip");
if (!el) return;
const m = DATA.model || {};
const span = m.dataset_span || {};
const mb = m.by_cat?.Mainboard || {};
const sm = m.by_cat?.SME || {};
const pts = getFilteredHoldout();
const applyPts = pts.filter(p => p[2] === "APPLY").map(p => Number(p[1])).sort((a, b) => a - b);
const medApp = applyPts.length ? (applyPts.length % 2 ? applyPts[Math.floor(applyPts.length / 2)] : (applyPts[applyPts.length / 2 - 1] + applyPts[applyPts.length / 2]) / 2) : null;
const worstApp = applyPts.length ? applyPts[0] : null;
const smeCapHits = pts.filter(p => p[3] === "SME" && Number(p[1]) >= 89.5).length;
el.innerHTML = `
<div class="flex flex-wrap items-center justify-between gap-2">
<h3 class="text-sm font-bold">Mainboard vs. SME Walk-Forward Accuracy</h3>
<span class="text-[11px] text-[var(--muted-foreground)] tabular">Dataset: ${span.total || m.trained_rows} IPOs (${span.max_date || m.trained_through_date}) · Trained: ${m.trained_rows} (${m.trained_through_date})</span>
</div>
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">Mainboard</div>
<div class="font-bold text-sm tabular mt-0.5">R² ${Number(mb.r2 ?? 0) >= 0 ? "+" : ""}${Number(mb.r2 ?? 0).toFixed(3)} · MAPE ${mb.lp_mape_pct ?? "—"}%</div>
<div class="text-[10px] text-[var(--muted-foreground)]">Dir ${mb.dir_acc_pct ?? "—"}% · ±10%: ${mb.within_10pct_lp ?? "—"}%</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">SME</div>
<div class="font-bold text-sm tabular mt-0.5">R² ${Number(sm.r2 ?? 0) >= 0 ? "+" : ""}${Number(sm.r2 ?? 0).toFixed(3)} · MAPE ${sm.lp_mape_pct ?? "—"}%</div>
<div class="text-[10px] text-[var(--muted-foreground)]">Dir ${sm.dir_acc_pct ?? "—"}% · ±10%: ${sm.within_10pct_lp ?? "—"}%</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">APPLY Median / Worst</div>
<div class="font-bold text-sm tabular mt-0.5">${medApp !== null ? fmtSigned(medApp, 1) : "—"} <span class="font-normal text-[var(--muted-foreground)]">/</span> <span style="color:${worstApp !== null && worstApp < 0 ? "var(--error)" : "var(--foreground)"}">${worstApp !== null ? fmtSigned(worstApp, 1) : "—"}</span></div>
<div class="text-[10px] text-[var(--muted-foreground)]">n=${applyPts.length} allotted APPLY calls</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3">
<div class="text-[10px] text-[var(--muted-foreground)]">SME +90% Cap Hits</div>
<div class="font-bold text-sm tabular mt-0.5">${smeCapHits} IPO${smeCapHits === 1 ? "" : "s"}</div>
<div class="text-[10px] text-[var(--muted-foreground)]">Exchange listing-day ceiling</div>
</div>
</div>
<div class="text-[11px] text-[var(--muted-foreground)]">Note: <code>APPLY</code> avg gain is <strong>per allotted IPO</strong> (does not adjust for allotment odds, ASBA cash lockup, or SME post-listing liquidity/circuit risk).</div>
`;
}
function renderLast15() {
let rows = [...(DATA.last_15 || [])];
if (currentFilter === "Mainboard" || currentFilter === "SME") rows = rows.filter(r => r.category === currentFilter);
const checkCls = c => c === "HIT" ? "sig-apply" : (c === "CLOSE" ? "sig-selective" : "sig-avoid");
const checkLbl = c => c === "HIT" ? "HIT" : (c === "CLOSE" ? "CLOSE" : "MISS");
if (!rows.length) {
document.getElementById("last15Summary").innerHTML = "";
document.getElementById("last15FullBody").innerHTML = `<tr><td colspan="11" class="py-6 text-center text-[var(--muted-foreground)]">No listings match this filter.</td></tr>`;
renderConvergence();
renderTrackCatStrip();
return;
}
const avgApe = rows.reduce((a, r) => a + r.price_ape_pct, 0) / rows.length;
const w5 = rows.filter(r => r.price_ape_pct <= 5).length;
const w10 = rows.filter(r => r.price_ape_pct <= 10).length;
const hits = rows.filter(r => r.check === "HIT" || r.check === "CLOSE").length;
const applyRows = rows.filter(r => r.signal === "APPLY");
const applyAvg = applyRows.length ? applyRows.reduce((a, r) => a + r.actual_gain_pct, 0) / applyRows.length : null;
document.getElementById("last15Summary").innerHTML = [
["Listing Price Error %", `${avgApe.toFixed(2)}%`, "Mean |(Pred−Act)/Act|", "var(--link)"],
["Within ±5% / ±10%", `${w5} / ${w10}`, `Out of ${rows.length} recent`, "var(--primary)"],
["Hit or Close", `${hits} / ${rows.length}`, `${(hits/rows.length*100).toFixed(0)}% accuracy`, "var(--success)"],
["APPLY Avg Actual", applyAvg !== null ? fmtSigned(applyAvg, 1) : "—", `${applyRows.length} allotted IPOs (not allot-adj.)`, "var(--success)"],
].map(([k, v, sub, clr]) => `
<div class="card-surface rounded-2xl p-4 relative overflow-hidden">
<div class="absolute top-0 left-0 right-0 h-0.5" style="background:${clr}; opacity:0.7"></div>
<div class="text-xs text-[var(--muted-foreground)]">${k}</div>
<div class="text-2xl font-bold tabular mt-1">${v}</div>
<div class="text-xs text-[var(--muted-foreground)] mt-0.5">${sub}</div>
</div>
`).join("");
const srcTag = s => s === "LIVE" ? `<span class="ml-1 px-1 py-0.5 rounded text-[9px] font-bold sig-apply">LIVE</span>` : (s === "OOS" ? `<span class="ml-1 px-1 py-0.5 rounded text-[9px] font-bold ai-pill">NEW</span>` : "");
const savesStrip = document.getElementById("noGmpSavesStrip");
const saveSet = new Set();
const saves = rows.filter(r => r.signal === "AVOID" && Number(r.final_sub_total_x || 0) >= 2.0 && Number(r.actual_gain_pct) <= 0.0)
.sort((a, b) => Number(a.actual_gain_pct) - Number(b.actual_gain_pct))
.slice(0, 3);
saves.forEach(s => saveSet.add(s.company_name));
if (savesStrip) {
if (saves.length) {
savesStrip.classList.remove("hidden");
savesStrip.innerHTML = `
<div class="flex flex-wrap items-center gap-2 text-xs">
<span class="font-bold">Accurate Predictions · Good Skips</span>
${aiInsightBadge(true)}
<span class="text-[var(--muted-foreground)]">High subscription ≠ guaranteed profit — flagged AVOID and listed flat/down (≤0%)</span>
</div>
<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
${saves.map(s => `
<div class="rounded-xl p-3 bg-[var(--card)] border border-[var(--border)] space-y-1">
<div class="flex items-center justify-between gap-1.5">
<span class="seal-flat sig-avoid">GOOD SKIP</span>
<span class="text-[10px] tabular text-[var(--muted-foreground)]">${esc(s.listing_date)}</span>
</div>
<div class="font-bold text-xs leading-snug">${esc(s.company_name)}</div>
<div class="text-[11px] tabular text-[var(--muted-foreground)]">Sub <strong>${fmtX(s.final_sub_total_x, 1)}</strong> · Called AVOID · Listed <strong style="color:${Number(s.actual_gain_pct) < 0 ? "var(--error)" : "var(--foreground)"}">${fmtSigned(s.actual_gain_pct, 1)}</strong></div>
</div>`).join("")}
</div>`;
} else {
savesStrip.classList.add("hidden");
}
}
const sigCallCls = sc => (sc === "SAVED" || sc === "GOOD SKIP" || sc === "RIGHT CALL" || sc === "GOOD PICK") ? "sig-apply" : ((sc === "MISSED GAIN" || sc === "SMALL MISS" || sc === "FLAT / OK") ? "sig-selective" : "sig-avoid");
const sigCallTag = r => {
const sc = String(r.signal_call || "");
if (!sc) return "";
return `<div class="mt-0.5"><span class="px-1.5 py-0.5 rounded text-[8.5px] font-bold whitespace-nowrap ${sigCallCls(sc)}">${esc(sc)}</span></div>`;
};
document.getElementById("last15FullBody").innerHTML = rows.map(r => `
<tr class="hover:bg-[var(--content)] transition">
<td class="py-2.5 px-3.5 whitespace-nowrap tabular text-[var(--muted-foreground)]">${esc(r.listing_date)}</td>
<td class="py-2.5 px-3 font-medium">${esc(r.company_name)} <span class="text-[var(--muted-foreground)] font-normal">· ${esc(r.category)}</span>${srcTag(r.source)}</td>
<td class="py-2.5 px-3"><span class="seal-flat ${sigClass(r.signal)}">${esc(r.signal)}</span>${sigCallTag(r)}</td>
<td class="py-2.5 px-3 text-right tabular">${r.final_sub_total_x !== null ? fmtX(r.final_sub_total_x, 1) : "—"}</td>
<td class="py-2.5 px-3 text-right tabular">₹${fmtNum(r.issue_price, 0)}</td>
<td class="py-2.5 px-3 text-right tabular">₹${fmtNum(r.pred_listing_price, 2)}</td>
<td class="py-2.5 px-3 text-right tabular font-bold">₹${fmtNum(r.actual_listing_price, 2)}</td>
<td class="py-2.5 px-3 text-right tabular whitespace-nowrap">${fmtSigned(r.pred_gain_pct, 1)} / <strong>${fmtSigned(r.actual_gain_pct, 1)}</strong></td>
<td class="py-2.5 px-3 text-right tabular whitespace-nowrap" style="color:${r.price_ape_pct <= 5 ? "var(--success)" : (r.price_ape_pct <= 12 ? "var(--warning)" : "var(--error)")}">${r.price_err_inr >= 0 ? "+" : "−"}₹${Math.abs(r.price_err_inr).toFixed(2)}</td>
<td class="py-2.5 px-3">${errorBarHtml(r.signed_price_err_pct)}</td>
<td class="py-2.5 px-3.5 text-center whitespace-nowrap" title="Strict price error: ${Number(r.price_ape_pct || 0).toFixed(1)}% (HIT ≤5%, CLOSE 5–12%, MISS >12%)"><span class="seal-flat ${checkCls(r.check)}">${checkLbl(r.check)}</span></td>
</tr>
`).join("");
renderConvergence();
renderTrackCatStrip();
}
function getFilteredHoldout() {
const pts = DATA.model.holdout_points || [];
if (currentFilter === "Mainboard" || currentFilter === "SME") return pts.filter(p => p[3] === currentFilter);
return pts;
}
function calcStatsForPts(pts) {
if (!pts.length) return { count: 0, r2: 0, spearman: 0, mae: 0, mape: 0, w5: 0, w10: 0, dir_acc: 0, by_sig: {} };
const xs = pts.map(p => Number(p[0])), ys = pts.map(p => Number(p[1]));
const ym = ys.reduce((a, b) => a + b, 0) / ys.length;
const sst = ys.reduce((a, v) => a + (v - ym) * (v - ym), 0) || 1;
const sse = ys.reduce((a, v, i) => a + (v - xs[i]) * (v - xs[i]), 0);
const r2 = 1 - sse / sst;
const mae = ys.reduce((a, v, i) => a + Math.abs(v - xs[i]), 0) / ys.length;
const apes = pts.map(p => p[8] !== undefined ? Math.abs(Number(p[8])) : Math.abs((Number(p[6]) - Number(p[7])) / Math.max(Number(p[7]), 1e-6) * 100));
const mape = apes.reduce((a, b) => a + b, 0) / apes.length;
const w5 = apes.filter(a => a <= 5).length / apes.length * 100;
const w10 = apes.filter(a => a <= 10).length / apes.length * 100;
const dir_acc = ys.filter((v, i) => (v > 0) === (xs[i] > 0)).length / ys.length * 100;
const by_sig = {};
["APPLY", "SELECTIVE", "AVOID", "ALL"].forEach(s => {
const sub = s === "ALL" ? pts : pts.filter(p => p[2] === s);
by_sig[s] = {
count: sub.length,
avg_actual_gain_pct: sub.length ? sub.reduce((a, p) => a + Number(p[1]), 0) / sub.length : 0,
win_rate_pos_pct: sub.length ? +(sub.filter(p => Number(p[1]) > 0).length / sub.length * 100).toFixed(1) : 0,
pct_ge_10_gain: sub.length ? +(sub.filter(p => Number(p[1]) >= 10).length / sub.length * 100).toFixed(1) : 0,
};
});
return { count: pts.length, r2, mae, mape, w5, w10, dir_acc, by_sig };
}
function renderResearchHeader() {
const m = DATA.model;
const span = m.dataset_span || {};
const isAll = !(currentFilter === "Mainboard" || currentFilter === "SME");
const pts = getFilteredHoldout();
const st = calcStatsForPts(pts);
const met = isAll ? m.metrics : { r2: st.r2, spearman: (m.by_cat[currentFilter]?.spearman ?? m.metrics.spearman), lp_mape_pct: st.mape, within_5pct_lp: st.w5, within_10pct_lp: st.w10 };
const btA = isAll ? (m.bt.APPLY || {}) : (st.by_sig.APPLY || {});
const lblSuffix = isAll ? "" : ` · ${currentFilter}`;
const fmtBlend = fs => {
const s = String(fs || "hurdle_only");
const cal = s.includes("drw21") ? "Daily Recency-Weighted Piecewise (drw21)" : (s.includes("pw") ? "Piecewise Calibration (pw)" : "Uncalibrated");
if (s.includes("hurdle85_mono15")) return `85% Two-Stage Hurdle + 15% Mono-L1 + ${cal}`;
if (s.includes("hurdle75_mono25")) return `75% Two-Stage Hurdle + 25% Mono-L1 + ${cal}`;
if (s.includes("hurdle65_mono35")) return `65% Two-Stage Hurdle + 35% Mono-L1 + ${cal}`;
return `100% Two-Stage Hurdle + ${cal}`;
};
const blendText = fmtBlend(m.selected_feature_set);
const shortTag = String(m.selected_feature_set || "hurdle_only").replace(/^v\d+_/i, "").toUpperCase();
const verTag = String(m.version || "").replace(/^v\d+-/i, "prod-").toUpperCase();
document.getElementById("paperVersionBadge").textContent = `${verTag ? verTag + " · " : ""}${shortTag}${lblSuffix}`;
document.getElementById("paperMetaLine").textContent =
`${span.total || m.trained_rows} Indian IPOs (${span.mainboard || "—"} Mainboard · ${span.sme || "—"} SME) · ${span.min_date || "2025-01-01"} to ${span.max_date || m.trained_through_date} · Active model: ${blendText} · Last updated ${DATA.run_timestamp_ist}`;
const fmtR = v => `${Number(v) >= 0 ? "+" : ""}${Number(v).toFixed(3)}`;
const nh = m.nested_holdout;
const nhHtml = (isAll && nh && nh.count)
? ` <span class="nh-inline text-[var(--muted-foreground)]">| Untouched nested holdout (n=${nh.count}, ${esc(nh.min_date)} → ${esc(nh.max_date)}): <strong>R² ${fmtR(nh.r2)}</strong> · <strong>MAPE ${Number(nh.lp_mape_pct).toFixed(2)}%</strong> · <strong>±5%: ${Number(nh.within_5pct_lp).toFixed(1)}%</strong>.</span>`
: "";
document.getElementById("paperAbstract").innerHTML =
`Walk-forward check across <strong>${st.count} unseen${lblSuffix} IPOs</strong> (no GMP): <strong>R² ${fmtR(met.r2)}</strong> · <strong>MAPE ${met.lp_mape_pct.toFixed(2)}%</strong> · <strong>±5%: ${met.within_5pct_lp.toFixed(1)}%</strong> · <strong>APPLY win rate ${btA.win_rate_pos_pct ?? "—"}%</strong>.${nhHtml}`;
const blendEl = document.getElementById("currentBlendNote");
if (blendEl) {
blendEl.innerHTML = `<strong>Current active model (<code>${esc(verTag.toLowerCase() || "prod")}</code>):</strong> <code>${esc(blendText)}</code> — trained on <strong>${m.trained_rows}</strong> IPOs (consistent closing-day snapshots, no GMP) and validated via nested chronological holdout.`;
}
document.getElementById("paperKpis").innerHTML = [
["Trained IPOs", isAll ? (span.total || m.trained_rows) : (currentFilter === "Mainboard" ? span.mainboard : span.sme), isAll ? `${span.mainboard} M · ${span.sme} S` : `${currentFilter} subset`],
["Walk-Forward", st.count, isAll ? "Unseen IPOs" : `${currentFilter} unseen`],
["R² / Spearman", `${Number(met.r2) >= 0 ? "+" : ""}${met.r2.toFixed(2)} / ${Number(met.spearman) >= 0 ? "+" : ""}${met.spearman.toFixed(2)}`, "Out-of-sample"],
["Price MAPE", `${met.lp_mape_pct.toFixed(2)}%`, `±5%: ${met.within_5pct_lp.toFixed(1)}% · ±10%: ${met.within_10pct_lp.toFixed(1)}%`],
["P(>0%) AUC", m.clf.auc_pos.toFixed(3), `P(≥10%): ${m.clf.auc_ge_10.toFixed(3)}`],
["APPLY Avg", btA.avg_actual_gain_pct !== undefined ? fmtSigned(btA.avg_actual_gain_pct, 1) : "—", `${btA.win_rate_pos_pct ?? "—"}% pos · allotted`],
].map(([k, v, sub]) => `<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3"><div class="text-xs text-[var(--muted-foreground)]">${k}</div><div class="text-base font-bold tabular mt-0.5">${v}</div><div class="text-xs text-[var(--muted-foreground)]">${sub}</div></div>`).join("");
const ledgerBadge = document.getElementById("ledgerSubBadge");
if (ledgerBadge) ledgerBadge.textContent = `(${st.count})`;
document.getElementById("hoTableTitle").textContent = `Full Walk-Forward Ledger (${st.count} Unseen${lblSuffix} IPOs)`;
const byM = {};
pts.forEach(p => {
const ym = String(p[5]).slice(0, 7);
(byM[ym] = byM[ym] || []).push(p);
});
const mRows = Object.keys(byM).sort().map(ym => {
const grp = byM[ym];
const avg_pred = grp.reduce((a, p) => a + Number(p[0]), 0) / grp.length;
const avg_actual = grp.reduce((a, p) => a + Number(p[1]), 0) / grp.length;
const apes = grp.map(p => p[8] !== undefined ? Math.abs(Number(p[8])) : Math.abs((Number(p[6]) - Number(p[7])) / Math.max(Number(p[7]), 1e-6) * 100));
const mape = apes.reduce((a, b) => a + b, 0) / apes.length;
const w10 = apes.filter(a => a <= 10).length / apes.length * 100;
const dir_acc = grp.filter(p => (Number(p[1]) > 0) === (Number(p[0]) > 0)).length / grp.length * 100;
return { month: ym, count: grp.length, avg_pred, avg_actual, mape, w10, dir_acc };
});
document.getElementById("monthlyBtBody").innerHTML = mRows.map(x => `
<tr class="hover:bg-[var(--content)]">
<td class="py-2.5 px-3.5 font-semibold tabular">${esc(x.month)}</td>
<td class="py-2.5 px-3 text-right tabular">${x.count}</td>
<td class="py-2.5 px-3 text-right tabular">${fmtSigned(x.avg_pred, 1)}</td>
<td class="py-2.5 px-3 text-right tabular font-semibold">${fmtSigned(x.avg_actual, 1)}</td>
<td class="py-2.5 px-3 text-right tabular">${x.mape.toFixed(2)}%</td>
<td class="py-2.5 px-3 text-right tabular">${x.w10.toFixed(1)}%</td>
<td class="py-2.5 px-3.5">
<div class="flex items-center gap-2">
<div class="w-20 h-2 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="h-full rounded-full" style="width:${Math.min(x.dir_acc, 100)}%; background:${x.dir_acc >= 70 ? "var(--success)" : (x.dir_acc >= 55 ? "var(--warning)" : "var(--error)")}"></div>
</div>
<span class="tabular font-medium">${x.dir_acc.toFixed(1)}%</span>
</div>
</td>
</tr>
`).join("");
}
function renderBacktest() {
renderResearchHeader();
const m = DATA.model;
const pts = getFilteredHoldout();
const st = calcStatsForPts(pts);
const isAll = !(currentFilter === "Mainboard" || currentFilter === "SME");
document.getElementById("holdoutCaption").textContent = `n=${pts.length}${isAll ? "" : " " + currentFilter} (${m.holdout_split.min_date} → ${m.holdout_split.max_date})`;
const W = 540, H = 312, P = 56;
const xMin = -25, xMax = 85, yMin = -35, yMax = 108;
const sx = x => P + (Math.max(xMin, Math.min(xMax, x)) - xMin) / (xMax - xMin) * (W - P - 22);
const sy = y => (H - 42) - (Math.max(yMin, Math.min(yMax, y)) - yMin) / (yMax - yMin) * (H - 64);
const ticksX = [-20, 0, 20, 40, 60, 80];
const ticksY = [-20, 0, 20, 40, 60, 80, 100];
const r2Calc = (ys, yps) => {
const ym = ys.reduce((a, b) => a + b, 0) / Math.max(ys.length, 1);
const sst = ys.reduce((a, v) => a + (v - ym) * (v - ym), 0) || 1;
const sse = ys.reduce((a, v, i) => a + (v - yps[i]) * (v - yps[i]), 0);
return 1 - sse / sst;
};
const xsAll = pts.map(p => Number(p[0]));
const ysAll = pts.map(p => Number(p[1]));
let numP = 0, denP = 0, numN = 0, denN = 0;
pts.forEach(p => {
const x = Number(p[0]), y = Number(p[1]);
if (x >= 0) { numP += x * y; denP += x * x; } else { numN += x * y; denN += x * x; }
});
const bPos = denP > 0 ? numP / denP : 1;
const bNeg = denN > 0 ? numN / denN : 1;
const pwPred = x => Math.max(-25, Math.min(95, x >= 0 ? bPos * x : bNeg * x));
const tx = xsAll.map(x => Math.asinh(x / 15));
const ty = ysAll.map(y => Math.asinh(y / 15));
const mtx = tx.reduce((a, b) => a + b, 0) / Math.max(tx.length, 1);
const mty = ty.reduce((a, b) => a + b, 0) / Math.max(ty.length, 1);
const covT = tx.reduce((a, v, i) => a + (v - mtx) * (ty[i] - mty), 0);
const varT = tx.reduce((a, v) => a + (v - mtx) * (v - mtx), 0) || 1;
const a1 = covT / varT, a0 = mty - a1 * mtx;
const asinhPred = x => Math.max(-25, Math.min(95, 15 * Math.sinh(a0 + a1 * Math.asinh(x / 15))));
const curvePts = fn => Array.from({length: 56}, (_, i) => {
const x = -22 + i * 2;
return `${sx(x).toFixed(1)},${sy(fn(x)).toFixed(1)}`;
}).join(" ");
const keepClean = pts.filter(p => !(Number(p[1]) >= 85 && Number(p[0]) < 15));
const r2Raw = r2Calc(ysAll, xsAll);
const r2Pw = r2Calc(ysAll, xsAll.map(pwPred));
const r2As = r2Calc(ysAll, xsAll.map(asinhPred));
const r2NoOut = keepClean.length ? r2Calc(keepClean.map(p => Number(p[1])), keepClean.map(p => Number(p[0]))) : r2Raw;
const outliersCnt = pts.length - keepClean.length;
document.getElementById("scatterWrap").innerHTML = `
<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto" role="img" aria-label="Predicted vs Actual Listing Gain">
${ticksY.map(t => `<line x1="${P}" y1="${sy(t)}" x2="${W-22}" y2="${sy(t)}" stroke="var(--border)" stroke-width="1" opacity="${t===0?0.9:0.45}"/><text x="${P-8}" y="${sy(t)+4}" text-anchor="end" fill="var(--muted-foreground)" font-size="11">${t}%</text>`).join("")}
${ticksX.map(t => `<line x1="${sx(t)}" y1="22" x2="${sx(t)}" y2="${H-42}" stroke="var(--border)" stroke-width="1" opacity="${t===0?0.9:0.35}"/><text x="${sx(t)}" y="${H-26}" text-anchor="middle" fill="var(--muted-foreground)" font-size="11">${t}%</text>`).join("")}
<line x1="${sx(xMin)}" y1="${sy(xMin)}" x2="${sx(xMax)}" y2="${sy(xMax)}" stroke="var(--muted-foreground)" stroke-dasharray="4,4" stroke-width="1.3" opacity="0.7"/>
<polyline points="${curvePts(pwPred)}" fill="none" stroke="#E5C287" stroke-width="2" opacity="0.9"/>
<polyline points="${curvePts(asinhPred)}" fill="none" stroke="#8EC5F0" stroke-width="1.8" stroke-dasharray="3,4" opacity="0.9"/>
${pts.map((p, i) => `<circle class="pt-dot" data-pi="${i}" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="4.3" fill="${sigColor(p[2])}" opacity="0.80" style="cursor:pointer; transition: r 120ms;"/>`).join("")}
<text x="${(P + W - 22)/2}" y="${H-5}" text-anchor="middle" fill="var(--muted-foreground)" font-size="11.5" font-weight="500">Predicted Listing Gain %</text>
<text x="14" y="${(H - 20)/2}" text-anchor="middle" fill="var(--muted-foreground)" font-size="11.5" font-weight="500" transform="rotate(-90 14 ${(H - 20)/2})">Actual %</text>
</svg>
`;
const diag = document.getElementById("fitDiagBox");
if (diag) {
const fmtR2 = v => `R² ${v >= 0 ? "+" : ""}${v.toFixed(3)}`;
diag.innerHTML = [
["Linear y = x", fmtR2(r2Raw), "Raw output"],
["Piecewise Fit", fmtR2(r2Pw), `Slope ${bPos >= 0 ? "+" : ""}${bPos.toFixed(2)}× ≥0`],
["Asinh-Log Fit", fmtR2(r2As), "Curved scale"],
[`Excl. ${outliersCnt} SME 90%`, fmtR2(r2NoOut), "Circuit outliers"],
].map(([k, v, sub]) => `<div class="bg-[var(--content)] border border-[var(--border)] rounded-lg px-2.5 py-2"><div class="text-[var(--muted-foreground)]">${k}</div><div class="font-bold tabular text-[var(--foreground)]">${v}</div><div class="text-[var(--muted-foreground)] opacity-80">${sub}</div></div>`).join("");
}
const tip = document.getElementById("scatterTip");
document.querySelectorAll(".pt-dot").forEach(dot => {
dot.addEventListener("mouseenter", e => {
const p = pts[Number(dot.dataset.pi)];
dot.setAttribute("r", "7");
tip.innerHTML = `<div class="font-bold">${esc(p[4])}</div><div class="text-[var(--muted-foreground)]">${esc(p[3])} · ${esc(p[5])}</div><div class="mt-1 tabular">Pred: <strong>${fmtSigned(p[0],1)}</strong> · Actual: <strong>${fmtSigned(p[1],1)}</strong></div>`;
tip.classList.remove("hidden");
});
dot.addEventListener("mousemove", e => {
tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 220) + "px";
tip.style.top = (e.clientY - 62) + "px";
});
dot.addEventListener("mouseleave", () => { dot.setAttribute("r", "4.5"); tip.classList.add("hidden"); });
});
const bt = isAll ? m.bt : st.by_sig;
const maxAbs = Math.max(20, ...[bt.APPLY, bt.SELECTIVE, bt.ALL, bt.AVOID].map(s => Math.abs(s?.avg_actual_gain_pct ?? 0)));
document.getElementById("btBars").innerHTML = [
["APPLY", bt.APPLY, "var(--success)"],
["SELECTIVE", bt.SELECTIVE, "var(--warning)"],
["ALL IPOs", bt.ALL, "var(--link)"],
["AVOID", bt.AVOID, "var(--error)"],
].map(([lbl, s, clr]) => {
const g = s?.avg_actual_gain_pct ?? 0;
const w = Math.min(Math.abs(g) / maxAbs * 100, 100);
return `
<div class="space-y-1">
<div class="flex items-center justify-between text-xs">
<span class="font-semibold">${lbl} <span class="font-normal text-[var(--muted-foreground)]">(n=${s?.count ?? 0} · ${s?.win_rate_pos_pct ?? 0}% pos · ${s?.pct_ge_10_gain ?? 0}% ≥10%)</span></span>
<span class="font-bold tabular" style="color:${clr}">${fmtSigned(g, 2)} avg</span>
</div>
<div class="w-full h-3 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="h-full rounded-full" style="width:${w.toFixed(1)}%; background:${clr}"></div>
</div>
</div>
`;
}).join("");
document.getElementById("catMetrics").innerHTML = [
["Mainboard", `R² ${m.by_cat.Mainboard.r2 >= 0 ? "+" : ""}${m.by_cat.Mainboard.r2.toFixed(3)}`, `MAE ${m.by_cat.Mainboard.mae_gain_pct}% · Win/Loss ${m.by_cat.Mainboard.dir_acc_pct}%`],
["SME", `R² ${m.by_cat.SME.r2 >= 0 ? "+" : ""}${m.by_cat.SME.r2.toFixed(3)}`, `MAE ${m.by_cat.SME.mae_gain_pct}% · Win/Loss ${m.by_cat.SME.dir_acc_pct}%`],
["P(≥10%) AUC", `${m.clf.auc_ge_10.toFixed(3)}`, `Profit Odds AUC ${m.clf.auc_pos.toFixed(3)}`],
].map(([k, v, sub]) => `<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-3"><div class="text-[var(--muted-foreground)]">${k}</div><div class="font-bold text-sm tabular mt-0.5">${v}</div><div class="text-[var(--muted-foreground)]">${sub}</div></div>`).join("");
const trEl = document.getElementById("tailRiskStrip");
if (trEl) {
const applyPts = pts.filter(p => p[2] === "APPLY").map(p => Number(p[1])).sort((a, b) => a - b);
const worstApp = applyPts.length ? applyPts[0] : null;
const medApp = applyPts.length ? (applyPts.length % 2 ? applyPts[Math.floor(applyPts.length / 2)] : (applyPts[applyPts.length / 2 - 1] + applyPts[applyPts.length / 2]) / 2) : null;
const meanApp = applyPts.length ? applyPts.reduce((a, b) => a + b, 0) / applyPts.length : null;
const brierPts = pts.filter(p => p[10] !== undefined && p[10] !== null && !Number.isNaN(Number(p[10])));
const brier = brierPts.length ? brierPts.reduce((a, p) => {
const prob = Number(p[10]) / 100;
const y = Number(p[1]) > 0 ? 1 : 0;
return a + (prob - y) * (prob - y);
}, 0) / brierPts.length : null;
const smeCapHits = pts.filter(p => p[3] === "SME" && Number(p[1]) >= 89.5).length;
const lbl = isAll ? "All" : currentFilter;
trEl.innerHTML = `
<div class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Tail Risk &amp; Calibration · ${lbl}</div>
<div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
<div class="text-[10px] text-[var(--muted-foreground)]">Worst APPLY Listing</div>
<div class="font-bold tabular mt-0.5" style="color:${worstApp !== null && worstApp < 0 ? "var(--error)" : "var(--foreground)"}">${worstApp !== null ? fmtSigned(worstApp, 2) : "—"}</div>
<div class="text-[10px] text-[var(--muted-foreground)]">n=${applyPts.length} APPLY calls</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
<div class="text-[10px] text-[var(--muted-foreground)]">APPLY Median vs Mean</div>
<div class="font-bold tabular mt-0.5">${medApp !== null ? fmtSigned(medApp, 1) : "—"} <span class="font-normal text-[var(--muted-foreground)]">/ ${meanApp !== null ? fmtSigned(meanApp, 1) : "—"}</span></div>
<div class="text-[10px] text-[var(--muted-foreground)]">Skew shows outlier pull</div>
</div>
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-2.5">
<div class="text-[10px] text-[var(--muted-foreground)]">P(&gt;0%) Brier Score</div>
<div class="font-bold tabular mt-0.5">${brier !== null ? brier.toFixed(3) : "—"}</div>
<div class="text-[10px] text-[var(--muted-foreground)]">${brier !== null ? `n=${brierPts.length} (0.00 = perfect)` : "Unavailable"}</div>
</div>
</div>
${smeCapHits > 0 ? `<div class="text-[11px] text-[var(--muted-foreground)] bg-[var(--content)] border border-[var(--border)] rounded-lg px-3 py-2"><strong>NSE SME +90% cap note:</strong> ${smeCapHits} SME IPO${smeCapHits === 1 ? "" : "s"} in this subset hit the exchange's <strong>+90% listing-day price cap</strong> (censored upside — true demand may have been higher).</div>` : ""}
`;
}
renderHoldoutTable();
}
let hoSortKey = "date_desc";
let hoShowAll = false;
function renderHoldoutTable() {
const q = (document.getElementById("hoSearch").value || "").toLowerCase();
const sortVal = hoSortKey;
const enriched = getFilteredHoldout()
.filter(p => !q || String(p[4]).toLowerCase().includes(q))
.map(p => {
const gErr = Number(p[0]) - Number(p[1]);
const pErrPct = p[8] !== undefined ? Number(p[8]) : ((Number(p[6]) - Number(p[7])) / Math.max(Number(p[7]), 1e-6) * 100);
return { p, gErr, pErrPct, ape: Math.abs(pErrPct) };
});
enriched.sort((a, b) => {
switch (sortVal) {
case "date_asc": return String(a.p[5]).localeCompare(String(b.p[5]));
case "name_asc": return String(a.p[4]).localeCompare(String(b.p[4]));
case "name_desc": return String(b.p[4]).localeCompare(String(a.p[4]));
case "cat_asc": return String(a.p[3]).localeCompare(String(b.p[3])) || String(b.p[5]).localeCompare(String(a.p[5]));
case "cat_desc": return String(b.p[3]).localeCompare(String(a.p[3])) || String(b.p[5]).localeCompare(String(a.p[5]));
case "sig_asc": return sigOrder(a.p[2]) - sigOrder(b.p[2]) || (Number(b.p[1]) - Number(a.p[1]));
case "sig_desc": return sigOrder(b.p[2]) - sigOrder(a.p[2]) || (Number(a.p[1]) - Number(b.p[1]));
case "pred_lp_desc": return Number(b.p[6] || 0) - Number(a.p[6] || 0);
case "pred_lp_asc": return Number(a.p[6] || 0) - Number(b.p[6] || 0);
case "act_lp_desc": return Number(b.p[7] || 0) - Number(a.p[7] || 0);
case "act_lp_asc": return Number(a.p[7] || 0) - Number(b.p[7] || 0);
case "act_desc": return Number(b.p[1]) - Number(a.p[1]);
case "act_asc": return Number(a.p[1]) - Number(b.p[1]);
case "pred_desc": return Number(b.p[0]) - Number(a.p[0]);
case "pred_asc": return Number(a.p[0]) - Number(b.p[0]);
case "ape_desc": return b.ape - a.ape;
case "ape_asc": return a.ape - b.ape;
case "gerr_desc": return b.gErr - a.gErr;
case "gerr_asc": return a.gErr - b.gErr;
default: return String(b.p[5]).localeCompare(String(a.p[5]));
}
});
document.querySelectorAll("th[data-hosort]").forEach(th => {
const k = th.dataset.hosort;
const arrow = th.querySelector(".ho-arrow");
if (!arrow) return;
if (sortVal === k + "_desc") { arrow.textContent = "↓"; arrow.style.opacity = "1"; }
else if (sortVal === k + "_asc") { arrow.textContent = "↑"; arrow.style.opacity = "1"; }
else { arrow.textContent = "↕"; arrow.style.opacity = "0.35"; }
});
const totalRows = enriched.length;
const visibleRows = (hoShowAll || q.length > 0) ? enriched : enriched.slice(0, 15);
const moreWrap = document.getElementById("hoShowMoreWrap");
const moreNote = document.getElementById("hoShowingNote");
const moreBtn = document.getElementById("hoShowMoreBtn");
if (moreWrap && moreNote && moreBtn) {
const showControls = q.length === 0 && totalRows > 15;
moreWrap.classList.toggle("hidden", !showControls);
if (showControls) {
moreNote.textContent = `Showing ${visibleRows.length} of ${totalRows} unseen IPOs`;
moreBtn.textContent = hoShowAll ? "Show top 15" : `Show all ${totalRows} rows`;
}
}
document.getElementById("hoTableBody").innerHTML = visibleRows.map(({p, gErr, pErrPct, ape}) => {
const clr = ape <= 5 ? "var(--success)" : (ape <= 10 ? "var(--warning)" : "var(--error)");
const src = p[9] || "WF";
const srcPill = src === "LIVE" ? `<span class="ml-1 px-1 py-0.5 rounded text-[9px] font-bold sig-apply">LIVE</span>` : (src === "OOS" ? `<span class="ml-1 px-1 py-0.5 rounded text-[9px] font-bold ai-pill">NEW</span>` : "");
return `
<tr class="hover:bg-[var(--content)]">
<td class="py-2 px-3.5 whitespace-nowrap tabular text-[var(--muted-foreground)]">${esc(p[5])}</td>
<td class="py-2 px-3 font-medium">${esc(p[4])}${srcPill}</td>
<td class="py-2 px-3">${esc(p[3])}</td>
<td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full font-semibold ${sigClass(p[2])}">${esc(p[2])}</span></td>
<td class="py-2 px-3 text-right tabular">${p[6] !== undefined ? "₹" + fmtNum(p[6], 2) : "—"}</td>
<td class="py-2 px-3 text-right tabular font-semibold">${p[7] !== undefined ? "₹" + fmtNum(p[7], 2) : "—"}</td>
<td class="py-2 px-3 text-right tabular">${fmtSigned(p[0], 1)}</td>
<td class="py-2 px-3 text-right tabular font-semibold">${fmtSigned(p[1], 1)}</td>
<td class="py-2 px-3 text-right tabular text-[var(--muted-foreground)]">${gErr >= 0 ? "+" : ""}${gErr.toFixed(1)} pp</td>
<td class="py-2 px-3.5 text-right tabular font-semibold" style="color:${clr}">${pErrPct >= 0 ? "+" : ""}${pErrPct.toFixed(1)}%</td>
</tr>
`;
}).join("");
}
function renderDrivers() {
const feats = DATA.model.top_features || [];
const maxImp = Math.max(...feats.map(f => f.importance_r2), 0.01);
document.getElementById("featBars").innerHTML = feats.map((f, i) => `
<div class="grid grid-cols-12 items-center gap-2 text-xs">
<div class="col-span-5 sm:col-span-4 truncate font-mono">${i+1}. ${esc(f.feature)}</div>
<div class="col-span-5 sm:col-span-6 h-3 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="h-full rounded-full" style="width:${Math.max(f.importance_r2 / maxImp * 100, 1).toFixed(1)}%; background:var(--chart-${(i % 5) + 1})"></div>
</div>
<div class="col-span-2 text-right tabular font-medium">${f.importance_r2 >= 0 ? "+" : ""}${f.importance_r2.toFixed(4)}</div>
</div>
`).join("");
}
let currentTab = "live";
let currentLiveSub = "open";
let currentTrackSub = "last15";
let fullDataLoaded = !window.__DATA_URL;
let fullDataPromise = null;
const dirtyPanels = { allot: true, last15: true, track: true, research: true };
function renderAsbaTimeline(picks, isSandbox) {
const el = document.getElementById("optAsbaTimeline");
if (!el) return;
if (!picks.length || isSandbox) { el.classList.add("hidden"); el.innerHTML = ""; return; }
const parseD = s => {
const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const DAY = 86400000;
const spans = picks.map(p => {
const r = p.r;
const t0 = parseD(r.open_date) || parseD(r.close_date) || Date.now();
const tClose = parseD(r.close_date) || (t0 + 2 * DAY);
const tEnd = parseD(r.refund_date) || parseD(r.listing_date) || (tClose + 4 * DAY);
return { name: r.company_name, cat: p.cat, cost: p.totalCost, t0, tClose, tEnd: Math.max(tEnd, tClose + DAY), allotDt: r.allotment_date || "", listDt: r.listing_date || "", refundDt: r.refund_date || "" };
});
const minT = Math.min(...spans.map(s => s.t0));
const maxT = Math.max(...spans.map(s => s.tEnd));
const totalSpan = Math.max(maxT - minT, DAY);
let peak = 0;
for (let t = minT; t <= maxT; t += DAY) {
const lock = spans.reduce((acc, s) => acc + ((t >= s.t0 && t <= s.tEnd) ? s.cost : 0), 0);
if (lock > peak) peak = lock;
}
const fmtShort = ms => {
const d = new Date(ms);
return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
};
el.classList.remove("hidden");
el.innerHTML = `
<div class="flex flex-wrap items-center justify-between gap-2">
<div class="font-bold text-xs flex items-center gap-1.5">ASBA Cash-Block Timeline <span class="src-tag src-calc">CALC</span></div>
<span class="text-[11px] text-[var(--muted-foreground)] tabular">Peak locked: <strong class="text-[var(--foreground)]">${fmtINR(peak)}</strong> · Window: ${fmtShort(minT)} → ${fmtShort(maxT)}</span>
</div>
<div class="space-y-2">${spans.map(s => {
const l = ((s.t0 - minT) / totalSpan * 100).toFixed(1);
const w = Math.max(((s.tEnd - s.t0) / totalSpan * 100), 6).toFixed(1);
return `<div class="asba-item">
<div class="flex justify-between gap-2 text-[11px] tabular">
<span class="truncate font-semibold">${esc(s.name)} <span class="font-normal text-[var(--muted-foreground)]">(${esc(s.cat)})</span></span>
<span class="shrink-0 text-[var(--muted-foreground)]">${fmtINR(s.cost)} · unblock ~${s.refundDt ? esc(s.refundDt.slice(5)) : fmtShort(s.tEnd)}</span>
</div>
<div class="asba-track">
<div class="asba-bar" style="left:${l}%;width:${w}%;background:linear-gradient(90deg,var(--primary),var(--success));opacity:0.85;"></div>
</div>
</div>`;
}).join("")}</div>
<div class="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[var(--muted-foreground)]">
<span>Estimated block ends on refund/unblock date (or close + 4d when exchange date pending).</span>
<a href="./calendar.ics" class="text-[var(--link)] font-semibold hover:underline">Subscribe Calendar (.ics) ↗</a>
</div>
`;
}
function renderPipeline() {
const det = document.getElementById("pipelineDetails");
const el = document.getElementById("pipelineBody");
const pill = document.getElementById("pipelineCountPill");
if (!el) return;
const pl = DATA.pipeline_status || {};
const pend = pl.allotment_pending || [];
const upc = pl.upcoming || [];
if (pill) pill.textContent = `${pend.length} allotment pending · ${upc.length} upcoming`;
if (det && (DATA.live || []).length === 0 && (pend.length || upc.length)) det.open = true;
if (!pend.length && !upc.length) {
el.innerHTML = `<div class="text-[var(--muted-foreground)]">No closed IPOs awaiting allotment or upcoming issues listed in the latest snapshot.</div>`;
return;
}
const renderRows = (list, label) => !list.length ? "" : `
<div class="space-y-1.5">
<div class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">${label}</div>
<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${list.map(p => `
<div class="rounded-xl p-2.5 bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2">
<div class="min-w-0">
<div class="font-semibold truncate">${esc(p.company_name)}</div>
<div class="text-[10.5px] text-[var(--muted-foreground)] tabular">${esc(p.category)} · Closed ${esc(p.close_date || "—")}${p.final_sub_x ? ` · ${fmtX(p.final_sub_x, 1)}` : ""}</div>
</div>
<a href="${esc(p.allotment_url || "https://www.bseindia.com/investors/appli_check.aspx")}" target="_blank" rel="noopener noreferrer" class="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] text-[10.5px] font-semibold text-[var(--link)] whitespace-nowrap">Allotment ↗</a>
</div>`).join("")}</div>
</div>`;
el.innerHTML = renderRows(pend, "Closed · Allotment Pending") + renderRows(upc, "Upcoming Issues");
}
function renderRegistrarHub() {
const el = document.getElementById("registrarHubBody");
if (!el) return;
const regs = [
["KFinTech", "https://kosmic.kfintech.com/ipostatus/"],
["MUFG Intime (Link Intime)", "https://in.mpms.mufg.com/Initial_Offer/public-issues.html"],
["Bigshare Services", "https://ipo.bigshareonline.com/ipo_status.html"],
["Cameo Corporate", "https://ipo.cameoindia.com/"],
["Skyline Financial", "https://www.skylinerta.com/ipo.php"],
["Maashitla Securities", "https://maashitla.com/allotment-status/public-issues"],
["Purva Sharegistry", "https://www.purvashare.com/investor-service/ipo-query"],
["Integrated Registry", "https://www.integratedregistry.in/RegistrarsToSTA.aspx?OD=1"],
["BSE Allotment Check", "https://www.bseindia.com/investors/appli_check.aspx"],
["NSE Bid Verify", "https://www.nseindia.com/invest/check-trades-bids-verify-ipo-bids"],
];
const PAN_KEY = "chanakya_local_pans_v1";
let pans = [];
try { pans = JSON.parse(localStorage.getItem(PAN_KEY) || "[]"); } catch (e) { pans = []; }
const renderPans = () => pans.length ? pans.map((p, i) => `
<div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[11px] tabular">
<span class="font-semibold">${esc(p.label)}:</span><span>${esc(p.pan)}</span>
<button type="button" data-cpan="${i}" class="text-[var(--link)] font-bold cursor-pointer">Copy</button>
<button type="button" data-dpan="${i}" class="pan-del-btn" aria-label="Remove">×</button>
</div>`).join("") : `<span class="text-[11px] text-[var(--muted-foreground)]">No PANs saved yet.</span>`;
el.innerHTML = `
<div class="reg-grid">${regs.map(([nm, u]) => `
<a href="${u}" target="_blank" rel="noopener noreferrer" class="rounded-xl px-3 py-2 bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold text-[11px] flex items-center justify-between gap-1 transition">
<span class="truncate">${esc(nm)}</span><span class="text-[var(--link)] shrink-0">↗</span>
</a>`).join("")}</div>
<div class="pt-3 border-t border-[var(--border)] space-y-2">
<div class="flex flex-wrap items-center justify-between gap-2">
<span class="font-bold text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">Quick-Copy Family PANs</span>
<span class="src-tag src-fact">LOCAL ONLY · NEVER SENT</span>
</div>
<div class="flex flex-wrap items-center gap-2">
<input id="panLabelIn" type="text" maxlength="16" placeholder="Label (e.g. Mom)" class="pan-lbl-in bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[11px] focus:outline-none focus:border-[var(--primary)]" />
<input id="panValIn" type="text" maxlength="10" placeholder="ABCDE1234F" class="w-36 uppercase bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[11px] tabular focus:outline-none focus:border-[var(--primary)]" />
<button id="panAddBtn" type="button" class="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-[11px] cursor-pointer">Save locally</button>
</div>
<div id="panChips" class="flex flex-wrap gap-1.5">${renderPans()}</div>
</div>
`;
const bindPanChips = () => {
const box = document.getElementById("panChips");
if (!box) return;
box.innerHTML = renderPans();
box.querySelectorAll("[data-cpan]").forEach(b => b.addEventListener("click", () => {
const val = pans[Number(b.dataset.cpan)]?.pan || "";
if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => copyTextFallback(val));
else copyTextFallback(val);
showToast("PAN copied");
}));
box.querySelectorAll("[data-dpan]").forEach(b => b.addEventListener("click", () => {
pans.splice(Number(b.dataset.dpan), 1);
try { localStorage.setItem(PAN_KEY, JSON.stringify(pans)); } catch (e) {}
bindPanChips();
}));
};
bindPanChips();
document.getElementById("panAddBtn")?.addEventListener("click", () => {
const lbl = (document.getElementById("panLabelIn")?.value || "").trim() || "PAN";
const pan = (document.getElementById("panValIn")?.value || "").trim().toUpperCase();
if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) { showToast("Enter valid 10-char PAN (e.g. ABCDE1234F)"); return; }
pans.push({ label: lbl, pan });
try { localStorage.setItem(PAN_KEY, JSON.stringify(pans.slice(-6))); } catch (e) {}
document.getElementById("panValIn").value = "";
bindPanChips();
showToast("Saved strictly in this browser");
});
}
function renderYearlyStats() {
const el = document.getElementById("yearlyStatsBody");
const ys = DATA.yearly_stats;
if (!el || !ys || !Array.isArray(ys.rows)) return;
const rowsHtml = ys.rows.map(r => `
<tr class="hover:bg-[var(--content)]">
<td class="py-2 px-3 font-semibold tabular">${esc(r.year)} · ${esc(r.board)}</td>
<td class="py-2 px-2.5 text-right tabular">${r.count}</td>
<td class="py-2 px-2.5 text-right tabular">${r.pos_pct !== null ? r.pos_pct + "%" : "—"}</td>
<td class="py-2 px-2.5 text-right tabular font-semibold">${r.median_gain_pct !== null ? fmtSigned(r.median_gain_pct, 1) : "—"}</td>
<td class="py-2 px-2.5 text-right tabular">${r.avg_gain_pct !== null ? fmtSigned(r.avg_gain_pct, 1) : "—"}</td>
<td class="py-2 px-3 text-right tabular">${r.median_sub_x !== null ? r.median_sub_x + "×" : "—"}</td>
</tr>`).join("");
el.innerHTML = `
<div class="flex flex-wrap items-center justify-between gap-2">
<span class="text-[var(--muted-foreground)]">${ys.total_ipos || 0} Indian IPOs (through ${esc((DATA.model?.dataset_span?.max_date) || DATA.model?.trained_through_date || "latest retrain")} · updated Sundays) · Strictly no GMP</span>
<div class="flex items-center gap-2">
<a href="./ipo-dataset.csv" download class="px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold text-[11px]">Download CSV ↓</a>
<a href="./ipo-dataset.json" download class="px-2.5 py-1 rounded-lg bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold text-[11px]">Download JSON ↓</a>
</div>
</div>
<div class="overflow-x-auto rounded-xl border border-[var(--border)]">
<table class="w-full text-xs text-left">
<thead class="border-b border-[var(--border)] text-[var(--muted-foreground)] bg-[var(--content)]">
<tr>
<th class="py-2 px-3 font-semibold">Year · Board</th>
<th class="py-2 px-2.5 font-semibold text-right">IPOs</th>
<th class="py-2 px-2.5 font-semibold text-right">Listed +</th>
<th class="py-2 px-2.5 font-semibold text-right">Median Gain</th>
<th class="py-2 px-2.5 font-semibold text-right">Avg Gain</th>
<th class="py-2 px-3 font-semibold text-right">Median Sub</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">${rowsHtml}</tbody>
</table>
</div>
`;
}
function renderHealthBanner() {
const el = document.getElementById("healthBanner");
const mh = DATA.model_health;
if (!el || !mh || !mh.status || mh.status === "UNKNOWN") return;
const st = String(mh.status).toUpperCase();
const pillCls = st === "HEALTHY" ? "sig-apply" : (st === "WATCH" ? "sig-selective" : "sig-avoid");
const r30 = mh.rolling_30d || {};
const b6 = mh.baseline_6m || {};
el.classList.remove("hidden");
el.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2">
<div class="flex flex-wrap items-center gap-2">
<span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold ${pillCls}">${esc(st.replace("_", " "))}</span>
<span class="font-semibold">30d error ${r30.mape_pct ?? "—"}% <span class="font-normal text-[var(--muted-foreground)]">(vs ${b6.mape_pct ?? "—"}% 6m · ±10%: ${r30.within_10pct ?? "—"}%)</span></span>
</div>
<span class="text-[11px] text-[var(--muted-foreground)]">Next auto-retrain: <strong class="text-[var(--foreground)]">${esc(mh.next_auto_retrain_ist || "Sun 20:00 IST")}</strong></span>
</div>`;
}
function renderCalibrationAndReality() {
const cEl = document.getElementById("calibBody");
const cBadge = document.getElementById("calibBadge");
const mh = DATA.model_health;
if (cEl && mh && mh.calibration && Array.isArray(mh.calibration.bins)) {
const cal = mh.calibration;
if (cBadge) cBadge.textContent = `Brier ${cal.brier_score.toFixed(3)} · gap ${ (cal.ece * 100).toFixed(1) }%`;
cEl.innerHTML = `<p class="text-[var(--muted-foreground)]">Checks whether an IPO given an <strong>80% chance</strong> of opening in profit actually opened positive ~80% of the time across real unseen listings.</p>
<div class="space-y-2.5">${cal.bins.map(b => {
const p = b.pred_pct ?? 0, a = b.actual_pct ?? 0;
return `<div class="space-y-1">
<div class="flex justify-between gap-2 tabular text-[11px]">
<span class="font-semibold">${esc(b.label)} <span class="font-normal text-[var(--muted-foreground)]">(n=${b.count})</span></span>
<span>Pred <strong>${b.pred_pct !== null ? p.toFixed(1) + "%" : "—"}</strong> · Actual <strong style="color:var(--success)">${b.actual_pct !== null ? a.toFixed(1) + "%" : "—"}</strong></span>
</div>
<div class="relative h-2.5 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="absolute" style="top:0;bottom:0;left:0;width:${p}%;background:var(--primary);opacity:0.45"></div>
<div class="absolute" style="top:0;bottom:0;left:0;width:${a}%;background:var(--success);opacity:0.88"></div>
</div>
</div>`;
}).join("")}</div>
<div class="flex flex-wrap gap-4 text-[11px] text-[var(--muted-foreground)] pt-1">
<span class="inline-flex items-center gap-1.5"><span class="rounded inline-block" style="width:12px;height:8px;background:var(--primary);opacity:.55"></span>Avg predicted chance</span>
<span class="inline-flex items-center gap-1.5"><span class="rounded inline-block" style="width:12px;height:8px;background:var(--success)"></span>Actual % positive</span>
</div>`;
}
const rEl = document.getElementById("realityBody");
const pr = DATA.portfolio_reality;
if (rEl && pr && pr.capital_constrained_simulations) {
const labels = [
["15k_mainboard_1pan", "₹15K · Mainboard Retail (1 PAN)"],
["50k_mainboard_1pan", "₹50K · Mainboard Retail (1 PAN)"],
["1l_mainboard_1pan", "₹1L · Mainboard Retail (1 PAN)"],
["5l_mb_sme_1pan", "₹5L · MB + SME Retail (1 PAN)"],
["10.5l_mainboard_bhni_1pan", "₹10.5L · Mainboard bHNI (1 PAN)"],
["25l_mainboard_bhni_1pan", "₹25L · Mainboard bHNI (1 PAN)"],
["5l_mb_sme_1pan_2pct_sme_slippage", "₹5L · MB + SME (2% SME slippage)"],
];
const cond = (pr.conditional_100pct_allot || {}).all_avg_gain_pct;
const rowsHtml = labels.filter(([k]) => pr.capital_constrained_simulations[k]).map(([k, lbl]) => {
const s = pr.capital_constrained_simulations[k];
const lossCls = Number(s.mc_prob_loss_pct) >= 20 ? "color:var(--error)" : "color:var(--success)";
return `<tr class="hover:bg-[var(--content)]">
<td class="py-2 px-3 font-medium">${esc(lbl)}</td>
<td class="py-2 px-2.5 text-right tabular font-semibold">${fmtSigned(s.mc_median_return_pct, 1)}</td>
<td class="py-2 px-2.5 text-right tabular text-[var(--muted-foreground)] whitespace-nowrap">${fmtSigned(s.mc_p10_return_pct, 1)} to ${fmtSigned(s.mc_p90_return_pct, 1)}</td>
<td class="py-2 px-2.5 text-right tabular">${Number(s.mc_avg_allotments).toFixed(1)}</td>
<td class="py-2 px-2.5 text-right tabular">${Number(s.mc_avg_capital_utilization_pct).toFixed(1)}%</td>
<td class="py-2 px-3 text-right tabular font-semibold" style="${lossCls}">${Number(s.mc_prob_loss_pct).toFixed(1)}%</td>
</tr>`;
}).join("");
rEl.innerHTML = `<p class="text-[var(--muted-foreground)]">If you got 100% allotment on every APPLY call, avg gain was <strong>+${cond ?? "—"}%</strong>. In reality, crowds mean you only win some lotteries — this table simulates <strong>2,000 real cash-constrained timelines</strong> (${esc(pr.period || "")}, real ASBA lockup, STT/DP charges, zero pre-funding).</p>
<div class="overflow-x-auto rounded-xl border border-[var(--border)]">
<table class="w-full text-xs text-left">
<thead class="border-b border-[var(--border)] text-[var(--muted-foreground)] bg-[var(--content)]">
<tr>
<th class="py-2 px-3 font-semibold">Portfolio Tier</th>
<th class="py-2 px-2.5 font-semibold text-right">Median 6m</th>
<th class="py-2 px-2.5 font-semibold text-right">P10–P90 Range</th>
<th class="py-2 px-2.5 font-semibold text-right">Avg Wins</th>
<th class="py-2 px-2.5 font-semibold text-right">Cash Used</th>
<th class="py-2 px-3 font-semibold text-right">Loss Risk</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">${rowsHtml}</tbody>
</table>
</div>
<p class="text-[11px] text-[var(--muted-foreground)]">Simple explanation: <a href="./101.html" class="font-semibold text-[var(--link)] hover:underline">Chanakya 101 →</a> · Idle unblocked bank cash interest excluded.</p>`;
}
}
function ensureFullData() {
if (fullDataLoaded || !window.__DATA_URL) return Promise.resolve();
if (fullDataPromise) return fullDataPromise;
fullDataPromise = fetch(window.__DATA_URL)
.then(res => res.ok ? res.json() : null)
.then(extra => {
if (!extra) return;
if (extra.trajectories) DATA.trajectories = extra.trajectories;
if (extra.last_15) DATA.last_15 = extra.last_15;
if (extra.anchor_perf) DATA.anchor_perf = extra.anchor_perf;
if (extra.model_health) DATA.model_health = extra.model_health;
if (extra.portfolio_reality) DATA.portfolio_reality = extra.portfolio_reality;
if (extra.pipeline_status) DATA.pipeline_status = extra.pipeline_status;
if (extra.yearly_stats) DATA.yearly_stats = extra.yearly_stats;
if (extra.live_details && Array.isArray(DATA.live)) {
DATA.live.forEach(r => {
const k = String(r.ig_id ?? r.company_name ?? "");
if (extra.live_details[k]) Object.assign(r, extra.live_details[k]);
});
}
if (extra.model_extra && DATA.model) Object.assign(DATA.model, extra.model_extra);
if (extra.holdout_points && DATA.model) DATA.model.holdout_points = extra.holdout_points;
fullDataLoaded = true;
if (currentTab === "live" && currentLiveSub === "open") { renderLive(); renderPipeline(); }
})
.catch(() => { fullDataPromise = null; });
return fullDataPromise;
}
async function renderPanelIfNeeded(panel) {
await ensureFullData();
if (panel === "allot" && dirtyPanels.allot) {
renderAllotment();
renderRegistrarHub();
dirtyPanels.allot = false;
} else if (panel === "last15" && dirtyPanels.last15) {
renderHealthBanner();
renderLast15();
dirtyPanels.last15 = false;
} else if (panel === "track" && dirtyPanels.track) {
renderBacktest();
renderCalibrationAndReality();
renderYearlyStats();
dirtyPanels.track = false;
} else if (panel === "research" && dirtyPanels.research) {
renderResearchHeader();
renderAnchorPerf();
renderAblation();
renderDrivers();
dirtyPanels.research = false;
}
}
function switchLiveSub(sub) {
currentLiveSub = sub;
document.querySelectorAll(".subtab-btn[data-livesub]").forEach(b => {
const act = b.dataset.livesub === sub;
b.classList.toggle("active", act);
b.setAttribute("aria-selected", String(act));
});
const openEl = document.getElementById("liveSubOpen");
const oddsEl = document.getElementById("liveSubOdds");
const optEl = document.getElementById("liveSubOptimizer");
if (openEl) openEl.classList.toggle("hidden", sub !== "open");
if (oddsEl) oddsEl.classList.toggle("hidden", sub !== "odds");
if (optEl) optEl.classList.toggle("hidden", sub !== "optimizer");
const filterRow = document.getElementById("liveFilterRow");
const ctrlR = document.getElementById("liveControlsRight");
if (currentTab === "live") {
if (filterRow) filterRow.classList.toggle("hidden", sub === "optimizer");
if (ctrlR) ctrlR.classList.toggle("hidden", sub !== "open");
}
if (sub === "odds" || sub === "optimizer") renderPanelIfNeeded("allot");
window.scrollTo({ top: 0, behavior: "smooth" });
}
function switchTrackSub(sub) {
currentTrackSub = sub;
document.querySelectorAll(".subtab-btn[data-tracksub]").forEach(b => {
const act = b.dataset.tracksub === sub;
b.classList.toggle("active", act);
b.setAttribute("aria-selected", String(act));
});
const l15 = document.getElementById("trackSubLast15");
const ch = document.getElementById("trackSubCharts");
const lg = document.getElementById("trackSubLedger");
if (l15) l15.classList.toggle("hidden", sub !== "last15");
if (ch) ch.classList.toggle("hidden", sub !== "charts");
if (lg) lg.classList.toggle("hidden", sub !== "ledger");
if (sub === "last15") renderPanelIfNeeded("last15");
if (sub === "charts" || sub === "ledger") renderPanelIfNeeded("track");
window.scrollTo({ top: 0, behavior: "smooth" });
}
function switchTab(tab) {
currentTab = tab;
trackEvent("tab_switch", { tab });
document.querySelectorAll(".tab-seg[data-tab]").forEach(b => {
const act = b.dataset.tab === tab;
b.classList.toggle("active", act);
b.setAttribute("aria-selected", String(act));
});
document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("hidden", p.id !== "tab-" + tab));
const strip = document.getElementById("liveSummaryStrip");
if (strip) strip.classList.toggle("hidden", tab !== "live");
const filterRow = document.getElementById("liveFilterRow");
if (filterRow) filterRow.classList.toggle("hidden", tab === "live" && currentLiveSub === "optimizer");
const ctrlR = document.getElementById("liveControlsRight");
if (ctrlR) ctrlR.classList.toggle("hidden", tab !== "live" || currentLiveSub !== "open");
const todayBtn = document.querySelector('.pill-btn[data-filter="today"]');
if (todayBtn) todayBtn.classList.toggle("hidden", tab !== "live");
const watchBtn = document.querySelector('.pill-btn[data-filter="watchlist"]');
const showWatch = tab === "live";
if (watchBtn) watchBtn.classList.toggle("hidden", !showWatch);
if ((tab !== "live" && currentFilter === "today") || (!showWatch && currentFilter === "watchlist")) {
currentFilter = "all";
document.querySelectorAll(".pill-btn").forEach(x => {
const act = x.dataset.filter === "all";
x.classList.toggle("active", act);
x.setAttribute("aria-pressed", String(act));
});
dirtyPanels.allot = dirtyPanels.last15 = dirtyPanels.track = dirtyPanels.research = true;
renderLive();
}
if (tab === "live" && (currentLiveSub === "odds" || currentLiveSub === "optimizer")) renderPanelIfNeeded("allot");
else if (tab === "track") {
renderPanelIfNeeded(currentTrackSub === "last15" ? "last15" : "track");
} else if (tab === "research") {
renderPanelIfNeeded("research");
}
window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll(".tab-seg[data-tab]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
document.querySelectorAll(".subtab-btn[data-livesub]").forEach(b => b.addEventListener("click", () => switchLiveSub(b.dataset.livesub)));
document.querySelectorAll(".subtab-btn[data-tracksub]").forEach(b => b.addEventListener("click", () => switchTrackSub(b.dataset.tracksub)));
document.addEventListener("click", e => {
const goTrack = e.target.closest?.("[data-go-tracksub]");
if (goTrack && goTrack.dataset.goTracksub) {
e.preventDefault();
if (currentTab !== "track") switchTab("track");
switchTrackSub(goTrack.dataset.goTracksub);
return;
}
const goSub = e.target.closest?.("[data-go-livesub]");
if (goSub && goSub.dataset.goLivesub) {
e.preventDefault();
if (currentTab !== "live") switchTab("live");
switchLiveSub(goSub.dataset.goLivesub);
return;
}
const btn = e.target.closest?.(".jump-btn");
if (btn && btn.dataset.jump) {
e.preventDefault();
switchTab(btn.dataset.jump);
}
});
document.getElementById("footerOpenFaqBtn")?.addEventListener("click", () => {
const det = document.getElementById("seo-geo-drawer");
if (det) {
det.open = true;
det.scrollIntoView({ behavior: "smooth", block: "start" });
}
});
document.getElementById("hoShowMoreBtn")?.addEventListener("click", () => {
hoShowAll = !hoShowAll;
renderHoldoutTable();
});
const backTopBtn = document.getElementById("backToTopBtn");
if (backTopBtn) {
window.addEventListener("scroll", () => {
backTopBtn.classList.toggle("show", window.scrollY > 420);
}, { passive: true });
backTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}
document.querySelectorAll('a[href^="#sec-"]').forEach(link => link.addEventListener("click", e => {
const id = link.getAttribute("href").slice(1);
const target = document.getElementById(id);
if (!target) return;
e.preventDefault();
if (document.getElementById("tab-research").classList.contains("hidden")) switchTab("research");
if (target.tagName === "DETAILS") target.open = true;
const hdr = document.querySelector("header");
const hdrH = hdr ? hdr.getBoundingClientRect().height : 140;
document.documentElement.style.setProperty("--header-h", Math.ceil(hdrH) + "px");
setTimeout(() => {
const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - hdrH - 16);
window.scrollTo({ top: y, behavior: "smooth" });
target.classList.remove("sec-flash");
void target.offsetWidth;
target.classList.add("sec-flash");
setTimeout(() => target.classList.remove("sec-flash"), 1400);
}, 30);
}));
document.querySelectorAll(".pill-btn").forEach(b => b.addEventListener("click", () => {
document.querySelectorAll(".pill-btn").forEach(x => {
x.classList.remove("active");
x.setAttribute("aria-pressed", "false");
});
b.classList.add("active");
b.setAttribute("aria-pressed", "true");
currentFilter = b.dataset.filter;
dirtyPanels.allot = dirtyPanels.last15 = dirtyPanels.track = dirtyPanels.research = true;
if (currentTab === "live") {
renderLive();
if (currentLiveSub === "odds" || currentLiveSub === "optimizer") renderPanelIfNeeded("allot");
} else if (currentTab === "track") {
renderPanelIfNeeded(currentTrackSub === "last15" ? "last15" : "track");
} else if (currentTab === "research") {
renderPanelIfNeeded("research");
}
}));
document.getElementById("viewTableBtn")?.addEventListener("click", () => {
currentLiveView = "table";
document.getElementById("viewTableBtn").classList.add("active");
document.getElementById("viewCardsBtn").classList.remove("active");
document.getElementById("liveTableWrap").className = "hidden md:block card-surface rounded-2xl overflow-hidden";
document.getElementById("liveCardsWrap").className = "grid md:hidden grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5";
renderLive();
});
document.getElementById("viewCardsBtn")?.addEventListener("click", () => {
currentLiveView = "cards";
document.getElementById("viewCardsBtn").classList.add("active");
document.getElementById("viewTableBtn").classList.remove("active");
document.getElementById("liveTableWrap").className = "hidden card-surface rounded-2xl overflow-hidden";
document.getElementById("liveCardsWrap").className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5";
renderLive();
});
let lastWideBp = window.innerWidth >= 768;
window.addEventListener("resize", () => {
const nowWide = window.innerWidth >= 768;
if (nowWide !== lastWideBp) { lastWideBp = nowWide; if (currentTab === "live" && currentLiveSub === "open") renderLive(); }
}, { passive: true });
document.getElementById("openTrendModeDaily")?.addEventListener("click", e => {
openTrendMode = "daily";
e.currentTarget.classList.add("active");
document.getElementById("openTrendModeAll")?.classList.remove("active");
renderOpenTrendChart(lastSortedLive);
});
document.getElementById("openTrendModeAll")?.addEventListener("click", e => {
openTrendMode = "all";
e.currentTarget.classList.add("active");
document.getElementById("openTrendModeDaily")?.classList.remove("active");
renderOpenTrendChart(lastSortedLive);
});
document.getElementById("sortLive").addEventListener("change", renderLive);
document.getElementById("hoSearch").addEventListener("input", renderHoldoutTable);
document.getElementById("hoSort")?.addEventListener("change", () => { hoSortKey = document.getElementById("hoSort").value; renderHoldoutTable(); });
document.querySelectorAll("th[data-hosort]").forEach(th => th.addEventListener("click", () => {
const k = th.dataset.hosort;
const sel = document.getElementById("hoSort");
const next = hoSortKey === k + "_desc" ? k + "_asc" : k + "_desc";
hoSortKey = next;
if (sel && [...sel.options].some(o => o.value === next)) sel.value = next;
renderHoldoutTable();
}));
document.getElementById("optBudgetInput")?.addEventListener("input", () => {
const v = Number(document.getElementById("optBudgetInput").value || 0);
document.querySelectorAll(".opt-preset").forEach(b => b.classList.toggle("active", Number(b.dataset.amt) === v));
renderCapitalOptimizer();
});
document.querySelectorAll(".opt-preset").forEach(b => b.addEventListener("click", () => {
document.getElementById("optBudgetInput").value = b.dataset.amt;
document.querySelectorAll(".opt-preset").forEach(x => x.classList.toggle("active", x === b));
renderCapitalOptimizer();
}));
document.getElementById("optPosOnly")?.addEventListener("change", renderCapitalOptimizer);
document.getElementById("optMinOdds")?.addEventListener("change", renderCapitalOptimizer);
document.getElementById("optIncludeSpecial")?.addEventListener("change", renderCapitalOptimizer);
document.querySelectorAll(".pan-btn[data-pans]").forEach(btn => btn.addEventListener("click", () => {
optPanCount = Number(btn.dataset.pans || 1);
document.querySelectorAll(".pan-btn[data-pans]").forEach(x => {
const act = x === btn;
x.classList.toggle("active", act);
x.classList.toggle("text-[var(--muted-foreground)]", !act);
});
renderCapitalOptimizer();
}));
document.getElementById("optSandboxToggle")?.addEventListener("click", () => {
optSandboxOn = !optSandboxOn;
renderCapitalOptimizer();
});
initHeader();
function renderAblation() {
const rows = DATA.model.experiments || [];
const wrap = document.getElementById("ablationWrap");
const tbody = document.getElementById("ablationBody");
if (!rows.length || !wrap || !tbody) return;
wrap.classList.remove("hidden");
const stCls = s => (s === "Live" || s === "Promoted") ? "sig-apply" : (s === "Holdout" ? "nogmp-pill" : ((s === "Baseline" || s === "Previous") ? "sig-selective" : "bg-[var(--content)] text-[var(--muted-foreground)] border border-[var(--border)]"));
const sgn = (v, d=4) => `${Number(v) >= 0 ? "+" : ""}${Number(v).toFixed(d)}`;
tbody.innerHTML = rows.map(r => `
<tr class="hover:bg-[var(--content)] ${(r.status === "Live" || r.status === "Promoted") ? "font-semibold" : ""}">
<td class="py-2 px-3"><div>${esc(r.name)}</div><div class="text-[10px] font-normal text-[var(--muted-foreground)]">${esc(r.note)}</div></td>
<td class="py-2 px-2.5 text-right tabular">${sgn(r.r2, 4)}</td>
<td class="py-2 px-2.5 text-right tabular">${sgn(r.spearman, 4)}</td>
<td class="py-2 px-2.5 text-right tabular">${r.mae.toFixed(2)}%</td>
<td class="py-2 px-2.5 text-right tabular">${r.mape.toFixed(2)}%</td>
<td class="py-2 px-2.5 text-right tabular">${r.dir_acc.toFixed(1)}%</td>
<td class="py-2 px-2.5 text-right tabular whitespace-nowrap">${r.apply_prec.toFixed(1)}% <span class="text-[10px] font-normal text-[var(--muted-foreground)]">(n=${r.apply_n})</span></td>
<td class="py-2 px-2.5 text-right tabular">${sgn(r.composite, 4)}</td>
<td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${stCls(r.status)}">${esc(r.status.toUpperCase())}</span></td>
</tr>
`).join("");
}
function renderAnchorPerf() {
const topEl = document.getElementById("anchorPerfTop");
const pctEl = document.getElementById("anchorPctTable");
const szEl = document.getElementById("anchorSizeTable");
const moEl = document.getElementById("anchorMonthlyBars");
const subEl = document.getElementById("anchorPerfSub");
if (!topEl || !pctEl || !szEl || !moEl) return;
const key = (currentFilter === "Mainboard" || currentFilter === "SME") ? currentFilter : "all";
const ap = (DATA.anchor_perf || {})[key] || (DATA.anchor_perf || {}).all;
if (!ap) return;
const lbl = key === "all" ? "All IPOs" : `${key} IPOs`;
if (subEl) subEl.textContent = `Historical listing outcomes by anchor participation · ${lbl} (n=${ap.with_anc.n + ap.without_anc.n}, no GMP).`;
const card = (title, s, clr) => `
<div class="bg-[var(--content)] border border-[var(--border)] rounded-xl p-4 relative overflow-hidden">
<div class="absolute top-0 left-0 right-0 h-0.5" style="background:${clr}"></div>
<div class="flex items-center justify-between gap-2 text-xs">
<span class="font-bold">${title}</span>
<span class="text-[var(--muted-foreground)] tabular">n=${s.n}</span>
</div>
<div class="grid grid-cols-3 gap-2 mt-2.5 text-center tabular">
<div><div class="text-[10px] text-[var(--muted-foreground)]">Avg Gain</div><div class="font-bold text-sm" style="color:${s.avg >= 0 ? "var(--success)" : "var(--error)"}">${fmtSigned(s.avg, 1)}</div></div>
<div><div class="text-[10px] text-[var(--muted-foreground)]">Median</div><div class="font-bold text-sm">${fmtSigned(s.med, 1)}</div></div>
<div><div class="text-[10px] text-[var(--muted-foreground)]">Win &gt;0%</div><div class="font-bold text-sm" style="color:${clr}">${s.win_pos.toFixed(1)}%</div></div>
</div>
</div>`;
topEl.innerHTML = card("With Anchor Book", ap.with_anc, "var(--success)") + card("No Anchor Book", ap.without_anc, "var(--warning)");
const tblHtml = rows => `
<table class="w-full text-xs text-left">
<thead class="border-b border-[var(--border)] bg-[var(--content)] text-[var(--muted-foreground)]">
<tr>
<th class="py-2 px-3 font-semibold">Bucket</th>
<th class="py-2 px-2.5 font-semibold text-right">n</th>
<th class="py-2 px-2.5 font-semibold text-right">Avg</th>
<th class="py-2 px-2.5 font-semibold text-right">Med</th>
<th class="py-2 px-3 font-semibold text-right">Win &gt;0%</th>
</tr>
</thead>
<tbody class="divide-y divide-[var(--border)]">
${rows.map(r => `
<tr class="hover:bg-[var(--content)]">
<td class="py-2 px-3 font-medium">${esc(r.label)}</td>
<td class="py-2 px-2.5 text-right tabular text-[var(--muted-foreground)]">${r.n}</td>
<td class="py-2 px-2.5 text-right tabular font-semibold" style="color:${r.avg >= 0 ? "var(--success)" : "var(--error)"}">${fmtSigned(r.avg, 1)}</td>
<td class="py-2 px-2.5 text-right tabular">${fmtSigned(r.med, 1)}</td>
<td class="py-2 px-3 text-right tabular font-semibold">${r.win_pos.toFixed(1)}%</td>
</tr>`).join("")}
</tbody>
</table>`;
pctEl.innerHTML = tblHtml(ap.by_pct || []);
szEl.innerHTML = (ap.by_size && ap.by_size.length) ? tblHtml(ap.by_size) : `<div class="p-4 text-xs text-center text-[var(--muted-foreground)]">No anchor-sized issues in this filter.</div>`;
moEl.innerHTML = (ap.monthly || []).map(m => `
<div class="grid grid-cols-12 items-center gap-2 text-xs tabular">
<div class="col-span-2 font-semibold text-[var(--muted-foreground)]">${esc(m.month)}</div>
<div class="col-span-5 flex items-center gap-2">
<div class="flex-1 h-2.5 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="h-full rounded-full" style="width:${m.with_win !== null ? Math.min(m.with_win, 100) : 0}%; background:var(--success)"></div>
</div>
<span class="w-16 text-right">${m.with_win !== null ? m.with_win.toFixed(0) + "% (n=" + m.with_n + ")" : "—"}</span>
</div>
<div class="col-span-5 flex items-center gap-2">
<div class="flex-1 h-2.5 rounded-full bg-[var(--content)] border border-[var(--border)] overflow-hidden">
<div class="h-full rounded-full" style="width:${m.without_win !== null ? Math.min(m.without_win, 100) : 0}%; background:var(--warning)"></div>
</div>
<span class="w-16 text-right">${m.without_win !== null ? m.without_win.toFixed(0) + "% (n=" + m.without_n + ")" : "—"}</span>
</div>
</div>`).join("") + `<div class="flex justify-end gap-4 text-[10px] text-[var(--muted-foreground)] pt-1"><span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:var(--success)"></span>With Anchor</span><span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:var(--warning)"></span>No Anchor</span></div>`;
}
renderLive();
if (window.__DATA_URL) {
const warm = () => setTimeout(ensureFullData, 200);
if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 1200 });
else window.addEventListener("load", warm, { once: true });
}