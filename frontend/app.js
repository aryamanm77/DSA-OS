const $ = (s, p = document) => p.querySelector(s),
  $$ = (s, p = document) => [...p.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const btn = (a, label, i = "", cls = "", disabled = false) =>
  `<button type="button" data-act="${a}" class="${cls}" ${disabled ? "disabled" : ""}>${i ? icon(i) : ""}${label}</button>`;
const tool = (a, i, title, off = false) =>
  `<button class="tool" data-act="${a}" title="${title}" aria-label="${title}" ${off ? "disabled" : ""}>${icon(i)}</button>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const dt = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const node = (id) => data.nodes.find((n) => n.id === +id);
let data,
  source,
  active = "",
  z = 20,
  notes = [],
  timer,
  prefs = JSON.parse(localStorage.getItem("dsa") || "{}");
const body = (app) => $("#w-" + app + " .body"),
  win = (app) => $("#w-" + app);
function apply() {
  document.body.classList.toggle("dark", !!prefs.dark);
  document.body.classList.toggle("still", !!prefs.still);
  $("#wall").className = prefs.wall || "bay";
  localStorage.setItem("dsa", JSON.stringify(prefs));
}
const avatar = () =>
  prefs.pic
    ? `<img class="avatar" alt="Profile" src="${esc(prefs.pic)}">`
    : `<div class="avatar">${icon("user-round", 47)}</div>`;
function notice(msg, app = "files") {
  notes.unshift({ msg, app });
  notes.length = Math.min(12, notes.length);
  const t = $("#toast");
  t.hidden = false;
  t.innerHTML =
    art(app, 38) +
    `<div><b>${app === "launch" ? "macOS" : icons[app]}</b><div>${esc(msg)}</div></div>`;
  clearTimeout(timer);
  timer = setTimeout(() => (t.hidden = true), 3000);
}
async function api(op, args = {}) {
  const r = await fetch("/api/" + op, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: icons[active] || "Finder", ...args }),
  });
  const reply = await r.json();
  if (reply.error) {
    if (op !== "events") Inspector.sync();
    throw Error(reply.error);
  }
  if (reply.operationId) Inspector.sync();
  return reply;
}
async function act(op, args = {}) {
  let r = await api(op, args);
  Inspector.acceptState(r);
  if (op === "reset") {
    folder = 3;
    past = [];
    future = [];
    clip = null;
    cwd = 3;
    selected = [];
    query = "";
    if (win("edit")) closeApp("edit", true);
  }
  if (!node(cwd)) cwd = 3;
  if (!node(folder)) folder = 3;
  refresh();
  return r;
}
function refresh() {
  renderDesk();
  for (const id of ["files", "history", "print", "bin", "settings"])
    if (win(id)) renderApp(id);
  if (win("term")) $("#ps").textContent = promptText();
  if (win("edit") && editor.id && !dirty()) {
    const f = node(editor.id);
    if (f) {
      editor.text = editor.base = f.text;
      renderApp("edit");
    } else {
      editor.id = 0;
      editor.recovered = true;
      renderApp("edit");
    }
  }
}
const dialog = $("#prompt");
function ask(title, html, label = "OK", danger = false) {
  return new Promise((resolve) => {
    dialog.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${html}<div class="row end">${btn("dismiss", "Cancel")}<button class="${danger ? "danger" : "primary"}" value="ok">${label}</button></div></form>`;
    dialog.returnValue = "";
    dialog.onclose = () =>
      resolve(
        dialog.returnValue === "ok"
          ? Object.fromEntries(new FormData($("form", dialog)))
          : null,
      );
    dialog.showModal();
    $("input", dialog)?.select();
  });
}
const field = (value = "", title = "Name") =>
  `<label>${title}<input name="name" required maxlength="80" value="${esc(value)}"></label>`;
const cover = $("#cover");
async function boot() {
  apply();
  try {
    const progress = (p) => ($("#track i").style.width = p + "%");
    progress("14");
    const bg = new Image();
    bg.src = "assets/bay.png";
    const info = fetch("/assets/source.json").then((x) => x.json());
    const initial = await api("init");
    data = initial.data;
    progress(46);
    await Promise.all([bg.decode(), document.fonts.load("500 18px Inter")]);
    progress(78);
    source = await info;
    Inspector.init(initial);
    if (!prefs.skip) await wait(720);
    progress(100);
    if (!prefs.skip) await wait(620);
    const replay = takeHelloRequest();
    if (!replay && prefs.ready && prefs.skip) login();
    else hello(replay);
  } catch (e) {
    cover.innerHTML = `<div>Could not start the desktop. ${esc(e.message)} ${btn("restart", "Retry")}</div>`;
  }
}
// Fragments stay in the browser, so this link works with the offline server.
function takeHelloRequest() {
  if (location.hash !== "#hello") return false;
  history.replaceState(null, "", location.pathname + location.search);
  return true;
}
window.addEventListener("hashchange", () => {
  if (!$("#boot") && !dialog.open && takeHelloRequest()) hello(true);
});

const helloStroke =
  "M16 160C64 136 115 70 115 34C115 8 85 8 79 35C71 64 66 135 57 181C63 139 78 97 106 97C155 97 89 182 144 182C188 182 229 146 229 115C229 83 178 82 178 139C178 206 277 199 331 63C355 1 307 -7 293 66C286 103 267 182 323 182C369 182 421 96 428 45C434 -8 383 7 378 110C376 151 378 182 407 182C448 182 455 129 462 117C476 87 531 83 531 134C531 187 459 203 459 147C459 110 488 78 532 106C552 119 567 115 578 95";
function hello(replay = false) {
  const desktop = $("#desktop");
  $("#popup").hidden = true;
  $("#spotlight")?.remove();
  desktop.inert = true;
  cover.hidden = false;
  cover.className = "greeting";
  cover.innerHTML =
    '<div id="script" data-act="setup" aria-label="Continue" role="button" tabindex="0"></div>';
  const page = $("#script");
  page.dataset.word = "hello";
  page.innerHTML = `<svg role="img" aria-label="hello" viewBox="0 0 594 200" width="594" height="200" style="--factor:1">
    <path pathLength="1" d="${helloStroke}"/>
  </svg>`;
  const advance = () => {
    if (page.isConnected) finishHello();
  };
  if (prefs.still && !replay) {
    setTimeout(advance, 2600);
    return;
  }
  const svg = page.firstElementChild;
  svg.firstElementChild.animate(
    [{ strokeDashoffset: 1.03 }, { strokeDashoffset: 0 }],
    { duration: 2400, delay: 290, fill: "both", easing: "cubic-bezier(.22,.13,.70,.93)" },
  );
  svg.animate(
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.87 },
      { opacity: 0 },
    ],
    { duration: 4786, fill: "both" },
  ).onfinish = advance;
}
function finishHello() {
  const desktop = $("#desktop");
  desktop.inert = false;
  if (!desktop.hidden) {
    cover.hidden = true;
    cover.replaceChildren();
    return;
  }
  login(!prefs.ready);
}
function login(setup = false) {
  cover.hidden = false;
  cover.className = setup ? "login" : "login lock";
  cover.innerHTML = `<form id="welcome">${avatar()}<h1>${setup ? "Welcome, " : ""}${esc(data.user)}</h1>${setup ? `<label class="photo">Change photo<input hidden type="file" accept="image/*" id="photo"></label><input id="username" aria-label="Name" required maxlength="80" value="${esc(data.user)}"><div class="choices">${appearance()}</div>` : ""}<button class="enter">Continue ${icon("arrow-right")}</button>${setup ? "" : `<div class="lockActions">${btn("editProfile", "Edit profile", "", "quiet")}</div>`} </form>`;
  if (!setup) {
    cover.insertAdjacentHTML("afterbegin", '<div id="locktime"></div>');
    updateLock();
  }
  $("#welcome").onsubmit = async (e) => {
    e.preventDefault();
    try {
      if (setup)
        data = (await api("profile", { name: $("#username").value.trim() }))
          .data;
      prefs.ready = true;
      apply();
      enter();
    } catch (err) {
      notice(err.message, "settings");
    }
  };
}
function appearance() {
  return ["Light", "Dark"]
    .map(
      (s, i) =>
        `<button type="button" class="${!!prefs.dark === !!i ? "chosen" : ""}" data-act="theme:${i}">${icon(i ? "moon" : "sun")} ${s}</button>`,
    )
    .join("");
}
function enter() {
  cover.hidden = true;
  $("#desktop").hidden = false;
  renderDesk();
  clock();
  notice("Welcome, " + data.user + ". Your desktop is ready.", "files");
}
function updateLock() {
  const el = $("#locktime");
  if (!el) return;
  const now = new Date();
  el.innerHTML =
    now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }) +
    "<strong>" +
    now
      .toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .replace(/\s?[AP]M$/, "") +
    "</strong>";
}
function clock() {
  updateLock();
  if (!$("#date")) return;
  const d = new Date();
  $("#date").textContent =
    d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) +
    "   " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
setInterval(clock, 10000);
const desktopIconPositions = new Map();
function placeDesktopIcon(button, x, y) {
  const bounds = button.parentElement.getBoundingClientRect();
  const rect = button.getBoundingClientRect();
  const left = rect.left - (parseFloat(button.style.left) || 0);
  const top = rect.top - (parseFloat(button.style.top) || 0);
  const position = [
    Math.max(bounds.left - left, Math.min(x, bounds.right - left - rect.width)),
    Math.max(bounds.top - top, Math.min(y, bounds.bottom - top - rect.height)),
  ];
  [button.style.left, button.style.top] = position.map((value) => value + "px");
  return position;
}
function enableDesktopIconDrag(button) {
  const id = button.dataset.desktop;
  if (desktopIconPositions.has(id)) {
    placeDesktopIcon(button, ...desktopIconPositions.get(id));
  }
  let drag;
  let moved = false;
  button.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: parseFloat(button.style.left) || 0,
      top: parseFloat(button.style.top) || 0,
    };
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    desktopIconPositions.set(id, placeDesktopIcon(button, drag.left + dx, drag.top + dy));
  };
  button.onlostpointercapture = () => { drag = undefined; };
  button.ondragstart = (event) => event.preventDefault();
  button.addEventListener("click", (event) => {
    if (!moved || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  });
}
function renderDesk() {
  $("#bar").innerHTML =
    btn("system", logo) +
    btn("menu:Application", icons[active] || "Finder", "", "brand") +
    ["File", "Edit", "View", "Go", "Window", "Help"]
      .map((s) => btn("menu:" + s, s, "", "optional"))
      .join("") +
    `<div class="grow"></div>${btn("user", avatar() + esc(data.user), "", "profile")}${tool("spotlight", "search", "Spotlight Search")}${btn("controls", '<svg viewBox="0 0 22 20" width="19" height="18" aria-label="Control Center"><path fill="currentColor" fill-rule="evenodd" d="M5 1H17A4 4 0 0 1 17 9H5A4 4 0 0 1 5 1M5 2.5A2.5 2.5 0 1 0 5 7.5A2.5 2.5 0 1 0 5 2.5M5 11H17A4 4 0 0 1 17 19H5A4 4 0 0 1 5 11M17 12.5A2.5 2.5 0 1 0 17 17.5A2.5 2.5 0 1 0 17 12.5"/></svg>')}<button id="date" data-act="notifications" title="Notification Center"></button>`;
  clock();
  $("#space").innerHTML = [
    node(5),
    node(9),
    ...data.nodes.filter((n) => n.parent === 4),
  ]
    .map(
      (n) =>
        `<button data-act="open:${n.id}" data-desktop="${n.id}">${fileArt(n, 61)}<span>${esc(n.name)}</span></button>`,
    )
    .join("");
  $$("#space [data-desktop]").forEach(enableDesktopIconDrag);
  $("#dock").innerHTML = dockItems()
    .map(
      (a) =>
        `${a === "bin" ? "<i></i>" : ""}<button data-act="app:${a}" class="${win(a) || a === "files" ? "running" : ""}" aria-label="${icons[a]}" data-name="${icons[a]}">${art(a)}</button>`,
    )
    .join("");
}
// Spotlight uses the same C name search as Finder. The local filter is
// only for installed app shortcuts, which are part of the interface.
function spotlight() {
  const prev = $("#spotlight");
  if (prev) {
    prev.remove();
    return;
  }
  $("#launcher").hidden = true;
  const panel = document.createElement("section");
  panel.id = "spotlight";
  panel.innerHTML =
    '<div class="row">' +
    icon("search", 25) +
    '<input type="search" aria-label="Spotlight Search" placeholder="Spotlight Search" maxlength="80" autocomplete="off"></div><div id="results"></div>';
  document.body.append(panel);
  const input = $("input", panel),
    results = $("#results", panel);
  let generation = 0,
    selectedIndex = 0;
  input.focus();
  input.oninput = async () => {
    const q = input.value.trim(),
      current = ++generation;
    results.innerHTML = "";
    if (!q) return;
    const apps = Object.keys(icons).filter((k) =>
      icons[k].toLowerCase().includes(q.toLowerCase()),
    );
    try {
      const r = await api("search", { parent: 1, key: q, source: "Spotlight" });
      if (current !== generation || !panel.isConnected) return;
      results.innerHTML =
        apps.map(appLink).join("") +
        r.hits
          .slice(0, 12)
          .map(node)
          .filter(Boolean)
          .map((n) =>
            btn(
              "open:" + n.id,
              fileArt(n, 29) +
                "<span>" +
                esc(n.name) +
                "<small>" +
                esc(n.path) +
                "</small></span>",
            ),
          )
          .join("");
      if (!results.children.length) results.innerHTML = "<p>No results</p>";
      selectedIndex = 0;
      $("button", results)?.classList.add("chosen");
    } catch (e) {
      results.textContent = e.message;
    }
  };
  input.onkeydown = (e) => {
    const buttons = $$("button", results);
    if (!buttons.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      buttons[selectedIndex].click();
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    buttons[selectedIndex].classList.remove("chosen");
    selectedIndex =
      (selectedIndex + buttons.length + (e.key === "ArrowDown" ? 1 : -1)) %
      buttons.length;
    buttons[selectedIndex].classList.add("chosen");
    buttons[selectedIndex].scrollIntoView({ block: "nearest" });
  };
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-act]")) panel.remove();
  });
}
function launcher() {
  const l = $("#launcher");
  l.hidden = !l.hidden;
  if (l.hidden) return;
  l.innerHTML = `<div class="searchbox">${icon("search")}<input type="search" id="appsearch" placeholder="Search applications"></div><div class="launchgrid">${Object.keys(
    icons,
  )
    .filter((a) => a !== "launch")
    .map((a) => btn("app:" + a, art(a, 74) + icons[a]))
    .join(
      "",
    )}</div><div class="galleryTitle">Mac icon library · Choose artwork for a folder</div><div class="launchgrid library">${iconGallery()}</div>`;
  l.scrollTop = 0;
  let input = $("#appsearch");
  input.focus();
  input.oninput = () =>
    $$("button", l).forEach(
      (b) =>
        (b.hidden = !b.textContent
          .toLowerCase()
          .includes(input.value.toLowerCase())),
    );
  input.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("button:not([hidden])", l)?.click();
    }
  };
}
function focusApp(a) {
  if (win(active)) win(active).classList.remove("focused");
  active = a;
  if (a) {
    const w = win(a);
    w.hidden = false;
    w.style.zIndex = ++z;
    w.classList.add("focused");
  }
  $(".brand").textContent = icons[a] || "Finder";
  if (a === "term") $("#command")?.focus();
}
function topVisible() {
  let best = null;
  for (let w of $$(".window:not([hidden])"))
    if (+w.style.zIndex > +(best?.style.zIndex || 0)) best = w;
  focusApp(best?.dataset.app || "");
}
function closeApp(a, force = false) {
  if (!win(a)) return;
  if (!force && a === "edit" && dirty() && !confirm("Discard unsaved changes?"))
    return;
  leaveSplitFor(win(a));
  if (a === "inspector") Inspector.close();
  if (win(a).dispose) win(a).dispose();
  win(a).remove();
  if (a === "edit") editor = freshEditor();
  topVisible();
  renderDesk();
}
function launch(a) {
  if (a === "launch") return launcher();
  if (!icons[a]) return;
  $("#launcher").hidden = true;
  $("#toast").hidden = true;
  if (win(a)) {
    focusApp(a);
    return;
  }
  const w = document.createElement("section");
  w.className = "window";
  w.id = "w-" + a;
  w.dataset.app = a;
  let [width, height] = {
    inspector: [1020, 655],
    calendar: [620, 510],
    photos: [790, 558],
    music: [610, 360],
    calculator: [336, 465],
    files: [902, 548],
    term: [700, 432],
    settings: [700, 570],
    edit: [680, 490],
    history: [760, 495],
  }[a] || [795, 520];
  const off = ($$(".window").length % 4) * 22;
  Object.assign(w.style, {
    width: width + "px",
    height: height + "px",
    left: Math.max(5, (innerWidth - width) / 2 + off) + "px",
    top: Math.max(36, (innerHeight - height - 54) / 2 + off) + "px",
  });
  w.innerHTML = `<div class="titlebar"><div class="lights">${["Close", "Minimize", "Maximize"].map((s, i) => `<button aria-label="${s}" title="${s}" data-act="${["close", "min", "max"][i]}:${a}">${["×", "−", "+"][i]}</button>`).join("")}</div><strong>${icons[a]}</strong>${tool("full:" + a, "maximize", "Full screen")}</div><div class="body"></div><div class="grip"></div>`;
  $("#windows").append(w);
  clamp(w);
  w.onpointerdown = () => {
    if (active !== a) focusApp(a);
  };
  $(".titlebar", w).ondblclick = (e) => {
    if (!e.target.closest("button")) maximize(a);
  };
  for (let h of [$(".titlebar", w), $(".grip", w)])
    h.onpointerdown = (e) => {
      if (
        !e.isPrimary || e.button !== 0 ||
        e.target.closest("button") ||
        w.matches(".max,.full")
      )
        return;
      let x = e.clientX,
        y = e.clientY,
        r = w.getBoundingClientRect();
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      h.onpointermove = (ev) => {
        let dx = ev.clientX - x,
          dy = ev.clientY - y;
        if (w.matches("[data-split]")) {
          if (Math.hypot(dx, dy) < 5) return;
          exitSplitScreen();
          r = w.getBoundingClientRect();
        }
        if (h.matches(".grip")) {
          w.style.width = Math.min(innerWidth - r.x, r.width + dx) + "px";
          w.style.height =
            Math.min(innerHeight - r.y - 5, r.height + dy) + "px";
        } else {
          if (innerWidth <= 720 && !w.classList.contains("positioned")) {
            if (Math.hypot(dx, dy) < 5) return;
            w.style.width = Math.round(r.width * 0.86) + "px";
            w.style.height = Math.round(r.height * 0.82) + "px";
            w.classList.add("positioned");
          }
          w.style.left = r.left + dx + "px";
          w.style.top = r.top + dy + "px";
          clamp(w);
        }
      };
      h.onlostpointercapture = () => (h.onpointermove = null);
    };
  renderApp(a);
  focusApp(a);
  renderDesk();
}
function clamp(w) {
  if (w.matches(".max,.full,[data-split]") ||
      (innerWidth <= 720 && !w.classList.contains("positioned"))) return;
  w.style.left =
    Math.max(0, Math.min(w.offsetLeft, innerWidth - w.offsetWidth)) + "px";
  w.style.top =
    Math.max(33, Math.min(w.offsetTop, innerHeight - w.offsetHeight - 6)) +
    "px";
}
window.addEventListener("resize", () => $$(".window").forEach(clamp));
function maximize(a) {
  leaveSplitFor(win(a));
  win(a).classList.remove("full");
  win(a).classList.toggle("max");
  clamp(win(a));
}
function popup(content, x = 8, y = 35) {
  let p = $("#popup");
  p.innerHTML = content;
  p.hidden = false;
  p.style.left =
    Math.max(5, Math.min(x, innerWidth - p.offsetWidth - 5)) + "px";
  p.style.top =
    Math.max(5, Math.min(y, innerHeight - p.offsetHeight - 5)) + "px";
}
function exitSplitScreen() {
  for (const w of $$(".window[data-split]")) {
    delete w.dataset.split;
    clamp(w);
  }
}
function leaveSplitFor(w) {
  if (w?.hasAttribute("data-split")) exitSplitScreen();
}
function splitCandidates() {
  return $$(".window:not([hidden])")
    .sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex));
}
function splitScreen(x) {
  const [first, ...others] = splitCandidates();
  if (!others.length) return;
  if (others.length === 1) {
    splitWith(first.dataset.app, others[0].dataset.app);
    return;
  }
  popup(
    others.map((w) => btn(
      "splitWith:" + first.dataset.app + ":" + w.dataset.app,
      "Split with " + esc(icons[w.dataset.app]),
      "columns-2",
    )).join(""),
    x,
  );
}
function splitWith(first, second) {
  const pair = [win(first), win(second)];
  if (pair.some((w) => !w || w.hidden)) return;
  exitSplitScreen();
  for (const [index, w] of pair.entries()) {
    w.classList.remove("max", "full");
    w.dataset.split = index === 0 ? "first" : "second";
    focusApp(w.dataset.app);
  }
  focusApp(first);
}
const sep = "<hr>";
const appLink = (a) => btn("app:" + a, art(a, 22) + icons[a]);
function menu(a, x) {
  const choices = {
    system:
      btn("about", "About This Mac") +
      sep +
      btn("app:settings", "System Settings…") +
      btn("launch", "Applications…") +
      sep +
      btn("restart", "Restart…") +
      btn("logout", "Log Out " + esc(data.user) + "…"),
    user:
      btn("app:settings", "Edit profile", "user-round") +
      btn("logout", "Log Out", "log-out"),
    controls: `<b>Control Center</b><div class="choices">${appearance()}</div>${btn("motion", prefs.still ? "Enable animations" : "Reduce motion", "sparkles")}${btn("fullscreen", "Browser full screen", "maximize")}${appLink("settings")}`,
    notifications:
      "<b>Notification Center</b>" +
      notes.map((n) => `<p>${esc(n.msg)}</p>`).join("") +
      (notes.length
        ? btn("clearNotes", "Clear notifications", "x")
        : "<p>No notifications</p>"),
    Application:
      appLink(active || "files") +
      sep +
      (active
        ? btn("min:" + active, "Hide " + icons[active]) +
          btn("close:" + active, "Close Window")
        : btn("go:3", "New Finder Window")) +
      sep +
      btn("about", "About This Mac"),
    Go:
      btn("go:3", "Home", "house") +
      btn("go:4", "Desktop", "monitor") +
      btn("go:5", "Documents", "file-text") +
      btn("go:6", "Downloads", "arrow-down-circle") +
      btn("go:9", "Projects", "folder") +
      sep +
      btn("launch", "Applications", "layout-grid") +
      btn("spotlight", "Spotlight", "search"),
    File:
      btn("new:1", "New Folder", "folder-plus") +
      btn("new:0", "New File", "file-plus") +
      sep +
      appLink("files") +
      appLink("print"),
    Edit:
      btn("undo", "Undo", "undo-2", "", !data.undo.length) +
      btn("redo", "Redo", "redo-2", "", !data.redo.length) +
      sep +
      appLink("history"),
    View:
      btn("launch", "Applications", "layout-grid") +
      btn("fullscreen", "Browser full screen", "maximize") +
      btn(
        "theme:" + (prefs.dark ? 0 : 1),
        prefs.dark ? "Light appearance" : "Dark appearance",
        "sun",
      ),
    Help:
      appLink("inspector") +
      btn("keys", "Keyboard shortcuts", "keyboard") +
      btn("about", "About This Mac"),
    Window:
      btn("splitScreen", "Split Screen…", "columns-2", "", splitCandidates().length < 2) +
      ($(".window[data-split]") ? btn("exitSplitScreen", "Exit Split Screen", "maximize") : "") +
      btn("tilePair", "Tile Finder and Inspector", "columns-2") +
      sep +
      $$(".window")
        .map((w) => appLink(w.dataset.app))
        .join("") +
      sep +
      btn("hideAll", "Show Desktop", "monitor"),
  };
  popup(choices[a], x);
}
function safeExit() {
  return (
    !(win("edit") && dirty()) || confirm("Discard unsaved edits and leave?")
  );
}
const actions = {
  setup: finishHello,
  editProfile: () => login(true),
  app: launch,
  launch: launcher,
  spotlight,
  menu: (a, _, b) => menu(a, b.offsetLeft),
  restart: () => {
    if (safeExit()) {
      editor = freshEditor();
      location.reload();
    }
  },
  logout: () => {
    if (safeExit()) {
      $$(".window").forEach((w) => closeApp(w.dataset.app, true));
      $("#desktop").hidden = true;
      login();
    }
  },
  close: closeApp,
  min: (a) => {
    leaveSplitFor(win(a));
    win(a).hidden = true;
    topVisible();
  },
  max: maximize,
  full: (a) => {
    leaveSplitFor(win(a));
    win(a).classList.toggle("full");
  },
  splitScreen: (_, __, b) => splitScreen(parseFloat($("#popup").style.left) || 8),
  splitWith,
  exitSplitScreen,
  theme: (i) => {
    prefs.dark = !!+i;
    apply();
    $$(".choices").forEach((c) => (c.innerHTML = appearance()));
  },
  motion: () => {
    prefs.still = !prefs.still;
    apply();
    if (win("settings")) renderApp("settings");
  },
  fullscreen: () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen(),
  hideAll: () => {
    exitSplitScreen();
    $$(".window").forEach((w) => (w.hidden = true));
    topVisible();
  },
  clearNotes: () => (notes = []),
  keys: () =>
    ask(
      "Keyboard shortcuts",
      "<p>Alt + Space &nbsp; Applications</p><p>Ctrl + Z / Shift + Ctrl + Z &nbsp; Undo / Redo</p><p>Ctrl + S &nbsp; Save text</p><p>Finder &nbsp; Ctrl + C, X, V, A, F · F2 · Delete</p><p>Esc &nbsp; Exit full screen or dismiss menus</p>",
      "Done",
    ),
  dismiss: () => dialog.close(),
};
for (const id of ["system", "user", "controls", "notifications"])
  actions[id] = (_, __, b) => menu(id, b.offsetLeft);
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#popup")) $("#popup").hidden = true;
  if (!e.target.closest("#spotlight,[data-act=spotlight]"))
    $("#spotlight")?.remove();
});
document.addEventListener("click", async (e) => {
  let b = e.target.closest("[data-act]");
  if (!b) {
    if (e.target === $("#launcher")) launcher();
    return;
  }
  e.preventDefault();
  if (b.closest("#popup")) $("#popup").hidden = true;
  const [a, arg, extra] = b.dataset.act.split(":");
  try {
    if (a === "tilePair") exitSplitScreen();
    await actions[a](arg, extra, b, e);
  } catch (err) {
    notice(err.message, active || "launch");
  }
});
document.addEventListener("contextmenu", (e) => {
  if (!$("#cover").hidden || dialog.open) return;
  e.preventDefault();
  if (e.target.closest("textarea,input")) return;
  const f = e.target.closest("[data-desktop]");
  if (f) {
    selected = [+f.dataset.desktop];
    return fileMenu(e.clientX, e.clientY, true);
  }
  if (e.target.closest(".window,#dock,#bar")) return;
  popup(
    btn("new:1:4", "New Folder", "folder-plus") +
      btn("new:0:4", "New File", "file-plus") +
      btn("app:settings", "Change Wallpaper", "image") +
      appLink("inspector"),
    e.clientX,
    e.clientY,
  );
});
document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  if (!cover.hidden) {
    if (
      cover.classList.contains("greeting") &&
      !e.repeat &&
      (e.key === "Enter" ||
        e.key === " " ||
        (e.key === "Escape" && !$("#desktop").hidden))
    ) {
      e.preventDefault();
      finishHello();
    }
    return;
  }
  const k = e.key.toLowerCase(),
    ctrl = e.ctrlKey || e.metaKey;
  if (k === "escape") {
    $("#popup").hidden = true;
    $("#launcher").hidden = true;
    $("#spotlight")?.remove();
    win(active)?.classList.remove("full");
  }
  if (e.metaKey && k === " ") {
    e.preventDefault();
    spotlight();
    return;
  }
  if (e.altKey && k === " ") {
    e.preventDefault();
    launcher();
    return;
  }
  if (active === "edit" && ctrl && k === "s") {
    e.preventDefault();
    $('#w-edit [data-act="save"]').click();
    return;
  }
  if (e.target.closest("input,textarea,select")) return;
  let a =
    ctrl && k === "z"
      ? e.shiftKey
        ? "redo"
        : "undo"
      : ctrl && k === "y"
        ? "redo"
        : "";
  if (active === "files")
    a =
      a ||
      (ctrl
        ? { c: "copy", x: "cut", v: "paste", a: "all", f: "focusSearch" }[k]
        : { f2: "rename", delete: "delete", enter: "openSelected" }[k]);
  if (a) {
    e.preventDefault();
    Promise.resolve()
      .then(() => actions[a]())
      .catch((err) => notice(err.message));
  }
});
window.addEventListener("beforeunload", (e) => {
  if (win("edit") && dirty()) {
    e.preventDefault();
    e.returnValue = "";
  }
});
window.addEventListener("DOMContentLoaded", boot);
