import { UNIT, tiers, upgrades, perks, medals, skins } from "./catalog.mjs";
import {
  fresh,
  advance,
  resume,
  schedule,
  collect,
  click,
  buy,
  perk,
  prestige,
  skin,
  upgrade,
  award,
  milestones,
  stats,
  rates,
} from "./engine.mjs";
import {
  PRIMARY,
  LEGACY,
  readStore,
  checkpoint,
  encode,
  imported,
  MAX_BYTES,
} from "./save.mjs";
import { audio } from "./audio.mjs";
import { exact, format } from "./money.mjs";
import { views, pages, recovery, eventView, offlineView } from "./views.mjs";
const $ = (q) => document.querySelector(q);
let s,
  slot,
  owner = false,
  release,
  waiting = false,
  failed = false,
  quantity = 1,
  lastMono = 0,
  lastWrite = 0,
  away = null,
  noticeTimer;
let started = Date.now(),
  session = stats();
const page = () => {
  const key = location.hash.slice(1).toLowerCase();
  return Object.hasOwn(views, key) ? key : "game";
};
const nav = $("nav");
for (const name of pages) {
  const a = document.createElement("a");
  a.href = "#" + name.toLowerCase();
  a.textContent = name;
  nav.append(a);
}
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
function warn(msg) {
  $("#warning").textContent = msg;
}
const htmlCache = new WeakMap();
// Patch text/attributes in place to keep focus and pressed pointer targets stable.
function sync(node, template) {
  if (
    node.nodeType !== template.nodeType ||
    node.nodeName !== template.nodeName
  ) {
    node.replaceWith(template.cloneNode(true));
    return;
  }
  if (node.nodeType === 3) {
    if (node.data !== template.data) node.data = template.data;
    return;
  }
  for (const a of [...node.attributes])
    if (!template.hasAttribute(a.name)) node.removeAttribute(a.name);
  for (const a of template.attributes)
    if (node.getAttribute(a.name) !== a.value)
      node.setAttribute(a.name, a.value);
  if (node instanceof HTMLInputElement) {
    if (node.type === "checkbox") node.checked = template.checked;
    if (node.type === "range" && document.activeElement !== node)
      node.value = template.value;
  }
  const old = [...node.childNodes],
    next = [...template.childNodes];
  for (let i = 0; i < Math.max(old.length, next.length); i++) {
    if (!next[i]) old[i].remove();
    else if (!old[i]) node.append(next[i].cloneNode(true));
    else sync(old[i], next[i]);
  }
}
function patch(el, html) {
  if (htmlCache.get(el) === html) return;
  const t = el.cloneNode(false);
  t.innerHTML = html;
  sync(el, t);
  htmlCache.set(el, html);
}
function render() {
  const key = page(),
    now = Date.now();
  for (const a of nav.children) {
    if (a.hash === "#" + key) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("#save-status").textContent = failed
    ? "Save needs attention"
    : owner
      ? "Local save active"
      : "Waiting for active tab";
  if (!s || failed) {
    patch(
      $("#view"),
      failed
        ? recovery()
        : "<h1>Portfolio paused</h1><p>Return to this tab when the other game tab is in the background.</p>",
    );
    patch($("#events"), "");
    patch($("#return"), "");
    return;
  }
  document.documentElement.classList.toggle("still", s.settings.motion);
  patch($("#events"), owner ? eventView(s, now) : "");
  patch($("#return"), away ? offlineView(away) : "");
  patch($("#view"), views[key](s, { quantity, session, started, now }));
  $("#view").inert = !owner;
}
function updateSession(before, after) {
  for (const k in session) {
    if (["high", "topMPS", "topMPC", "peakMPS", "peakMPC"].includes(k))
      continue;
    session[k] += after.life[k] - before.life[k];
  }
  const r = rates(after);
  for (const [k, v] of [
    ["high", after.balance],
    ["topMPS", r.base / UNIT],
    ["topMPC", r.click / UNIT],
    ["peakMPS", r.live / UNIT],
    ["peakMPC", r.tap / UNIT],
  ])
    if (v > session[k]) session[k] = v;
}
function stop(error) {
  failed = true;
  warn(error.message + " · Export your saved progress or reload to retry.");
  $("#view").inert = false;
  render();
}
function transaction(action, force = false, cue = null) {
  if (!owner || failed || document.hidden) return false;
  const now = Date.now(),
    mono = Math.floor(performance.now()),
    draft = structuredClone(s);
  try {
    advance(draft, Math.max(0, mono - lastMono), now);
    action?.(draft, now);
    schedule(draft);
    milestones(draft, now);
    draft.stamp = Math.max(draft.stamp, now);
    const newMedals = Object.keys(draft.medals).filter(
      (k) => !Object.hasOwn(s.medals, k),
    );
    const spawned = draft.pending?.id !== s.pending?.id;
    const important =
      force ||
      newMedals.length ||
      spawned ||
      s.buff?.end !== draft.buff?.end ||
      mono - lastWrite >= 15000;
    if (important) {
      checkpoint(localStorage, slot, draft);
      lastWrite = mono;
    }
    updateSession(s, draft);
    s = draft;
    lastMono = mono;
    if (cue) audio(s.settings, cue, true);
    if (newMedals.length && s.settings.achievementAlerts) {
      toast(
        newMedals.map((id) => medals.find((m) => m.id === id).name).join(" · "),
      );
      audio(s.settings, "achievement");
    }
    if (spawned && s.pending && s.settings.eventAlerts) {
      toast("Golden Opportunity appeared");
      audio(s.settings, "event");
    }
    render();
    return true;
  } catch (e) {
    if (/unavailable|Insufficient|expired|No new credit/.test(e.message)) {
      toast(e.message);
      return false;
    }
    stop(e);
    return false;
  }
}
function depart() {
  if (!owner) return;
  try {
    if (!failed) {
      const mono = Math.floor(performance.now()),
        now = Date.now(),
        draft = structuredClone(s);
      advance(draft, Math.max(0, mono - lastMono), now, Math.random, false);
      milestones(draft, now);
      draft.stamp = Math.max(draft.stamp, now);
      draft.absence = crypto.randomUUID();
      checkpoint(localStorage, slot, draft);
      updateSession(s, draft);
      s = draft;
    }
  } catch (e) {
    stop(e);
  }
  owner = false;
  audio({ ...s?.settings, mute: true });
  release?.();
  release = null;
  render();
}
async function acquire() {
  if (waiting || owner || document.hidden) return;
  if (!navigator.locks) {
    warn(
      "Open the game over HTTPS or localhost in a browser with Web Locks to enable local saves.",
    );
    return;
  }
  waiting = true;
  try {
    await navigator.locks.request(PRIMARY, async () => {
      if (document.hidden) return;
      owner = true;
      failed = false;
      slot = null;
      s = null;
      warn("");
      const hold = new Promise((resolve) => (release = resolve));
      try {
        const now = Date.now();
        slot = readStore(localStorage, sessionStorage, now);
        const draft = slot.state;
        if (slot.original !== undefined)
          localStorage.setItem(PRIMARY + ".legacy-original", slot.original);
        if (!slot.expected && !slot.migrated)
          draft.settings.motion = matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
        const before = structuredClone(draft),
          summary = resume(draft, now);
        milestones(draft, now);
        schedule(draft);
        checkpoint(localStorage, slot, draft);
        updateSession(before, draft);
        s = draft;
        away = summary.away >= 1000 ? summary : null;
        if (summary.anomaly)
          warn(
            "Clock moved backwards. No offline income was credited for that interval.",
          );
        if (slot.recovered)
          warn("Recovered progress from the last valid backup.");
        if (slot.migrated)
          warn(
            "Legacy save migrated. Older earnings without source records appear as opening funds.",
          );
        lastWrite = lastMono = Math.floor(performance.now());
        render();
      } catch (e) {
        stop(e);
      }
      await hold;
    });
  } catch (e) {
    stop(e);
  } finally {
    waiting = false;
    if (!owner && !document.hidden && !failed) setTimeout(acquire, 50);
  }
}
function replaceSave(next, archive = false) {
  const current = slot ?? {
    expected: localStorage.getItem(PRIMARY),
    valid: null,
  };
  // Keep the original recovery data even when both regular snapshots are invalid.
  if (failed && current.expected !== null)
    localStorage.setItem(PRIMARY + ".recovery", current.expected);
  if (!failed && s) {
    if (!transaction(null, true))
      throw Error("Replacement cancelled because the current save failed.");
  }
  if (archive && current.valid)
    localStorage.setItem(PRIMARY + ".before-import", current.valid);
  next.revision = Math.max(next.revision, s?.revision ?? 0);
  milestones(next, Date.now());
  checkpoint(localStorage, current, next);
  slot = current;
  s = next;
  failed = false;
  warn("");
  away = null;
  session = stats();
  started = Date.now();
  lastWrite = lastMono = Math.floor(performance.now());
  render();
}
function exportSave(archived = false) {
  const raw = archived
    ? localStorage.getItem(PRIMARY + ".before-import")
    : failed
      ? (slot?.valid ??
        localStorage.getItem(PRIMARY) ??
        localStorage.getItem(LEGACY) ??
        sessionStorage.getItem(LEGACY))
      : encode(s);
  if (!raw) {
    toast("No snapshot available");
    return;
  }
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  a.href = url;
  a.download = archived
    ? "money-clicker-before-import.json"
    : "money-clicker-save.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("#file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file || !owner) return;
  try {
    if (file.size > MAX_BYTES) throw Error("Import exceeds 2 MiB");
    const raw = await file.text();
    if (!owner || document.hidden) return;
    const next = imported(raw, Date.now());
    if (
      confirm(
        "Replace local progress with this save? Current progress is backed up. Imported events and buffs expire. Time before import earns no offline income.",
      )
    ) {
      next.stamp = Date.now();
      replaceSave(next, true);
      toast("Save imported");
    }
  } catch (err) {
    warn(err.message);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.repeat && ["Enter", " "].includes(e.key) && e.target.closest("button"))
    e.preventDefault();
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || !owner || document.hidden) return;
  const [type, ...parts] = btn.dataset.action.split("-"),
    id = parts.join("-");
  try {
    if (type === "export" || type === "archive") {
      exportSave(type === "archive");
      return;
    }
    if (type === "import") {
      $("#file").click();
      return;
    }
    if (type === "reset") {
      if (
        confirm(
          "Reset ALL progress, including permanent achievements, coins and credit?",
        )
      ) {
        replaceSave(fresh(Date.now()));
        toast("New game started");
      }
      return;
    }
    if (failed) return;
    if (type === "dismiss") {
      away = null;
      render();
      return;
    }
    if (type === "q") {
      quantity = id === "MAX" ? id : Number(id);
      render();
      return;
    }
    if (type === "save") {
      if (transaction(null, true)) toast("Progress saved");
      return;
    }
    if (type === "prestige") {
      if (!transaction(null, true)) return;
      const gain = award(s);
      if (
        !gain ||
        !confirm(
          `Prestige for ${gain} CP? Reset $${exact(s.balance)}, $${exact(s.run.earned)} run earnings, ${s.run.bought} businesses, ${s.run.upgrades} upgrades and active opportunities. Keep your lifetime records, coins, achievements and perks.`,
        )
      )
        return;
      transaction(
        (d) => {
          if (award(d) !== gain) throw Error("Credit preview expired");
          prestige(d);
        },
        true,
        "prestige",
      );
      return;
    }
    if (type === "skin") {
      const k = skins.find((k) => k.id === id);
      if (
        !s.skins.includes(id) &&
        k.price >= 250000n &&
        !confirm("Buy " + k.name + " for $" + k.price.toLocaleString() + "?")
      )
        return;
      transaction((d, now) => skin(d, k, now), true, "buy");
      return;
    }
    if (type === "click") {
      if (
        transaction((d) => click(d), false, "click") &&
        s.settings.particles &&
        !s.settings.motion &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const floater = document.createElement("span");
        floater.className = "particle";
        floater.ariaHidden = "true";
        floater.textContent =
          "+$" + format(rates(s).tap / UNIT, s.settings.format);
        const area = $(".coin-area");
        area?.querySelector(".particle")?.remove();
        area?.append(floater);
        setTimeout(() => floater.remove(), 650);
      }
    } else if (type === "buy")
      transaction(
        (d) =>
          buy(
            d,
            tiers.find((t) => t.id === id),
            quantity,
          ),
        true,
        "buy",
      );
    else if (type === "upgrade")
      transaction(
        (d) =>
          upgrade(
            d,
            upgrades.find((t) => t.id === id),
          ),
        true,
        "upgrade",
      );
    else if (type === "perk")
      transaction(
        (d) =>
          perk(
            d,
            perks.find((t) => t.id === id),
          ),
        true,
        "upgrade",
      );
    else if (type === "collect") {
      let reward;
      if (transaction((d, now) => (reward = collect(d, id, now)), true)) {
        toast(reward.name);
        audio(s.settings, reward.id === "midas" ? "midas" : "event", true);
      }
    }
  } catch (err) {
    warn(err.message);
  }
});
document.addEventListener("change", (e) => {
  const key = e.target.dataset.setting;
  if (!key) return;
  const v =
    e.target.type === "checkbox"
      ? e.target.checked
      : e.target.type === "range"
        ? Number(e.target.value)
        : e.target.value;
  transaction((d) => (d.settings[key] = v), true);
  audio(s.settings, null, true);
});
window.addEventListener("hashchange", render);
document.addEventListener("visibilitychange", () =>
  document.hidden ? depart() : acquire(),
);
window.addEventListener("pagehide", depart);
window.addEventListener("pageshow", acquire);
setInterval(() => transaction(), 250);
render();
acquire();
