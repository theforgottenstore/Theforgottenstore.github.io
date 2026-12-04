// The Forgotten Store: shared page behaviour (mobile menu, store catalog, Buy panel, compare table, live server log).

// When a shop site (Payhip, Gumroad, Ko-fi) is set up, paste each Bulwark version's link here and Buy goes straight to it.
// Store items have their own "buy" link in products.json.
const CHECKOUT = { Lite: "", Advanced: "", FULL: "" };
const PRICES = { Lite: 7, Advanced: 15, FULL: 20 };
const DISCORD = "https://discord.gg/NStajb68W5";
const CATEGORIES = {
  roblox: { name: "3D models for Roblox", short: "Roblox models", color: "#3fbf8f" },
  unreal: { name: "Unreal Engine assets", short: "Unreal Engine", color: "#5b97ea" },
  scripts: { name: "Scripts and systems", short: "Scripts", color: "#e3aa3d" },
  ui: { name: "UI kits", short: "UI", color: "#4fc4d9" },
  vfx: { name: "VFX and animations", short: "VFX", color: "#ef6b5b" },
  maps: { name: "Maps and builds", short: "Maps", color: "#8fbf3f" },
  other: { name: "Other", short: "Other", color: "#b28be8" },
};

// the store must never run inside someone else's page (a fake site showing ours with its own buttons on top)
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch { document.documentElement.hidden = true; } }

// only real https links may be followed: a "javascript:" link in the store list would run code on the buyer's page
const safeLink = u => { try { const x = new URL(String(u || "")); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = n => (Number(n) > 0 ? `$${Number(n) % 1 ? Number(n).toFixed(2) : Number(n)}` : "Free");

// mobile menu
const menuBtn = document.querySelector(".menu-btn");
const mobileNav = document.querySelector(".mobile-nav");
if (menuBtn && mobileNav) {
  menuBtn.addEventListener("click", () => {
    const open = mobileNav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  mobileNav.addEventListener("click", e => {
    if (e.target.closest("a")) { mobileNav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });
}

// Buy panel: any item without its own checkout link is bought through the Discord
const overlay = document.getElementById("buy");
let openBuy = () => {};
if (overlay) {
  const buyText = document.getElementById("buyText");
  const copyBtn = document.getElementById("copyBtn");
  let lastFocus = null;
  const close = () => { overlay.hidden = true; if (lastFocus) lastFocus.focus(); };
  openBuy = (name, price, link, from) => {
    link = safeLink(link);
    if (link) { window.location.href = link; return; }
    lastFocus = from || null;
    document.getElementById("buyTitle").textContent = `Buy ${name} (${money(price)})`;
    buyText.textContent = `Hi! I'd like to buy ${name} (${money(price)}).`;
    copyBtn.textContent = "Copy";
    overlay.hidden = false;
    copyBtn.focus();
  };
  copyBtn.addEventListener("click", () => {
    const fallback = () => {
      const r = document.createRange(); r.selectNodeContents(buyText);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      copyBtn.textContent = "Selected: press Ctrl+C";
    };
    try { navigator.clipboard.writeText(buyText.textContent).then(() => { copyBtn.textContent = "Copied"; }, fallback); } catch { fallback(); }
  });
  document.getElementById("closeBuy").addEventListener("click", close);
  overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !overlay.hidden) close(); });
}
document.querySelectorAll("[data-buy]").forEach(btn => btn.addEventListener("click", () => {
  const tier = btn.dataset.buy;
  openBuy(`Bulwark ${tier}`, PRICES[tier], CHECKOUT[tier], btn);
}));

// store catalog (products.json): a few newest items on the home page, everything with category tabs on store.html
function placeholder(cat) {
  const c = (CATEGORIES[cat] || CATEGORIES.other).color;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 100'><rect width='160' height='100' fill='#10141b'/><g fill='none' stroke='${c}' stroke-width='2' opacity='.85'><path d='M80 22 108 38v32L80 86 52 70V38z'/><path d='M52 38l28 16 28-16M80 54v32'/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
function card(p) {
  const cat = CATEGORIES[p.category] || CATEGORIES.other;
  const img = p.image ? esc(p.image) : placeholder(p.category);
  const tags = (Array.isArray(p.tags) ? p.tags : []).slice(0, 3).map(t => `<span>${esc(t)}</span>`).join("");
  return `<article class="item">
    <div class="thumb"><img src="${img}" alt="${esc(p.name)}" loading="lazy">${p.new ? '<span class="new">New</span>' : ""}</div>
    <div class="body">
      <div class="cat" style="color:${cat.color}">${esc(cat.short)}</div>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.description)}</p>
      <div class="tags">${tags}</div>
      <div class="buyrow"><b>${money(p.price)}</b><button class="btn" type="button" data-item="${esc(p.id)}">Buy</button></div>
    </div>
  </article>`;
}
async function loadProducts() {
  try {
    const res = await fetch("products.json", { cache: "no-store" });
    const list = await res.json();
    return Array.isArray(list) ? list.filter(p => p && p.name) : [];
  } catch { return []; }
}
function wireItems(root, list) {
  root.addEventListener("click", e => {
    const btn = e.target.closest("[data-item]");
    if (!btn) return;
    const p = list.find(x => x.id === btn.dataset.item);
    if (p) openBuy(p.name, p.price, p.buy, btn);
  });
}
const latest = document.getElementById("latest");
const catalog = document.getElementById("catalog");
if (latest || catalog) {
  loadProducts().then(list => {
    if (latest) {
      const newest = list.slice(0, 4);
      latest.innerHTML = newest.length ? newest.map(card).join("") : '<p class="empty">New items are on the way.</p>';
      wireItems(latest, list);
    }
    if (catalog) {
      const tabs = document.getElementById("tabs");
      const render = cat => {
        const shown = cat === "all" ? list : list.filter(p => p.category === cat);
        catalog.innerHTML = shown.length ? shown.map(card).join("")
          : `<p class="empty">Nothing in ${esc((CATEGORIES[cat] || {}).name || "this section")} yet. New items are posted in the Discord first.</p>`;
        tabs.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
      };
      const counts = c => (c === "all" ? list.length : list.filter(p => p.category === c).length);
      tabs.innerHTML = ["all", ...Object.keys(CATEGORIES)].map(c =>
        `<button type="button" data-cat="${c}">${c === "all" ? "Everything" : esc(CATEGORIES[c].name)} <span>${counts(c)}</span></button>`).join("");
      tabs.addEventListener("click", e => {
        const b = e.target.closest("button");
        if (b) { history.replaceState(null, "", b.dataset.cat === "all" ? location.pathname : `#${b.dataset.cat}`); render(b.dataset.cat); }
      });
      const start = location.hash.slice(1);
      render(CATEGORIES[start] ? start : "all");
      wireItems(catalog, list);
    }
  });
}

// compare table
const compare = document.getElementById("compare");
if (compare) {
  const ROWS = [
    ["Speed on the ground", 1, 1, 1], ["Noclip (walking through walls)", 1, 1, 1], ["Speed while jumping", 0, 1, 1],
    ["Fly", 0, 1, 1], ["Teleport (across the map or straight up)", 0, 1, 1], ["Deleted character parts (god mode)", 0, 1, 1],
    ["Flags, strikes and timed bans (saved)", 0, 1, 1],
    ["Safe Mode", 0, 1, 1], ["Admin chat commands", 0, 1, 1], ["Remote spam limiter", 0, 0, 1],
    ["Broken values sent to remotes (NaN, giant tables)", 0, 0, 1],
    ["Honeypot remotes", 0, 0, 1], ["Money Watch", 0, 0, 1], ["Combat, Obby, Racing and Simulator packs", 0, 0, 1],
    ["In-game admin panel (F7)", 0, 0, 1], ["Permanent and alt-account bans (optional)", 0, 0, 1], ["Every new version first", 0, 0, 1],
  ];
  compare.innerHTML = ROWS.map(([name, ...t]) =>
    `<tr><td>${name}</td>${t.map(v => `<td class="c ${v ? "yes" : "no"}">${v ? "✓" : "–"}</td>`).join("")}</tr>`).join("");
}

// the live server log in the hero: example lines, one every 1.6 s
const log = document.getElementById("log");
if (log) {
  const names = ["speedy_kid", "wall_walker", "skybound99", "free_cash", "noobmaster", "dash_lord", "tp_wizard", "coin_bot"];
  const events = [
    n => [`@${n} speed: ${60 + Math.floor(Math.random() * 40)} studs/s on foot (limit 27)`, "k"],
    n => [`@${n} noclip: walked through a wall`, "k"],
    n => [`@${n} fly: 4.2 s in the air without falling`, "k"],
    n => [`@${n} teleport: jumped 318 studs in 0.5 s`, "k"],
    n => [`@${n} honeypot: fired the fake remote GiveCash`, "bad"],
    n => [`@${n} STRIKE 1 (a warning)`, "bad"],
    () => [`✓ ${10 + Math.floor(Math.random() * 14)} other players: nothing flagged`, "ok"],
  ];
  const clock = () => new Date().toTimeString().slice(0, 8);
  const add = () => {
    const n = names[Math.floor(Math.random() * names.length)];
    const [text, cls] = events[Math.floor(Math.random() * events.length)](n);
    const line = document.createElement("div");
    line.innerHTML = `<span class="t">${clock()}</span><span class="${cls}"></span>`;
    line.lastChild.textContent = text;
    log.appendChild(line);
    while (log.children.length > 12) log.firstElementChild.remove();
  };
  for (let i = 0; i < 9; i++) add(); // full at rest, before any animation
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(add, 1600);
}
