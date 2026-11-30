import {
  UNIT,
  CAP,
  tiers,
  upgrades,
  perks,
  medals,
  skins,
  season,
  rewards,
} from "./catalog.mjs";
import { rates, award, revealed, tierRate } from "./engine.mjs";
import { format, quote, exact } from "./money.mjs";
export const pages = [
  "Game",
  "Achievements",
  "Statistics",
  "Skins",
  "Prestige",
  "Settings",
];
const button = (id, label, enabled = true, extra = "") =>
  `<button class="action ${extra}" data-action="${id}" ${enabled ? "" : "disabled"}>${label}</button>`;
const currency = (s, n) => "$" + format(n, s.settings.format);
const row = (name, detail, action) =>
  `<div class="row"><div><strong>${name}</strong><p>${detail}</p></div>${action}</div>`;
const card = (name, detail, action, icon = "") =>
  `<article class="card">${icon}<h3>${name}</h3><p class="sub">${detail}</p>${action}</article>`;
export const duration = (ms) => {
  const sec = Math.floor(ms / 1000);
  return sec >= 86400
    ? Math.floor(sec / 86400) + "d " + Math.floor((sec % 86400) / 3600) + "h"
    : sec >= 3600
      ? Math.floor(sec / 3600) + "h " + Math.floor((sec % 3600) / 60) + "m"
      : sec >= 60
        ? Math.floor(sec / 60) + "m " + (sec % 60) + "s"
        : sec + "s";
};
const badge = (skin, large = false) =>
  large
    ? `<button id="coin" class="coin" data-action="click" aria-label="Click coin to earn money" style="--metal:${skin.color}"><span aria-hidden="true">$</span></button>`
    : `<div class="coin preview" aria-hidden="true" style="--metal:${skin.color}"><span>$</span></div>`;
function game(s, { quantity }) {
  const r = rates(s),
    money = (n) => currency(s, n),
    next = tiers.find((t) => !revealed(s, t));
  const owned = Object.values(s.owned).reduce((a, b) => a + b, 0);
  const target = next ? next.price * UNIT : 1000000n * UNIT;
  const goal = !owned
    ? "Buy your first Auto Clicker for $15"
    : next
      ? "Unlock " + next.name + " at " + money(target)
      : "All businesses revealed";
  const percent = Number(
    ((s.run.earned >= target ? target : s.run.earned) * 100n) / target,
  );
  const businesses = tiers
    .filter((t) => revealed(s, t))
    .map((t) => {
      const d = quote(s, t, quantity),
        count = s.owned[t.id],
        display = d.q ? d : quote(s, t, 1);
      const delta =
        (tierRate(s, t) *
          BigInt(display.q) *
          (s.perks.includes("reliable") ? 11n : 10n) *
          (s.upgrades.includes("compound") ? 11n : 10n)) /
        100n;
      const label =
        count === CAP
          ? "Limit reached"
          : !d.q && quantity !== "MAX"
            ? "Exceeds cap"
            : d.ok
              ? "Buy " + d.q + " · " + money(d.cost)
              : "Need " + money(display.cost);
      return row(
        t.name,
        `${count.toLocaleString()} owned · +${money(delta)}/sec`,
        button("buy-" + t.id, label, d.ok),
      );
    })
    .join("");
  const available = upgrades.filter(
    (u) => u.unlock(s) || s.upgrades.includes(u.id),
  );
  const investments = available
    .map((u) =>
      row(
        u.name,
        u.effect,
        button(
          "upgrade-" + u.id,
          s.upgrades.includes(u.id) ? "Owned" : money(u.price * UNIT),
          !s.upgrades.includes(u.id) && s.balance >= u.price * UNIT,
        ),
      ),
    )
    .join("");
  const upcoming = upgrades.find((u) => !available.includes(u));
  return `<h1>Your portfolio</h1><div class="grid"><div><div class="vault"><div class="label">Available balance</div><div class="balance">${money(s.balance)}</div><div class="coin-area">${badge(
    skins.find((k) => k.id === s.equipped),
    true,
  )}</div><p class="instruction">Click the coin to earn</p><div class="rates"><div><span class="label">Per click</span><strong>${money(r.tap / UNIT)}</strong></div><div><span class="label">Per second</span><strong>${money(r.live / UNIT)}</strong></div></div></div>${s.settings.hints ? `<div class="goal panel"><strong>${goal}</strong><progress aria-label="Progress to next unlock" value="${owned ? percent : Number(((s.balance >= 15n * UNIT ? 15n * UNIT : s.balance) * 100n) / (15n * UNIT))}" max="100"></progress><p class="sub">Prestige · ${money(s.run.earned)} / $1M generated</p></div>` : ""}</div><div><section class="panel"><div class="section-head"><h2>Businesses</h2><div class="seg" aria-label="Buy quantity">${[1, 10, 100, "MAX"].map((q) => `<button aria-pressed="${q === quantity}" data-action="q-${q}" class="${q === quantity ? "selected" : ""}">${q}</button>`).join("")}</div></div>${businesses}${next ? row(next.name, "Reveals at " + money(next.price * UNIT) + " run earnings", "<small>Locked</small>") : ""}</section><section class="panel section-gap"><h2>Upgrades</h2>${investments}${upcoming ? row(upcoming.name, upcoming.effect + " · " + upcoming.hint, "<small>Locked</small>") : ""}</section></div></div>`;
}
function achievements(s) {
  const n = Object.keys(s.medals).length;
  return `<h1>Achievements</h1><p class="section-head">${n} of ${medals.length} earned · ${Math.floor((n / medals.length) * 100)}% complete</p><div class="cards">${medals
    .map((m) => {
      const earned = Object.hasOwn(s.medals, m.id);
      return card(
        !earned && m.id === "midas" ? "Secret achievement" : m.name,
        m.hint,
        earned
          ? "Earned · " + new Date(s.medals[m.id]).toLocaleDateString()
          : "Locked",
        earned ? "★" : "◇",
      );
    })
    .join(
      "",
    )}</div>${s.legacyMedals.length ? '<h2 class="section-gap">Legacy achievements</h2>' + s.legacyMedals.join(" · ") : ""}`;
}
function collection(s, { now }) {
  return `<h1>Coin collection</h1><p class="section-head">${s.skins.length} / ${skins.length} owned · Seasonal rotation (UTC): winter Dec–Feb, spring Mar–May, summer Jun–Aug, autumn Sep–Nov.</p><div class="cards">${skins
    .map((k) => {
      const owned = s.skins.includes(k.id),
        available = k.season === null || season(now) === k.season;
      const price = k.price === null ? "" : currency(s, k.price * UNIT);
      return card(
        k.name,
        owned
          ? "Owned"
          : k.id === "midas"
            ? "Collect The Midas Touch"
            : k.id === "prestige"
              ? "Prestige 5 times"
              : !available
                ? "Returns in " +
                  ["winter", "spring", "summer", "autumn"][k.season]
                : price,
        button(
          "skin-" + k.id,
          s.equipped === k.id
            ? "Equipped"
            : owned
              ? "Equip"
              : !available
                ? "Out of season"
                : k.price === null
                  ? "Locked"
                  : "Buy & equip",
          s.equipped !== k.id &&
            (owned ||
              (available && k.price !== null && s.balance >= k.price * UNIT)),
        ),
        badge(k),
      );
    })
    .join("")}</div>`;
}
function prestigeView(s) {
  const cp = award(s),
    next = (s.awarded + 1n) ** 2n * 1000000n * UNIT;
  return `<h1>Prestige</h1><section class="panel"><h2>${cp} CP available on reset</h2><p>Generated this run: ${currency(s, s.run.earned)} / $1M. Next lifetime credit threshold: ${currency(s, next)}.</p><p class="sub">A reset spends your current balance, businesses and run upgrades. Keep lifetime records, achievements, skins, settings and permanent perks.</p>${button("prestige", "Review prestige", cp > 0n)}</section><h2 class="section-gap">Permanent perks · ${s.cp} CP</h2><div class="cards">${perks.map((p) => card(p.name, p.effect, button("perk-" + p.id, s.perks.includes(p.id) ? "Owned" : p.cp + " CP", !s.perks.includes(p.id) && s.cp >= p.cp))).join("")}</div>`;
}
const labels = {
  earned: "Generated income",
  manual: "Manual income",
  passive: "Live passive income",
  offline: "Offline income",
  event: "Opportunity income",
  opening: "Opening funds",
  spent: "Money spent",
  high: "Highest balance",
  clicks: "Manual clicks",
  bought: "Businesses purchased",
  upgrades: "Upgrades purchased",
  activeMs: "Active time",
  offlineMs: "Credited offline time",
  spawned: "Opportunities spawned",
  collected: "Collected",
  missed: "Missed",
  topMPC: "Highest unboosted MPC",
  topMPS: "Highest unboosted MPS",
  peakMPS: "Peak effective MPS",
  peakMPC: "Peak effective MPC",
};
function statistics(s, { session, started }) {
  const table = Object.entries(labels)
    .map(
      ([k, label]) =>
        `<tr><th scope="row">${label}</th>${[session, s.run, s.life].map((p) => "<td>" + (k.endsWith("Ms") ? duration(Number(p[k])) : ["clicks", "bought", "upgrades", "spawned", "collected", "missed"].includes(k) ? p[k].toString() : currency(s, p[k])) + "</td>").join("")}</tr>`,
    )
    .join("");
  const r = rates(s);
  return `<h1>Statistics</h1><section class="panel"><h2>Financial ledger</h2><p>Balance ${currency(s, s.balance)} · MPC ${currency(s, r.tap / UNIT)} · MPS ${currency(s, r.live / UNIT)}</p><p class="sub">First played ${new Date(s.first).toLocaleString()} · Last played ${new Date(s.stamp).toLocaleString()} · Session began ${new Date(started).toLocaleTimeString()}</p><div class="tablewrap"><table><thead><tr><th>Metric</th><th>Session</th><th>Run</th><th>Lifetime</th></tr></thead><tbody>${table}</tbody></table></div></section><div class="grid section-gap"><section class="panel"><h2>Portfolio</h2>${row(
    "Businesses owned",
    Object.values(s.owned).reduce((a, b) => a + b, 0),
    "",
  )}${row("Upgrades", s.upgrades.length + " purchased · " + upgrades.filter((u) => u.unlock(s)).length + " unlocked", "")}${row("Achievements", Object.keys(s.medals).length + " / " + medals.length + " · " + Math.floor((Object.keys(s.medals).length * 100) / medals.length) + "%", "")}${row("Coin collection", s.skins.length + " / " + skins.length + " · " + s.equipped + " equipped", "")}${row("Prestiges", s.resets + " resets · " + s.awarded + " CP earned · " + s.spentCP + " spent · " + s.cp + " available", "")}</section><section class="panel"><h2>Opportunity history</h2>${rewards.map((r) => row(r.name, r.weight / 100 + "% chance", s.rewards[r.id])).join("")}</section></div>`;
}
const settingLabels = {
  mute: "Master mute",
  masterVolume: "Master volume",
  music: "Background music",
  musicVolume: "Music volume",
  sfx: "Sound effects",
  sfxVolume: "Effects volume",
  motion: "Reduce motion",
  particles: "Click particles",
  format: "Number format",
  achievementAlerts: "Achievement notifications",
  eventAlerts: "Opportunity notifications",
  hints: "Progress hints",
  longWindow: "Double opportunity collection window",
  stationary: "Keep opportunities in a fixed position",
};
function settings(s) {
  return `<h1>Settings</h1><section class="panel settings"><h2>Preferences</h2>${Object.entries(
    settingLabels,
  )
    .map(([key, label]) => {
      const v = s.settings[key];
      const control =
        typeof v === "boolean"
          ? `<input type="checkbox" ${v ? "checked" : ""} data-setting="${key}">`
          : typeof v === "number"
            ? `<input type="range" min="0" max="100" value="${v}" data-setting="${key}">`
            : `<select data-setting="${key}">${["compact", "full", "scientific"].map((f) => "<option " + (f === v ? "selected" : "") + ">" + f + "</option>").join("")}</select>`;
      return '<label class="setting">' + label + control + "</label>";
    })
    .join(
      "",
    )}<h2 class="section-gap">Save data</h2><div class="actions">${["Save now", "Export", "Import", "Export pre-import backup", "Reset all progress"].map((a, i) => button(["save", "export", "import", "archive", "reset"][i], a)).join("")}</div></section>`;
}
export function eventView(s, now) {
  if (s.pending) {
    const fixed = s.settings.stationary || s.settings.motion;
    const placement = fixed
      ? "start"
      : (["start", "center", "end"][
          parseInt(s.pending.id.replaceAll("-", "").slice(0, 4), 16) % 3
        ] ?? "start");
    return `<div class="notice opportunity" style="text-align:${placement}"><strong>Golden Opportunity</strong> · ${Math.max(0, Math.ceil((s.pending.end - now) / 1000))}s ${button("collect-" + s.pending.id, "Collect opportunity")}</div>`;
  }
  if (s.buff) {
    const r = rewards.find((x) => x.id === s.buff.reward);
    return `<div class="notice ${r.id === "midas" ? "midas" : ""}"><strong>${r.name}</strong> · ${r.click > 1n ? "×" + r.click + " MPC " : ""}${r.passive > 1n ? "×" + r.passive + " MPS " : ""} · ${Math.max(0, Math.ceil((s.buff.end - now) / 1000))}s</div>`;
  }
  return "";
}
export const views = {
  game,
  achievements,
  statistics,
  skins: collection,
  prestige: prestigeView,
  settings,
};
export const recovery = () =>
  '<h1>Save recovery</h1><div class="actions">' +
  button("import", "Import backup") +
  button("export", "Export saved data") +
  button("reset", "Start new game") +
  "</div>";
export const offlineView = (x) =>
  `<div class="notice"><strong>Welcome back · +$${exact(x.amount)}</strong><p>Away ${duration(x.away)} · credited ${duration(x.ms)} at $${exact(x.rate / UNIT)}/sec${x.away > x.ms ? " · 24-hour cap" : ""}</p>${button("dismiss", "Dismiss")}</div>`;
