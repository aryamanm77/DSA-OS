let folder = 3,
  past = [],
  future = [],
  selected = [],
  clip = null,
  query = "",
  sortKey = "name",
  listMode = false,
  listRun = 0;
let editor = freshEditor(),
  cwd = 3,
  lines = [],
  commands = [],
  cursor = 0,
  config = "Profile",
  choice = 0;
function freshEditor() {
  return { id: 0, text: "", base: "", recovered: false };
}
function dirty() {
  return editor.recovered || editor.base !== editor.text;
}
const empty = (msg, i = "folder-open") =>
  `<div class="empty">${icon(i, 45)}<strong>${msg}</strong></div>`;
const pill = (s) => `<small class="pill">${s}</small>`;
const options = (items, value) =>
  items
    .map(
      ([k, s]) =>
        `<option value="${k}" ${k == value ? "selected" : ""}>${esc(s)}</option>`,
    )
    .join("");
const folders = (id = 3) =>
  options(
    data.nodes.filter((x) => x.dir && x.id >= 3).map((n) => [n.id, n.path]),
    id,
  );
const files = (id) =>
  options(
    data.nodes.filter((x) => !x.dir).map((n) => [n.id, n.path]),
    id,
  );
const keys = (k) =>
  options(
    [
      ["name", "Name"],
      ["size", "Size"],
      ["date", "Created"],
    ],
    k,
  );
function renderApp(a) {
  const el = body(a);
  if (!el) return;
  const old = el.scrollTop;
  if (a === "files") return explorer().catch((err) => notice(err.message));
  if (a === "edit") return editView(el);
  if (a === "term") return terminalView(el);
  if (a === "inspector") return Inspector.mount(el);
  if (accessories[a]) return accessories[a](el);
  el.innerHTML = {
    history: historyView,
    bin: binView,
    print: printView,
    settings: settingsView,
  }[a]();
  el.scrollTop = old;
}
function navigate(id, remember = true) {
  if (!node(id)?.dir) id = 3;
  if (remember && id !== folder) {
    past.push(folder);
    future = [];
  }
  folder = id;
  api("open", { parent: id, source: "Finder" }).catch((e) => notice(e.message));
  query = "";
  selected = [];
  if (!win("files")) launch("files");
  else {
    focusApp("files");
    renderApp("files");
  }
}
async function explorer() {
  let el = body("files"),
    ticket = ++listRun,
    old = $(".records", el)?.scrollTop || 0;
  let dir = node(folder);
  const r = await api(query ? "viewSearch" : "list", {
    parent: folder,
    key: query || sortKey,
  });
  if (ticket !== listRun || !el.isConnected) return;
  let items = (query ? r.hits.filter((i) => i !== folder) : r.order)
    .map(node)
    .filter(Boolean);
  selected = selected.filter((id) => items.some((n) => n.id === id));
  const side = [3, 4, 5, 6, 7, 8, 9];
  let crumbs = [];
  for (let x = dir; x; x = node(x.parent))
    crumbs.unshift(btn("go:" + x.id, esc(x.name), x.id === 3 ? "house" : ""));
  el.innerHTML = `<div class="finder split">
 <aside class="sidebar"><h4>Favorites</h4>${side.map((i, k) => btn("go:" + i, esc(i === 3 ? data.user : node(i).name), ["house", "monitor", "file-text", "arrow-down-circle", "image", "music", "folder"][k], folder === i ? "chosen" : "")).join("")}<h4>Locations</h4>${btn("launch", "Applications", "layout-grid")}${btn("app:bin", "Trash", "trash-2")}${btn("app:inspector", "DSA Inspector", "activity")}${btn("tilePair", "Tile Windows", "columns-2")}</aside>
 <div class="finderMain">
 <div class="toolbar">
 ${tool("back", "chevron-left", "Back", !past.length)}${tool("forward", "chevron-right", "Forward", !future.length)}
 <h2>${esc(dir.name)}</h2><span class="grow"></span>
 ${tool("new:1", "folder-plus", "New Folder")}${tool("new:0", "file-plus", "New File")}
 ${tool("viewMode", listMode ? "layout-grid" : "list", listMode ? "Icon view" : "List view")}
 <select id="sortKey" aria-label="Sort by">${keys(sortKey)}</select>
 <form id="searchFiles" class="searchbox">${icon("search", 15)}<input type="search" placeholder="Search" value="${esc(query)}" aria-label="Search files"></form>
 ${tool("fileMenu", "ellipsis", "More actions")}</div>
 <div class="crumbs">${crumbs.join(icon("chevron-right", 13))}</div>
 <div class="records ${listMode || query ? "list" : "grid"}">
 ${(listMode || query) && items.length ? '<div class="record head"><b>Name</b><b>Size</b><b>Created</b></div>' : ""}
 ${items.map((n) => `<button data-id="${n.id}" class="record ${selected.includes(n.id) ? "picked" : ""}"><span>${fileArt(n, listMode || query ? 27 : 68)}<span>${esc(n.name)}${query ? "<small>" + esc(n.path) + "</small>" : ""}</span></span>${listMode || query ? `<span>${n.dir ? "—" : n.size + " B"}</span><span>${dt(n.created)}</span>` : ""}</button>`).join("") || empty(query ? "No matching files" : "This folder is empty")}
 </div><div class="status">${items.length} item${items.length === 1 ? "" : "s"} <span id="selection"></span><span class="grow"></span>${clip ? btn("paste", "Paste " + clip.ids.length, "clipboard") : ""}${btn("fileMenu", "Actions", "ellipsis")}</div>
 </div></div>`;
  const pane = $(".records", el);
  pane.scrollTop = old;
  pane.onclick = (e) => {
    let id = +e.target.closest("[data-id]")?.dataset.id;
    if (!id) selected = [];
    else if (
      (innerWidth <= 720 || e.pointerType === "touch") &&
      !e.ctrlKey &&
      !e.shiftKey
    ) {
      selected = [id];
      showSelection();
      fileMenu(e.clientX, e.clientY);
      return;
    } else if (e.ctrlKey || e.metaKey || e.shiftKey)
      selected = selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id];
    else if (
      e.detail === 2 ||
      ((e.pointerType === "touch" || innerWidth <= 720) &&
        selected.includes(id))
    ) {
      openItem(id);
      return;
    } else selected = [id];
    showSelection();
  };
  pane.oncontextmenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    let id = +e.target.closest("[data-id]")?.dataset.id;
    if (!id) selected = [];
    else if (!selected.includes(id)) selected = [id];
    showSelection();
    fileMenu(e.clientX, e.clientY);
  };
  showSelection();
  $("#sortKey").onchange = async (e) => {
    sortKey = e.target.value;
    query = "";
    await act("sort", { parent: folder, key: sortKey });
  };
  const search = async (e) => {
    e.preventDefault();
    query = $("#searchFiles input").value.trim();
    selected = [];
    if (query)
      await act("search", { parent: folder, key: query }).catch((e) =>
        notice(e.message, "files"),
      );
    else renderApp("files");
  };
  $("#searchFiles").onsubmit = search;
  $("#searchFiles input").onsearch = (e) => {
    if (!e.target.value) search(e);
  };
}
function showSelection() {
  if (!$("#selection")) return;
  $("#selection").textContent = selected.length
    ? "· " + selected.length + " selected"
    : "";
  $$(".record[data-id]").forEach((b) =>
    b.classList.toggle("picked", selected.includes(+b.dataset.id)),
  );
}
function openItem(id) {
  const n = node(id);
  if (!n) return;
  if (n.dir) navigate(n.id);
  else openText(n);
}
function fileMenu(x, y, desk = false) {
  let n = node(selected[0]),
    single = selected.length === 1;
  const target = desk ? 4 : folder;
  let content =
    btn("new:1:" + target, "New Folder", "folder-plus") +
    btn("new:0:" + target, "New File", "file-plus");
  if (n)
    content =
      (single
        ? btn("open:" + n.id, "Open", "folder-open") +
          btn("props", "Get Info", "info") +
          (n.dir && folderBadge(n)
            ? btn("clearArt", "Restore Folder Icon", "rotate-ccw")
            : "") +
          btn("rename", "Rename", "pencil", "", n.id <= 9)
        : "") +
      sep +
      btn("cut", "Cut", "scissors") +
      btn("copy", "Copy", "copy") +
      btn("move", "Move to…", "folder-input") +
      (single && !n.dir
        ? btn("enqueue:" + n.id, "Add to Print Queue", "printer")
        : "") +
      sep +
      btn(
        "delete",
        "Move to Trash",
        "trash-2",
        "red",
        selected.some((id) => id <= 9),
      );
  popup(
    content + (clip ? sep + btn("paste:" + target, "Paste", "clipboard") : ""),
    x,
    y,
  );
}
function requireSelection() {
  if (!selected.length) throw Error("Select an item first.");
  return node(selected[0]);
}
async function batch(op, ids, parent) {
  for (const id of ids) {
    await act(op, { id, parent });
  }
  selected = [];
  showSelection();
}
function binView() {
  return `<div class="toolbar">${btn("restoreAll", "Put Back All", "rotate-ccw", "", !data.bin.length)}<span class="grow"></span>${btn("empty", "Empty Trash", "trash-2", "red", !data.bin.length)}</div>
 ${data.bin.map((n) => `<div class="recordRow">${fileArt(n, 40)}<div class="grow"><b>${esc(n.name)}</b><small>${esc(n.path)} · ${dt(n.deleted)}</small></div>${btn("restore:" + n.id, "Put Back", "rotate-ccw")}${tool("purge:" + n.id, "trash-2", "Delete Permanently")}</div>`).join("") || empty("Trash is empty", "trash-2")}`;
}
function stackView() {
  return `<div class="stackGrid">${["undo", "redo"].map((k) => `<div><h3>${k === "undo" ? "Undo" : "Redo"} · ${data[k].length}</h3>${data[k].map((x, i) => `<div class="frame">${i ? "" : pill("TOP")}<b>${esc(x.label)}</b><small>${dt(x.stamp)}</small></div>`).join("") || "<p>Empty stack</p>"}</div>`).join("")}</div>`;
}
function clearHistoryButton() {
  return btn("clearHistory", "Clear History", "", "", !data.undo.length && !data.redo.length);
}
function historyView() {
  return `<div class="toolbar">${btn("undo", "Undo", "undo-2", "", !data.undo.length)}${btn("redo", "Redo", "redo-2", "", !data.redo.length)}${clearHistoryButton()}<div class="grow"></div>Last in, first out</div>${stackView()}`;
}
function printView() {
  return `<div class="toolbar">${art("print", 36)}<b>Virtual Printer</b>${pill(data.paused ? "Paused" : "Ready")}<span class="grow"></span>${btn(data.paused ? "resume" : "pause", data.paused ? "Resume" : "Pause", data.paused ? "play" : "pause")}${btn("dequeue", "Process Next", "play", "primary", data.paused || !data.waiting.length)}</div>
 <div class="pad"><div class="row"><select id="printFile" aria-label="Choose file" class="grow">${files(choice)}</select>${btn("enqueue", "Add Job", "plus", "", !files())}</div>
 ${["waiting", "done"].map((k, i) => `<h3>${i ? "Completed" : "Waiting"} · ${data[k].length}</h3>${data[k].map((j, t) => `<div class="recordRow"><span>${t + 1}</span><b class="grow">${esc(j.name)}</b>${!i && t === 0 ? pill("FRONT") : ""}${!i && t === data.waiting.length - 1 ? pill("REAR") : ""}<small>${dt(j.stamp)}</small>${i ? icon("check") : tool("cancel:" + j.id, "x", "Cancel job")}</div>`).join("") || "<p>No jobs</p>"}`).join("")}</div>`;
}
function openText(n) {
  if (win("edit") && dirty() && !confirm("Discard unsaved edits?")) return;
  editor = n ? { id: n.id, base: n.text, text: n.text } : freshEditor();
  launch("edit");
  editView(body("edit"));
  $("#text").focus();
}
function editView(el) {
  el.innerHTML = `<div class="toolbar">${tool("blank", "file-plus", "New")}${tool("load", "folder-open", "Open")}<b class="grow" id="filename"></b>${btn("saveAs", "Save As")}${btn("save", "Save", "save", "primary")}</div><textarea id="text" aria-label="Text editor" spellcheck="false"></textarea><div class="status" id="count"></div>`;
  const t = $("#text");
  t.value = editor.text;
  t.oninput = () => {
    editor.text = t.value;
    $("#filename").textContent =
      (node(editor.id)?.name || "Untitled") + (dirty() ? " •" : "");
    $("#count").textContent =
      Array.from(t.value).length +
      " characters  ·  " +
      t.value.split("\n").length +
      " lines";
  };
  t.oninput();
}
async function save(as) {
  let id = editor.id,
    n = node(id),
    text = editor.text;
  if (as || !n) {
    const v = await ask(
      "Save As",
      field(n ? "Copy of " + n.name : "Untitled.txt") +
        `<label>Folder<select name="parent">${folders(n?.parent || 5)}</select></label>`,
      "Save",
    );
    if (!v) return;
    id = (await act("create", { name: v.name, parent: +v.parent, text })).id;
  } else await act("save", { id, text, original: editor.base });
  editor = { id, text, base: text };
  renderApp("edit");
  notice("Saved " + node(id).name, "edit");
}
function promptText() {
  return (
    data.user.toLowerCase() +
    "@MacBook-Air " +
    (cwd === 3 ? "~" : node(cwd)?.name || "~") +
    " % "
  );
}
function terminalView(el) {
  el.innerHTML = `<pre id="output"></pre><form id="shell"><span id="ps"></span><input id="command" aria-label="Command" autocomplete="off" autocapitalize="off" spellcheck="false"></form>`;
  const input = $("#command");
  function draw() {
    $("#output").textContent = lines.join("\n");
    $("#ps").textContent = promptText();
    el.scrollTop = el.scrollHeight;
  }
  draw();
  $("#shell").onsubmit = async (e) => {
    e.preventDefault();
    const line = input.value.trim();
    if (!line) return;
    commands.push(line);
    cursor = commands.length;
    lines.push(promptText() + line);
    input.value = "";
    input.readOnly = true;
    try {
      let r = await act("terminal", { cwd, line });
      cwd = r.cwd;
      if (line === "clear") lines = [];
      else if (r.output) lines.push(r.output.trimEnd());
    } catch (err) {
      lines.push("Error: " + err.message);
    }
    input.readOnly = false;
    draw();
  };
  input.onkeydown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const result =
        "help ls pwd cd mkdir touch rm mv cp find tree clear undo redo trash restore whoami"
          .split(" ")
          .filter((s) => s.startsWith(input.value));
      if (result.length === 1) input.value = result[0] + " ";
      else {
        lines.push(result.join("  "));
        draw();
      }
    }
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      cursor = Math.min(
        commands.length,
        Math.max(0, cursor + (e.key === "ArrowUp" ? -1 : 1)),
      );
      input.value = commands[cursor] || "";
    }
  };
  el.onclick = () => input.focus();
}
const photoWallpapers = [
  ["bay", "Bay"],
  ["monterey", "Monterey"],
  ["ventura", "Ventura"],
  ["sonoma", "Sonoma"],
  ["big-sur", "Big Sur"],
  ["catalina", "Catalina"],
  ["mojave", "Mojave"],
  ["sequoia", "Sequoia"],
  ["tahoe", "Tahoe"],
  ["snow-leopard", "Snow Leopard"],
  ["lion", "Lion"],
  ["mountain-lion", "Mountain Lion"],
  ["mavericks", "Mavericks"],
  ["yosemite", "Yosemite"],
  ["el-capitan", "El Capitan"],
  ["sierra", "Sierra"],
  ["high-sierra", "High Sierra"],
];
function wallpaperChoices() {
  const cards = photoWallpapers.map(([key, label], i) => [
    key,
    label,
    `<span class="wall-preview" style="--preview-x: ${i * 100 / (photoWallpapers.length - 1)}%; --preview-width: ${photoWallpapers.length * 100}%" aria-hidden="true"></span>`,
  ]);
  cards.splice(1, 0, ["tide", "Tide", '<span class="tide" aria-hidden="true"></span>'],
    ["dusk", "Dusk", '<span class="dusk" aria-hidden="true"></span>']);
  return cards.map(([key, label, preview]) =>
    btn("wall:" + key, preview + label, "", (prefs.wall || "bay") === key ? "chosen" : ""),
  ).join("");
}
function settingsView() {
  const sections = {
    Profile: "user-round",
    Appearance: "sun",
    System: "settings",
    About: "info",
  };
  return `<div class="split"><aside class="sidebar">${Object.entries(sections)
    .map(([k, i]) => btn("settings:" + k, k, i, k === config ? "chosen" : ""))
    .join("")}</aside><div class="pad"><h2>${config}</h2>${
    {
      Profile: `<div class="row">${avatar()}<label class="photo">Change photo<input type="file" hidden accept="image/*" id="photo"></label></div><form id="profileForm">${field(data.user, "Display name")}<button class="primary">Save Profile</button></form><p>The account folder stays at /Users/Aryaman.</p>${btn("resetProfile", "Reset Profile", "rotate-ccw")}`,
      Appearance: `<div class="choices">${appearance()}</div><h3>Wallpaper</h3><div class="row walls">${wallpaperChoices()}</div>`,
      System: `<label><input id="skip" type="checkbox" ${prefs.skip ? "checked" : ""}> Skip Hello and start faster on return</label><label><input id="still" type="checkbox" ${prefs.still ? "checked" : ""}> Reduce motion</label><div class="row systemButtons">${btn("restart", "Restart", "refresh-cw")}${btn("logout", "Log Out", "log-out")}</div><h3>Sample files</h3><p>Replace all virtual files, history and print jobs with the sample workspace.</p>${btn("reset", "Restore Sample Files", "rotate-ccw", "red")}`,
      About: `<div class="about"><div class="mac-display"><div class="bay"></div></div><h1>macOS</h1><small>Virtual desktop simulation</small></div><h3>About the project</h3><p><b>DSA-OS</b> · Data Structures and Applications Operating System<br>Experience Data Structures in Action.</p><p>Developer/Student: Aryaman<br>Subject: Data Structures and Applications<br>Subject Code: M25BCS304<br>Department: CSE, MITM<br>Backend: C Programming<br>Frontend: HTML, CSS and JavaScript</p><small>Independent student project. This browser simulation is unaffiliated with Apple.</small>`,
    }[config]
  }</div></div>`;
}
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "profileForm") return;
  e.preventDefault();
  try {
    await act("profile", {
      name: e.target.elements.namedItem("name").value.trim(),
    });
    notice("Profile saved.", "settings");
  } catch (err) {
    notice(err.message, "settings");
  }
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (["skip", "still"].includes(t.id)) {
    prefs[t.id] = t.checked;
    apply();
  }
  if (t.id === "printFile") choice = +t.value;
  if (t.id === "photo" && t.files[0]) {
    try {
      let image = await createImageBitmap(t.files[0]),
        c = document.createElement("canvas");
      c.width = c.height = 192;
      let s = Math.min(image.width, image.height);
      c.getContext("2d").drawImage(
        image,
        (image.width - s) / 2,
        (image.height - s) / 2,
        s,
        s,
        0,
        0,
        192,
        192,
      );
      prefs.pic = c.toDataURL("image/jpeg", 0.88);
      apply();
      $$(".avatar").forEach((a) => (a.outerHTML = avatar()));
      image.close();
    } catch {
      notice("Choose a supported image.", "settings");
    }
  }
});
Object.assign(actions, {
  clearHistory: async () => {
    const confirmed = await ask(
      "Clear Undo and Redo?",
      "<p>Current files and Trash will stay as they are. Previous changes can no longer be undone or redone.</p>",
      "Clear History",
      true,
    );
    if (!confirmed) return;
    await act("clearHistory");
    if (win("inspector")) actions.live();
    notice("Undo and Redo cleared.", active || "history");
  },
  go: (x) => navigate(+x),
  open: openItem,
  openSelected: () => openItem(requireSelection().id),
  back: () => {
    future.push(folder);
    navigate(past.pop(), false);
  },
  forward: () => {
    past.push(folder);
    navigate(future.pop(), false);
  },
  new: async (d, p) => {
    const parent = +(p || folder),
      v = await ask(
        +d ? "New Folder" : "New File",
        field(+d ? "Untitled Folder" : "Untitled.txt") +
          `<small>In ${esc(node(parent).path)}</small>`,
        "Create",
      );
    if (v) {
      query = "";
      let r = await act("create", { parent, dir: +d, name: v.name });
      if (!p && !win("files")) navigate(parent);
      selected = [r.id];
      showSelection();
    }
  },
  viewMode: () => {
    listMode = !listMode;
    renderApp("files");
  },
  all: () => {
    selected = $$(".record[data-id]").map((n) => +n.dataset.id);
    showSelection();
  },
  focusSearch: () => $("#searchFiles input").focus(),
  fileMenu: (_, __, b) => {
    let r = b.getBoundingClientRect();
    fileMenu(r.x, r.bottom);
  },
  rename: async () => {
    let n = requireSelection();
    const v = await ask("Rename", field(n.name), "Rename");
    if (v) await act("rename", { id: n.id, name: v.name });
  },
  props: () => {
    let n = requireSelection();
    return ask(
      "Get Info",
      `${fileArt(n)}<h3>${esc(n.name)}</h3><p>${n.dir ? "Folder" : n.size + " bytes"} · ID ${n.id}</p><p>${esc(n.path)}</p><p>Created ${dt(n.created)}</p>`,
      "Done",
    );
  },
  delete: async () => {
    requireSelection();
    await batch("delete", [...selected]);
  },
  move: async () => {
    const v = await ask(
      "Move to",
      `<select name="folder">${folders(folder)}</select>`,
      "Move",
    );
    if (v) await batch("move", [...selected], +v.folder);
  },
  paste: async (p) => {
    if (!clip) return;
    const c = clip;
    await batch(c.op, c.ids, +(p || folder));
    if (c.op === "move") {
      clip = null;
      renderApp("files");
    }
  },
  enqueue: async (id) => {
    const r = await act("enqueue", { id: +(id || $("#printFile").value) });
    notice(r.input + " added to queue.", "print");
  },
  save: () => save(false),
  saveAs: () => save(true),
  blank: () => openText(),
  load: async () => {
    if (!files()) throw Error("Create a file first.");
    const v = await ask(
      "Open File",
      `<select name="file">${files()}</select>`,
      "Open",
    );
    if (v) openText(node(v.file));
  },
  settings: (k) => {
    config = k;
    renderApp("settings");
  },
  about: () => {
    config = "About";
    launch("settings");
    renderApp("settings");
  },
  wall: (k) => {
    prefs.wall = k;
    apply();
    renderApp("settings");
  },
  resetProfile: async () => {
    if (
      !safeExit() ||
      !confirm("Reset profile and appearance? Files will be kept.")
    )
      return;
    await api("profile", { name: "Aryaman" });
    localStorage.removeItem("dsa");
    editor = freshEditor();
    location.reload();
  },
  reset: async () => {
    if (
      await ask(
        "Replace the workspace?",
        "<p>This erases all virtual files, unsaved edits, history and print jobs. Your profile stays.</p>",
        "Reset",
        true,
      )
    ) {
      await act("reset");
      notice("Sample workspace restored.", "settings");
    }
  },
});
for (let a of ["copy", "cut"])
  actions[a] = () => {
    requireSelection();
    clip = { op: a === "copy" ? "copy" : "move", ids: [...selected] };
    renderApp("files");
    notice("Choose a folder and paste.");
  };
for (let a of [
  "restore",
  "restoreAll",
  "undo",
  "redo",
  "dequeue",
  "pause",
  "resume",
  "cancel",
  "purge",
  "empty",
])
  actions[a] = async (id) => {
    if (
      ["purge", "empty"].includes(a) &&
      !(await ask(
        "Delete permanently?",
        "This removes the selected records and clears both history stacks. You cannot undo it.",
        "Delete",
        true,
      ))
    )
      return;
    const r = await act(a, { id: +id || 0 });
    if (["undo", "redo"].includes(a))
      notice((a === "undo" ? "Undid " : "Redid ") + r.input, "history");
  };
