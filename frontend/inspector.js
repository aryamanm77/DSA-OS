// Transport and playback are independent. The cursor only advances when a
// complete C operation has been received. The renderer never posts a mutation.
const Inspector = (() => {
  const titles = {
    tree: "Tree",
    list: "Linked List",
    stacks: "Stacks",
    queue: "Queue",
    array: "Array",
  };
  const names = Object.keys(titles);
  const caption = {
    tree: "Directory tree",
    list: "Trash · singly linked list",
    stacks: "Undo and redo · LIFO",
    queue: "Print queue · FIFO",
    array: "File pointer array",
  };
  const panel = () => body("inspector");
  const brief = (s, n = 18) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

  let cursor = 0,
    session = "",
    revision = -1,
    log = [],
    waiting = [],
    timer,
    task,
    again = false,
    offline = false,
    warning = "",
    started = false;
  let op = null,
    frames = [],
    pos = -1,
    playing = true,
    live = true,
    tab = "tree",
    locked = false,
    combined = false,
    side = "",
    speed = 1,
    zoom = 1,
    autoFit = true;
  let selectedId = 0,
    folded = new Set(),
    kindFilter = "",
    opFilter = "",
    playingTimer,
    resize,
    fitEntire = false,
    compactTree = false,
    array = [],
    sortIndex = -1;
  function acceptState(r) {
    if (!r.data || r.revision < revision) return false;
    revision = r.revision;
    data = r.data;
    return true;
  }
  function init(r) {
    acceptState(r);
    started = true;
    sync();
  }
  async function sync() {
    if (!started) return;
    if (task) {
      again = true;
      return;
    }
    task = true;
    clearTimeout(timer);
    try {
      do {
        again = false;
        const r = await api("events", { session, since: cursor, revision });
        const first = !session,
          reconnect = session && session !== r.session;
        if (reconnect || r.gap) {
          if (reconnect) warning = "Server restarted · synchronized";
          else if (r.oldest > cursor)
            warning =
              "History starts at #" + (r.oldest + 1) + " · synchronized";
          if (reconnect || !first) {
            log = [];
            waiting = [];
            op = null;
            frames = [];
            pos = -1;
            live = playing = true;
            revision = -1;
            clearTimeout(playingTimer);
          }
          cursor = r.oldest;
          session = r.session;
        }
        const changed =
          r.data && (r.revision !== revision || reconnect) && acceptState(r);
        if (changed && !$("#desktop").hidden) {
          if (!node(cwd)) cwd = 3;
          if (!node(folder)) folder = 3;
          selected = selected.filter((id) => node(id));
          refresh();
        }
        const recovered = offline;
        offline = false;
        for (const entry of r.items) {
          if (entry.id <= cursor) continue;
          log.push(entry);
          cursor = entry.id;
          if (log.length > 64) log.shift();
          if (panel() && live && !first && !reconnect) {
            if (entry.ok && entry.op === "clearHistory") {
              waiting = [];
              choose(null);
              continue;
            }
            waiting.push(entry);
            if (waiting.length > 64) {
              waiting.shift();
              warning = "Playback backlog exceeds 64 · use Live to sync";
            }
          }
        }
        if (panel()) {
          if (first || reconnect || r.gap || recovered) paint();
          if (waiting.length && live && playing && !playingTimer)
            nextOperation();
          if (side === "history" && r.items.length) renderSide();
          updateBadge();
        }
        again = again || cursor < r.latest;
      } while (again);
    } catch (e) {
      offline = true;
      updateBadge();
    } finally {
      task = false;
      timer = setTimeout(sync, offline ? 1700 : panel() ? 560 : 1550);
    }
  }
  function compile(entry) {
    const result = [];
    if (!entry) return result;
    for (const e of entry.events) {
      if (
        e.action === "visit" &&
        e.fn === "findBin" &&
        entry.op !== "binSearch"
      ) {
        // The pointer walk is available in the reference drawer. Avoid showing
        // lookups a second time as committed list changes.
        continue;
      }
      if (
        [
          "detach",
          "unlink",
          "dequeue",
          "cancel",
          "pop undo",
          "pop redo",
          "expire",
        ].includes(e.action)
      )
        result.push({ ...e, phase: "leaving" });
      result.push(e);
      if (e.kind === "array" && e.action === "start") {
        entry.steps.forEach((row, index) => {
          result.push({ ...e, action: "compare", row, index });
          if (row[2]) result.push({ ...e, action: "exchange", row, index });
        });
      }
    }
    return result;
  }
  function choose(entry, atEnd = false) {
    clearTimeout(playingTimer);
    playingTimer = null;
    op = entry;
    frames = compile(entry);
    pos = atEnd ? frames.length - 1 : 0;
    array = op?.start?.slice() || [];
    sortIndex = -1;
    selectedId = 0;
    follow();
    paint();
    schedule();
  }
  function follow() {
    const f = frames[pos];
    if (!locked && names.includes(f?.kind)) tab = f.kind;
  }
  function nextOperation() {
    if (!live || !playing || !panel()) return;
    if (waiting.length) choose(waiting.shift());
  }
  function schedule() {
    clearTimeout(playingTimer);
    playingTimer = null;
    if (!playing || !panel() || !op) return;
    const f = frames[pos];
    const delay =
      f?.kind === "memory"
        ? 100
        : f?.action === "visit"
          ? 190
          : f?.action === "compare"
            ? 420
            : 620;
    playingTimer = setTimeout(() => {
      playingTimer = null;
      if (pos < frames.length - 1) {
        pos++;
        follow();
        paint();
        schedule();
      } else if (live) {
        nextOperation();
        updateBadge();
      } else {
        playing = false;
        paint();
      }
    }, delay / speed);
  }
  function currentState() {
    if (!op) return data;
    if (!op.ok || op.start || pos === frames.length - 1) return op.after;
    const s = { ...op.before };
    const remaining = new Set();
    for (let i = 0; i <= pos; i++) {
      const e = frames[i];
      if (e.phase || ["visit", "match", "compare", "copy"].includes(e.action))
        continue;
      if (e.kind === "tree") {
        if (e.action === "detach") {
          remaining.add(e.id);
          s.nodes = s.nodes.filter((n) => {
            if (remaining.has(n.parent)) remaining.add(n.id);
            return !remaining.has(n.id);
          });
        } else if (e.action === "attach" && op.op === "restoreAll") {
          const ids = new Set([e.id]);
          s.nodes = op.after.nodes.filter((n) => {
            if (ids.has(n.parent)) ids.add(n.id);
            return ids.has(n.id) || s.nodes.some((old) => old.id === n.id);
          });
        } else s.nodes = op.after.nodes;
      }
      if (e.kind === "list")
        s.bin =
          e.action === "unlink"
            ? s.bin.filter((n) => n.id !== e.id)
            : op.after.bin;
      if (e.kind === "stacks") {
        for (const k of ["undo", "redo"]) {
          if (e.action === "pop " + k || e.action === "expire")
            s[k] = s[k].filter((n) => n.id !== e.id);
          if (e.action === "push " + k) s[k] = op.after[k];
        }
      }
      if (e.kind === "queue") s.waiting = op.after.waiting;
    }
    return s;
  }
  function sortState(f) {
    const end =
      f.action === "sorted"
        ? op.steps.length - 1
        : f.index == null
          ? -1
          : f.index - (f.action === "exchange" ? 0 : 1);
    if (sortIndex > end) {
      array = op.start.slice();
      sortIndex = -1;
    }
    while (sortIndex < end) {
      const [a, b, , , left, right] = op.steps[++sortIndex];
      array[a] = left;
      array[b] = right;
    }
    return array;
  }
  const defs =
    '<defs><marker id="tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#7797bc"/></marker></defs>';
  const text = (x, y, t, cls = "") =>
    `<text class="${cls}" x="${x}" y="${y}">${esc(t)}</text>`;
  const arrow = (path, cls = "") =>
    `<path class="wire ${cls}" d="${path}" marker-end="url(#tip)"/>`;
  function box(x, y, w, h, title, sub, cls = "", extra = "") {
    return `<g transform="translate(${x} ${y})" ${extra}><title>${esc(title)}</title><g class="cell ${cls}"><rect width="${w}" height="${h}" rx="7"/>${text(w / 2, sub ? h / 2 - 2 : h / 2 + 5, brief(title, Math.floor(w / 7.35)))}${sub ? text(w / 2, h / 2 + 15, sub, "minor") : ""}</g></g>`;
  }
  const change = (before, after, n) => {
    const old = before.find((a) => a.id === n.id),
      newer = after.find((a) => a.id === n.id);
    if (!old && newer) return "added";
    if (!newer && old) return "gone";
    return old &&
      newer &&
      (old.parent !== newer.parent || old.name !== newer.name)
      ? "active"
      : "";
  };
  function tree(s, f) {
    const focus = f.kind === "tree" ? f.id : 0;
    const children = new Map();
    for (const n of s.nodes) {
      if (!children.has(n.parent)) children.set(n.parent, []);
      children.get(n.parent).push(n);
    }
    const route = new Set();
    for (
      let n = s.nodes.find((n) => n.id === (selectedId || focus));
      n;
      n = s.nodes.find((p) => p.id === n.parent)
    )
      route.add(n.id);
    const matches = new Set(
      frames
        .slice(0, pos + 1)
        .filter((e) => e.action === "match")
        .map((e) => e.id),
    );
    let next = 0,
      h = 0,
      edges = "",
      nodes = "";
    // On narrow screens keep the same edges in an indented, vertical tree.
    compactTree = $("#insArea").clientWidth < 540;
    let widest = 0;
    // A directory is centred between its first and last visible children.
    function place(n, level) {
      const kids = children.get(n.id) || [],
        expanded = kids.length && !folded.has(n.id);
      const y = compactTree ? 9 + next++ * 46 : 13 + level * 98;
      const xs = expanded ? kids.map((k) => place(k, level + 1)) : [];
      const x = compactTree
        ? 126 + level * 22
        : xs.length
          ? (xs[0] + xs[xs.length - 1]) / 2
          : 77 + next++ * 155;
      widest = Math.max(widest, x + 126);
      h = Math.max(h, y + (compactTree ? 45 : 66));

      let cls = op && op.ok ? change(op.before.nodes, op.after.nodes, n) : "";
      if (cls === "gone" && !(focus === n.id && f.phase)) cls = "";
      if (focus === n.id)
        cls = f.phase
          ? "gone"
          : f.action === "attach" || f.action === "match"
            ? "added"
            : "active";
      if (matches.has(n.id)) cls = "added";
      if (selectedId === n.id) cls = "selected";
      if (!cls && route.has(n.id)) cls = "route";
      const label = n.id === 1 ? "/" : n.name;
      const key = `data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.name)}"`;
      if (compactTree) {
        nodes += box(
          x - 119,
          y,
          238,
          35,
          brief(label, 20) + "  ·  #" + n.id,
          "",
          cls,
          key,
        );
        if (kids.length)
          nodes += `<g class="fold" data-fold="${n.id}" transform="translate(${x + 109} ${y + 18})"><circle r="10"/>${text(0, 4, expanded ? "−" : "+")}</g>`;
        xs.forEach((cy, i) => {
          edges += arrow(
            `M${x - 108} ${y + 35}V${cy + 18}H${x - 98}`,
            kids[i].id === focus
              ? f.phase
                ? "cut"
                : "join"
              : route.has(kids[i].id)
                ? "route"
                : "",
          );
        });
        return y;
      }
      nodes += box(
        x - 70,
        y,
        140,
        54,
        label,
        (n.dir ? "Folder" : "File") + " · #" + n.id,
        cls,
        key,
      );
      if (kids.length)
        nodes += `<g class="fold" data-fold="${n.id}" transform="translate(${x + 60} ${y + 44})"><circle r="10"/>${text(0, 4, expanded ? "−" : "+")}</g>`;
      xs.forEach((cx, i) => {
        const cy = y + 98;
        edges += arrow(
          `M${x} ${y + 54}V${y + 74}H${cx}V${cy - 2}`,
          kids[i].id === focus
            ? f.phase
              ? "cut"
              : "join"
            : route.has(kids[i].id)
              ? "route"
              : "",
        );
      });
      return x;
    }
    place(s.nodes[0], 0);
    return [
      compactTree ? widest : next * 155,
      h,
      edges + nodes,
      s.nodes.length + " nodes",
    ];
  }
  function chain(s, f) {
    let g = text(41, 75, "HEAD", "cap") + arrow("M71 70H102");
    const a = s.bin;
    a.forEach((n, i) => {
      const x = 105 + i * 243;
      const cls =
        f.kind === "list" && f.id === n.id
          ? f.phase
            ? "gone"
            : f.action === "match" || f.action === "insert"
              ? "added"
              : "active"
          : "";
      g +=
        box(x, 38, 141, 65, n.name, "DATA · #" + n.id, cls) +
        box(x + 142, 38, 61, 65, "NEXT", "", cls) +
        arrow(`M${x + 182} 70H${x + 240}`, "join") +
        text(x + 99, 127, brief(n.path, 32), "minor");
    });
    g += text(134 + a.length * 243, 75, "NULL", "cap");
    return [180 + a.length * 243, 155, g, a.length + " entries"];
  }
  function queue(s, f) {
    const a = s.waiting;
    let g = "";
    a.forEach((n, i) => {
      const x = 10 + i * 177;
      const cls =
        f.id === n.id && f.kind === "queue"
          ? f.phase
            ? "gone exitLeft"
            : "added fromRight"
          : "";
      g += box(x, 60, 148, 62, n.name, "Job #" + n.id + " · " + (i + 1), cls);
      if (i < a.length - 1) g += arrow(`M${x + 149} 91h26`);
      if (!i || i === a.length - 1)
        g +=
          text(
            x + 74,
            21,
            a.length === 1 ? "FRONT / REAR" : !i ? "FRONT" : "REAR",
            "cap",
          ) + arrow(`M${x + 74} 29v29`);
    });
    if (!a.length)
      g =
        text(177, 50, "FRONT = REAR = NULL", "cap") +
        text(177, 95, "No waiting jobs");
    return [Math.max(355, a.length * 177), 158, g, a.length + " waiting"];
  }
  function stacks(s, f) {
    const h = Math.max(4, s.undo.length, s.redo.length) * 53 + 116;
    let g = "";
    ["undo", "redo"].forEach((k, i) => {
      const x = 12 + i * 274,
        a = s[k];
      g +=
        text(x + 127, 26, (i ? "Redo" : "Undo") + " · " + a.length, "cap") +
        `<path class="vessel" d="M${x} 70V${h - 12}h255V70"/>`;
      a.forEach((n, j) => {
        g += box(
          x + 8,
          h - 16 - (a.length - j) * 53,
          239,
          48,
          n.label,
          "",
          f.id === n.id && f.kind === "stacks"
            ? f.phase
              ? "gone popUp"
              : "added fromTop"
            : "",
        );
      });
      if (!a.length) g += text(x + 128, h / 2, "TOP → NULL", "minor");
      else {
        const y = h - 16 - a.length * 53;
        g +=
          text(x + 128, y - 32, "TOP", "cap") +
          arrow(`M${x + 128} ${y - 26}v23`);
      }
    });
    return [552, h, g, "Last in, first out"];
  }
  function cells(s, f) {
    const trace = op?.start
      ? op
      : log
          .slice()
          .reverse()
          .find((o) => o.start);
    if (!trace)
      return [
        430,
        140,
        text(215, 70, "Sort a Finder folder to see its array."),
        "No sort captured",
      ];
    const ids = f.kind === "array" && op === trace ? sortState(f) : trace.order;
    const [a, b, , sorted] = f.row || [];
    let g = "";
    ids.forEach((id, i) => {
      const x = 8 + i * 139,
        n = trace.before.nodes.find((v) => v.id === id);
      let cls =
        i === a || i === b
          ? f.action === "exchange"
            ? "added exchange"
            : "active"
          : sorted > i || f.action === "sorted"
            ? "route"
            : "";
      const value =
        trace.args.key === "size"
          ? n.size + " B"
          : trace.args.key === "date"
            ? dt(n.created)
            : "#" + n.id;
      g +=
        text(x + 69, 30, "[" + i + "]", "cap") +
        box(x, 44, 138, 64, n.name, value, cls);
    });
    if (!ids.length) g = text(152, 75, "Empty directory");
    return [
      Math.max(ids.length * 139 + 16, 304),
      146,
      g,
      ids.length +
        " records · " +
        trace.args.key +
        " · " +
        trace.comparisons +
        " comparisons · " +
        trace.moves +
        " exchanges",
    ];
  }
  const draw = { tree, list: chain, stacks, queue, array: cells };
  const explanations = {
    attach: [
      "Follow the sibling links and append one child.",
      "O(s) time · O(1) space",
    ],
    detach: [
      "Bypass the child and clear its parent link.",
      "O(s) time · O(1) space",
    ],
    newNode: [
      "Allocate a node, assign its ID and link it to its parent.",
      "O(s + bytes) time · O(bytes) space",
    ],
    cloneTree: [
      "Allocate a new ID for each copied item.",
      "O(n + bytes) time and space",
    ],
    traverse: [
      "Compare names in preorder. Visit the child chain before returning.",
      "O(n × name × query) time · O(h) call stack",
    ],
    lookup: [
      "Find the requested identifier in preorder.",
      "O(n) time · O(h) call stack",
    ],
    recycle: [
      "Detach the subtree. Link the old head after the new entry.",
      "O(s + path length) time · O(h) call stack",
    ],
    restore: [
      "Unlink the entry. Append to the original parent or home.",
      "O(n + b) time · O(h) call stack",
    ],
    purge: [
      "Unlink the entry, then release its subtree.",
      "O(b + subtree size) time · O(h) stack",
    ],
    findBin: [
      "Follow the pointer to the next entry until the ID matches.",
      "O(b) time · O(1) space",
    ],
    push: [
      "Push a snapshot on top. The history retains at most 24 frames per stack.",
      "O(1) link · evicted snapshots take O(n) to release",
    ],
    pop: ["Remove the most recent snapshot first.", "O(1) time and space"],
    history: [
      "Pop one frame, save the current state on the other stack, then switch ownership.",
      "O(1) switch · cleanup may take O(n)",
    ],
    enqueue: [
      "Check capacity and append after the rear job.",
      "O(q) capacity check · O(1) append",
    ],
    dequeue: [
      "Advance the front. Completed jobs have a bounded history.",
      "O(1) removal · O(q) history scan",
    ],
    cancelJob: [
      "Bypass a matching queued job and correct the rear pointer.",
      "O(q) time · O(1) space",
    ],
    sortFiles: [
      "Stable insertion sort compares neighbours and exchanges them only when out of order.",
      "O(k) best, O(k²) worst · O(k) pointer array plus trace",
    ],
    freeTree: [
      "Free descendants before releasing their parent.",
      "O(n) time · O(h) call stack",
    ],
    edit: [
      "Validate the operation and update the selected record.",
      "O(n + bytes) including the safety snapshot",
    ],
    terminal: [
      "Parse virtual paths and use the same operations as Finder.",
      "Command dependent · O(n) listing buffer",
    ],
    dispatch: [
      "Validate inputs and dispatch to the requested C function.",
      "Depends on operation · snapshots and persistence add a full pass",
    ],
  };
  function code(fn) {
    const src = source?.[fn] || "";
    return src
      .split("\n")
      .map(
        (line, i) =>
          `<span><i>${i + 1}</i>${esc(line).replace(/\b(if|else|for|return|while|void|static|int|char|const|Node|Job|Bin|Frame|Json|NULL|TRACE|break)\b/g, "<b>$1</b>")}</span>`,
      )
      .join("");
  }
  function renderSide() {
    const drawer = $("#insSide");
    if (!drawer) return;
    drawer.hidden = !side;
    if (!side) {
      drawer.innerHTML = "";
      return;
    }
    const f = frames[pos] || {};
    if (side === "history") {
      const kinds = [["", "All structures"], ...Object.entries(titles)];
      const ops = [
        ["", "All operations"],
        ...Array.from(new Set(log.map((o) => o.op)), (v) => [v, v]),
      ];
      const list = log.filter(
        (o) =>
          (!opFilter || o.op === opFilter) &&
          (!kindFilter || o.events.some((e) => e.kind === kindFilter)),
      );
      drawer.innerHTML =
        '<h3>Operation History</h3><select aria-label="Structure filter" id="ikind">' +
        options(kinds, kindFilter) +
        '</select><select aria-label="Operation filter" id="iop">' +
        options(ops, opFilter) +
        "</select>" +
        (list
          .slice()
          .reverse()
          .map((o) =>
            btn(
              "record:" + o.id,
              `<b>#${o.id} · ${esc(o.op)} ${o.ok ? "" : "· Failed"}</b><small>${esc(o.source)} · ${new Date(o.time).toLocaleTimeString()}</small><span>${esc(o.error || o.input || o.args.line)}</span>`,
              "",
              op === o ? "chosen" : "",
            ),
          )
          .join("") || "<p>No matching operations</p>");
      $("#ikind").onchange = (e) => {
        kindFilter = e.target.value;
        renderSide();
      };
      $("#iop").onchange = (e) => {
        opFilter = e.target.value;
        renderSide();
      };
    } else if (op) {
      const fn = f.fn || "dispatch",
        [desc, cost] = explanations[fn] || explanations.dispatch;
      const stats = (s) =>
        [
          s.nodes.length,
          s.bin.length,
          s.undo.length,
          s.redo.length,
          s.waiting.length,
        ].join(" / ");
      const scroll = drawer.scrollTop;
      drawer.innerHTML = `<h3>${esc(fn)}()</h3><p>${desc}</p><p>${cost}</p><small>Input · ${esc(op.source)}</small><p>${esc(JSON.stringify(op.args))}</p><small>Return · ${op.ms.toFixed(2)} ms</small><p>${esc(op.error || op.output || String(op.result))}</p>
     <small>Tree / list / undo / redo / jobs</small><p>${stats(op.before)} → ${stats(op.after)}</p>
     <small>Tracked allocations · ${op.allocated} allocated · ${op.freed} freed</small>
     <p>Event ${esc(f.eventId)} · ID ${f.id || "—"} · reference ${f.ref || "—"}</p>
     <h4>C reference · no line tracing</h4><pre>${code(fn)}</pre><details><summary>Captured function calls</summary>${op.events.map((e) => `<p>${e.seq} · ${esc(e.fn)}() · ${esc(e.action)} #${e.id}</p>`).join("")}</details>`;
      drawer.scrollTop = scroll;
    } else
      drawer.innerHTML = "<p>Use Finder to capture the first operation.</p>";
  }
  function updateBadge() {
    const label = $("#insBadge");
    if (!label) return;
    label.textContent = offline
      ? "Reconnecting…"
      : !live
        ? "Replay"
        : playing
          ? "Live"
          : "Paused";
    label.classList.toggle("idle", offline || !live || !playing);
    $("#insCount").textContent =
      warning ||
      (waiting.length ? waiting.length + " waiting" : log.length + " captured");
  }
  function describe(f) {
    if (!op) return "Watching Finder and the other apps";
    if (!op.ok) return op.error;
    if (f.row)
      return (
        (f.action === "exchange" ? "Exchange" : "Compare") +
        " [" +
        f.row[0] +
        "] and [" +
        f.row[1] +
        "] · key #" +
        (f.row[2] ? f.row[4] : f.row[5]) +
        " · prefix " +
        f.row[3]
      );
    if (op.op === "search" || op.op === "binSearch") {
      const v = op.before.nodes
        .concat(op.before.bin)
        .find((n) => n.id === f.id);
      const count = op.events.filter((e) => e.action === "match").length;
      return (
        "“" +
        (op.args.key ?? op.input) +
        "” · " +
        (v?.name || "") +
        " · " +
        (pos + 1) +
        "/" +
        op.comparisons +
        " · " +
        (pos === frames.length - 1
          ? count
            ? count + " found"
            : "No matches"
          : f.action)
      );
    }
    return [
      f.phase ? "Leaving" : f.action,
      f.id ? "#" + f.id : "",
      op.input || op.args.line,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function fit() {
    const area = $("#insArea");
    if (!area) return;
    for (const svg of $$("svg.board", area)) {
      const [, , w, h] = svg.getAttribute("viewBox").split(" ").map(Number);
      const outer = svg.parentNode;
      let scale = Math.min(
        (outer.clientWidth - 14) / w,
        (outer.clientHeight - 14) / h,
        1.45,
      );
      if (!autoFit) scale = zoom;
      else if (
        !fitEntire &&
        compactTree &&
        svg.closest('[data-structure="tree"]')
      )
        scale = Math.max(0.92, scale);
      svg.style.width = Math.max(1, w * scale) + "px";
      svg.style.height = Math.max(1, h * scale) + "px";
      svg.dataset.scale = scale;
    }
  }
  function paint() {
    if (!panel() || !$("#insArea")) return;
    const f = frames[pos] || {},
      s = currentState();

    const affected = [
      ...new Set(frames.map((e) => e.kind).filter((k) => names.includes(k))),
    ];
    const views = combined && affected.length ? affected : [tab];
    const nav = $("#insNav");
    nav.innerHTML =
      names
        .map((k) =>
          btn(
            "section:" + k,
            titles[k],
            "",
            !combined && tab === k ? "chosen" : "",
          ),
        )
        .join("") +
      btn("combined", "Together", "", combined ? "chosen" : "") +
      (views.includes("stacks") ? clearHistoryButton() : "");
    $("#insHeading").textContent = op
      ? "#" + op.id + "  " + op.source + "  ·  " + op.op
      : "Live Activity";
    $("#insDetail").textContent = describe(f);
    $("#insDetail").classList.toggle("problem", !!op && !op.ok);
    const area = $("#insArea");
    const positions = $$(".drawing", area).map((e) => [
      e.scrollLeft,
      e.scrollTop,
    ]);
    area.innerHTML = views
      .map((k) => {
        const [w, h, content, info] = draw[k](s, f);
        return `<section class="boardPanel" data-structure="${k}"><header><strong>${caption[k]}</strong><span>${esc(info)}</span></header><div class="drawing"><svg class="board" role="group" aria-label="${titles[k]}" viewBox="0 0 ${w} ${h}">${content}</svg></div></section>`;
      })
      .join("");
    const n = s.nodes.find((n) => n.id === selectedId);
    $("#insStatus").textContent = n
      ? `#${n.id} · ${n.name} · Parent ${n.parent || "none"} · ${n.dir ? "Folder" : n.size + " B"}`
      : f.fn
        ? f.fn + "() · " + (pos + 1) + " of " + frames.length
        : "Select a node · drag to pan";
    $("#insFoot").innerHTML =
      btn("live", "Live", "", live && playing ? "chosen" : "") +
      tool("step:-1", "skip-back", "Previous step", pos <= 0) +
      tool(
        "playTrace",
        playing ? "pause" : "play",
        playing ? "Pause" : "Resume",
        false,
      ) +
      tool("step:1", "skip-forward", "Next step", pos >= frames.length - 1) +
      tool("again", "rotate-ccw", "Replay from beginning", !op) +
      `<select aria-label="Playback speed" id="insSpeed">${options(
        [0.25, 0.5, 1, 2, 4, 10].map((n) => [n, n + "×"]),
        speed,
      )}</select>` +
      '<span class="grow"></span>' +
      tool("scale:-1", "zoom-out", "Zoom out") +
      tool("scale:1", "zoom-in", "Zoom in") +
      btn("fit", "Fit") +
      btn(
        "pinView",
        locked ? "Unlock" : "Lock",
        locked ? "lock" : "lock-open",
        locked ? "chosen" : "",
      );
    $("#insSpeed").onchange = (e) => {
      speed = +e.target.value;
      schedule();
    };
    renderSide();
    fit();
    updateBadge();
    $$(".drawing", area).forEach((el, i) => {
      if (positions[i]) el.scrollTo(...positions[i]);
      if ((!autoFit || compactTree) && !selectedId)
        (
          el.querySelector(`[data-node="${f.id}"]`) ||
          el.querySelector(".active,.added,.gone")
        )?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
    });
  }
  function mount(el) {
    el.innerHTML = `<div class="viewer">
    <div class="insHead"><span id="insBadge">Live</span><strong id="insHeading"></strong><span class="grow"></span>
    ${tool("tilePair", "columns-2", "Tile Finder and Inspector")}${tool("drawer:history", "history", "Operation History")}${tool("drawer:source", "code-xml", "C source and details")}</div>
    <div id="insNav"></div><div id="insDetail"></div>
    <div class="insMain"><main id="insArea"></main><aside id="insSide" hidden></aside></div>
    <div class="insMeta"><span id="insStatus"></span><span id="insCount"></span></div>
    <div id="insFoot"></div><svg width="0" height="0" style="position:absolute">${defs}</svg></div>`;
    const area = $("#insArea");
    area.onpointerdown = (e) => {
      const d = e.target.closest(".drawing");
      if (
        e.pointerType === "touch" ||
        !d ||
        e.target.closest("[data-node],[data-fold]")
      )
        return;
      const start = [e.clientX + d.scrollLeft, e.clientY + d.scrollTop];
      d.setPointerCapture(e.pointerId);
      d.onpointermove = (p) =>
        d.scrollTo(start[0] - p.clientX, start[1] - p.clientY);
      d.onlostpointercapture = () => (d.onpointermove = null);
    };
    area.onclick = (e) => {
      const fold = e.target.closest("[data-fold]"),
        n = e.target.closest("[data-node]");
      if (fold) {
        const id = +fold.dataset.fold;
        folded.has(id) ? folded.delete(id) : folded.add(id);
        paint();
      } else if (n) {
        selectedId = +n.dataset.node;
        paint();
      }
    };
    el.onkeydown = (e) => {
      if (e.target.closest("select,input")) return;
      if (e.target.dataset.node && e.key === "Enter") {
        selectedId = +e.target.dataset.node;
        paint();
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        actions.step(e.key === "ArrowLeft" ? -1 : 1);
      }
      if (e.key === " " && !e.target.closest("button")) {
        e.preventDefault();
        actions.playTrace();
      }
    };
    el.tabIndex = 0;
    resize?.disconnect();
    resize = new ResizeObserver(() => {
      if (
        area.querySelector('[data-structure="tree"]') &&
        area.clientWidth < 540 !== compactTree
      )
        paint();
      else fit();
    });
    resize.observe(area);
    live = playing = true;
    waiting = [];
    locked = false;
    combined = false;
    side = "";
    tab = "tree";
    kindFilter = opFilter = "";
    folded.clear();
    fitEntire = false;
    autoFit = true;
    choose(null);
    sync();
  }
  function close() {
    resize?.disconnect();
    clearTimeout(playingTimer);
    playingTimer = null;
    waiting = [];
    op = null;
    frames = [];
  }
  Object.assign(actions, {
    section: (k) => {
      tab = k;
      combined = false;
      paint();
    },
    combined: () => {
      combined = !combined;
      paint();
    },
    pinView: () => {
      locked = !locked;
      if (locked) combined = false;
      paint();
    },
    drawer: (k) => {
      side = side === k ? "" : k;
      renderSide();
      fit();
    },
    record: (id) => {
      live = false;
      playing = false;
      side = "";
      choose(log.find((o) => o.id === +id));
    },
    live: () => {
      waiting = [];
      live = playing = true;
      warning = "";
      choose(null);
      sync();
    },
    playTrace: () => {
      playing = !playing;
      paint();
      if (playing && pos === frames.length - 1 && live) nextOperation();
      else schedule();
    },
    step: (d) => {
      if (!op) return;
      playing = false;
      pos = Math.max(0, Math.min(frames.length - 1, pos + +d));
      follow();
      paint();
      schedule();
    },
    again: () => {
      if (!op) return;
      live = false;
      playing = true;
      choose(op);
    },
    scale: (d) => {
      const value = +$(".board").dataset.scale;
      autoFit = false;
      zoom = Math.max(0.05, Math.min(3, value * (+d > 0 ? 1.3 : 1 / 1.3)));
      fit();
    },
    fit: () => {
      fitEntire = true;
      autoFit = true;
      fit();
    },
    tilePair: () => {
      const prev = active;
      launch("files");
      launch("inspector");
      if (innerWidth <= 720) {
        focusApp(prev === "inspector" ? "files" : "inspector");
        return;
      }
      for (const [i, k] of ["files", "inspector"].entries()) {
        const w = win(k);
        w.classList.remove("max", "full");
        w.hidden = false;
        Object.assign(w.style, {
          left: i ? "calc(45% + 4px)" : "7px",
          width: i ? "calc(55% - 11px)" : "calc(45% - 11px)",
          height: "calc(100% - 130px)",
          top: "37px",
          minWidth: "0px",
        });
      }
      focusApp("files");
    },
  });
  return { mount, close, sync, init, acceptState };
})();
