// Original macOS-style artwork. The library is also a folder icon picker.
// Only working local tools appear as apps. The rest are selectable artwork.
const macArt = {
  safari: ["Safari", "fefefe", "e7e7e9"],
  messages: ["Messages", "70f27b", "0fbf43"],
  mail: ["Mail", "30aaff", "1169e9"],
  maps: ["Maps", "ffffff", "ededee"],
  photos: ["Photos", "ffffff", "ededee"],
  facetime: ["FaceTime", "5bf967", "00bd3d"],
  phone: ["Phone", "5dfb69", "02c938"],
  calendar: ["Calendar", "fff", "ebebed"],
  contacts: ["Contacts", "d8d8cb", "98998f"],
  reminders: ["Reminders", "fff", "e8e8e9"],
  notes: ["Notes", "fff", "e5e5e6"],
  tv: ["Apple TV", "353538", "040404"],
  music: ["Music", "ff5d73", "ef003e"],
  games: ["Games", "ff6452", "f22523"],
  store: ["App Store", "2cb7ff", "1263f0"],
  mirror: ["iPhone Mirroring", "79adff", "355af4"],
  clock: ["Clock", "fff", "e9e9ed"],
  calculator: ["Calculator", "ddd", "999"],
  podcasts: ["Podcasts", "cc74ff", "7c0ac4"],
  books: ["Books", "ffae08", "f95203"],
  weather: ["Weather", "0388ff", "78cffb"],
  home: ["Home", "fff", "edeef2"],
  stocks: ["Stocks", "333", "090909"],
  news: ["News", "fff", "ebebed"],
  findmy: ["Find My", "d8d9da", "9ba5b8"],
  shortcuts: ["Shortcuts", "19294c", "10082e"],
  pages: ["Pages", "ffaa0a", "ff5b08"],
  numbers: ["Numbers", "54ef62", "05b63c"],
  preview: ["Preview", "8ddbff", "0c53ef"],
  activity: ["Activity Monitor", "363636", "070908"],
  quicktime: ["QuickTime Player", "fff", "e8e8ed"],
  siri: ["Siri", "3088fa", "fe4b6a"],
  passwords: ["Passwords", "202125", "000"],
  record: ["Voice Memos", "242427", "101012"],
  freeform: ["Freeform", "fff", "e4e4e8"],
  stickies: ["Stickies", "fff", "e7e7e8"],
  fontbook: ["Font Book", "ccc", "717176"],
  textbook: ["Dictionary", "fd4256", "a6001b"],
  journal: ["Journal", "302065", "0c0c2c"],
  chess: ["Chess", "333", "0c0c10"],
  tips: ["Tips", "ffdf20", "ffa600"],
  air: ["AirPort Utility", "fff", "ededed"],
  automator: ["Automator", "dfebff", "818399"],
  color: ["ColorSync Utility", "fff", "e2e3ea"],
  audio: ["Audio MIDI Setup", "444", "111"],
  disk: ["Disk Utility", "fff", "ccc"],
  capture: ["Image Capture", "83c4ff", "124e94"],
  migration: ["Migration Assistant", "eee", "aaa"],
  screenshot: ["Screenshot", "fff", "eee"],
  bluetooth: ["Bluetooth File Exchange", "18b3ff", "0557de"],
  console: ["Console", "ddd", "8e8d91"],
  sharing: ["Screen Sharing", "44bdf9", "4e51ee"],
  stick: ["Script Editor", "fff", "ccc"],
  info: ["System Information", "fff", "eee"],
  access: ["VoiceOver Utility", "ccd2d5", "7f8085"],
  magnifier: ["Magnifier", "333", "111"],
  assistant: ["Boot Camp Assistant", "fff", "aaa"],
  picker: ["Digital Color Meter", "fff", "ccc"],
  studio: ["Image Playground", "42345d", "141120"],
  freetv: ["Photo Booth", "ff605b", "cd0628"],
  compass: ["Compass", "343437", "080809"],
  filesBlue: ["Files", "fff", "eee"],
  health: ["Health", "fff", "e6e6ea"],
  translate: ["Translate", "313035", "020204"],
  wallet: ["Wallet", "38383a", "0c0d0e"],
  watch: ["Watch", "272727", "111"],
  camera: ["Camera", "e7e7eb", "b2b2b7"],
  feedback: ["Feedback Assistant", "be68ff", "6411c8"],
  clips: ["iMovie", "ab80ef", "5933b8"],
};
const extraArtwork = {
  keynote: "Keynote",
  grapher: "Grapher",
  history: "Time Machine",
};
const folderBadge = (n) => {
  const pick = prefs.folderIcons?.[n.id];
  return pick && pick.created === n.created &&
    Object.hasOwn({ ...macArt, ...extraArtwork, ...icons }, pick.art)
    ? pick.art
    : "";
};
function iconGallery() {
  return Object.entries({
    ...Object.fromEntries(Object.entries(macArt).map(([k, v]) => [k, v[0]])),
    ...extraArtwork,
  })
    .map(([id, name]) => btn("badge:" + id, art(id, 62) + esc(name)))
    .join("");
}
function buildArtwork() {
  const line = (d, color = "white", width = 5) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rect = (x, y, w, h, r, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const path = (d, fill = "white") => `<path d="${d}" fill="${fill}"/>`;
  const label = (x, y, t, s, c = "white", w = 550) =>
    `<text x="${x}" y="${y}" fill="${c}" font-family="Inter, sans-serif" font-weight="${w}" text-anchor="middle" font-size="${s}">${t}</text>`;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const radial = (n, fn) =>
    repeat(
      n,
      (i) => `<g transform="rotate(${(360 * i) / n} 54 54)">${fn(i)}</g>`,
    );
  const glyph = (name, c = "white", size = 64, width = 1.8) =>
    `<svg x="${54 - size / 2}" y="${54 - size / 2}" width="${size}" height="${size}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}" fill="none"><use href="assets/icons.svg#${name}"/></svg>`;
  const white = "url(#snowglass)",
    blue = "#177bf5",
    gray = "#686871",
    green = "#34c759",
    orange = "#ff9200",
    red = "#ff3348",
    black = "#16161b";
  const grid = repeat(4, (i) =>
    line(`M${24 + i * 20} 4v100 M4 ${24 + i * 20}h100`, "#415349", 1),
  );
  const now = new Date();
  const lens =
    dot(54, 54, 29, "#31343a") +
    dot(54, 54, 24, "#0c1b31") +
    dot(54, 54, 16, "#1d4373") +
    dot(54, 54, 11, black) +
    dot(48, 47, 5, "#c6eeffa8");
  const artwork = {
    safari:
      dot(54, 54, 40, "url(#ocean)") +
      radial(60, (i) => line("M54 17v" + (i % 5 ? 3 : 7), "#fff", 1.35)) +
      path("M21 87L49 49L87 21L59 59Z", "#fff") +
      path("M49 49L87 21L59 59Z", "#f21f30"),
    messages: path(
      "M25 87Q34 84 35 77C4 61 15 22 54 22C100 22 107 81 54 81L44 80Q36 86 25 87",
      white,
    ),
    mail:
      rect(18, 27, 72, 55, 8, white) +
      path("M19 76L49 49Q54 44 59 49L89 76Z", "#c8e6ff") +
      path("M18 34L50 61Q54 65 58 61L90 34V75H18Z", "#eff5ff99") +
      line("M19 32L50 56Q54 59 58 56L89 32", "#9ec9ff", 2.8) +
      path("M19 31Q20 27 25 27H83Q88 27 89 31L58 55Q54 58 50 55Z"),
    maps:
      rect(3, 4, 101, 100, 20, "#f3eee5") +
      path("M3 3H98V44L57 27L3 50Z", "#58c875") +
      path("M74 79H110V110H55Z", "#ffcb51") +
      path("M4 56L38 43V108H4Z", "#ff4b7f") +
      line("M2 12L108 99M43 0V111", "white", 14) +
      line("M43 0V110", "#5489f9", 10) +
      line("M72 0Q71 36 110 39", "#e3fccd", 5) +
      dot(43, 67, 25, "white") +
      dot(43, 67, 22, blue) +
      path("M42 49L57 81L43 72L29 81Z"),
    photos: radial(
      8,
      (i) =>
        `<rect x="44" y="17" width="20" height="35" rx="10" opacity=".83" fill="${["#ffae00", "#a1c900", "#34b441", "#0ea9d6", "#515aee", "#b04ecc", "#ff3250", "#ff6800"][i]}"/>`,
    ),
    facetime:
      rect(17, 32, 51, 44, 12, white) +
      path("M72 45L86 34Q91 31 91 38V70Q91 77 86 74L72 63Z"),
    phone: path(
      "M21 32Q20 26 30 22Q37 18 41 27L47 39Q49 44 41 50Q46 62 59 67Q65 59 70 61L83 68Q91 72 85 80Q80 89 72 87C49 83 24 60 21 32",
      white,
    ),
    calendar:
      label(
        54,
        27,
        now.toLocaleDateString("en-US", { weekday: "short" }),
        17,
        "#ff3932",
        630,
      ) + label(53, 85, now.getDate(), 63, black, 390),
    contacts:
      repeat(4, (i) =>
        rect(90, 13 + i * 21, 16, 23, 4, [blue, green, orange, red][i]),
      ) +
      dot(46, 54, 32, "#a19f91") +
      dot(46, 42, 12, "white") +
      path("M25 75Q26 57 46 57Q66 57 67 75Q46 91 25 75"),
    reminders: repeat(
      3,
      (i) =>
        dot(26, 30 + i * 24, 7, [blue, orange, red][i]) +
        dot(26, 30 + i * 24, 6, "white") +
        dot(26, 30 + i * 24, 4.6, [blue, orange, red][i]) +
        rect(42, 29 + i * 24, 57, 2, 1, "#c2c2c8"),
    ),
    notes:
      rect(1, 1, 106, 27, 0, "#ffcf21") +
      repeat(3, (i) => rect(18, 45 + 18 * i, 72, 1.9, 1, "#bbbcc0")),
    tv:
      `<image href="assets/logo.svg" x="14" y="35" width="33" height="40"/>` +
      label(69, 73, "tv", 51, "white", 520),
    music: path(
      "M42 72V32Q42 28 46 27L79 19Q83 18 83 23V68C83 83 59 86 59 73Q59 65 77 63V37L48 44V76C48 91 23 94 23 81Q23 73 42 72",
      white,
    ),
    games: glyph("rocket", "white", 67, 2.4),
    store: line("M47 24L79 82M61 24L28 82M20 66H88", "white", 9),
    mirror:
      rect(29, 22, 34, 58, 7, "#192990") +
      rect(44, 32, 35, 59, 8, "#bde6ff9f") +
      rect(56, 36, 11, 3, 1, "#3b55bf"),
    clock:
      dot(54, 54, 45, "white") +
      radial(60, (i) => line("M54 12v" + (i % 5 ? 2 : 5), gray, 1.3)) +
      repeat(12, (i) =>
        label(
          54 + 32 * Math.sin((i * Math.PI) / 6),
          58 - 32 * Math.cos((i * Math.PI) / 6),
          i || 12,
          10,
          black,
        ),
      ) +
      line("M32 40L54 54L78 36", black, 3.5) +
      line("M54 62V20", orange, 1.4) +
      dot(54, 54, 3, orange),
    calculator:
      rect(27, 14, 54, 80, 10, "#222") +
      rect(34, 21, 40, 12, 5, "#bbb") +
      repeat(12, (i) =>
        dot(
          40 + 14 * (i % 3),
          43 + Math.floor(i / 3) * 13,
          5,
          i % 3 === 2 ? orange : gray,
        ),
      ),
    podcasts:
      radial(1, () =>
        line("M30 78A34 34 0 1 1 78 78M40 68A21 21 0 1 1 68 68", "#fff", 4),
      ) +
      dot(54, 48, 10, white) +
      rect(45, 60, 18, 30, 8, white),
    books:
      path(
        "M17 30Q36 23 54 35Q72 23 91 30V82Q72 76 54 86Q36 76 17 82Z",
        white,
      ) + line("M54 35V85", "#ffd9b6", 1),
    weather:
      dot(65, 43, 21, "#ffda1c") +
      path(
        "M30 81C10 81 10 55 27 53C30 27 62 28 68 52C96 45 103 81 79 81Z",
        white,
      ),
    home: glyph("house", orange, 73, 3.7) + glyph("house", "#ffb400", 45, 3),
    stocks:
      grid +
      line("M4 74L23 59L37 68L50 42L65 61L85 37L106 30", "white", 3) +
      line("M50 4V104", blue, 2) +
      dot(50, 42, 7, blue),
    news: path(
      "M20 85V46L39 65V85ZM20 24H44L88 68V85H66L20 39ZM68 24H88V61L68 43Z",
      red,
    ),
    findmy:
      dot(54, 54, 39, "#0bca43") +
      radial(3, (i) =>
        line(
          "M54 " +
            (20 + 10 * i) +
            "a" +
            (34 - 10 * i) +
            " " +
            (34 - 10 * i) +
            " 0 1 1 -.01 0",
          "#94ff8f",
          2,
        ),
      ) +
      path("M54 54L38 18H70Z", "#b9ffc577") +
      dot(54, 54, 13, "white") +
      dot(54, 54, 10, blue),
    shortcuts:
      path("M14 65L54 41L94 65L54 90Z", "#08c6ef") +
      path("M14 43L54 18L94 43L54 68Z", "#ff4576cc"),
    numbers:
      repeat(4, (i) =>
        rect(
          22 + i * 17,
          74 - [34, 23, 43, 56][i],
          13,
          [34, 23, 43, 56][i],
          2,
          white,
        ),
      ) + rect(18, 78, 72, 4, 2, "white"),
    preview: rect(29, 64, 50, 29, 9, "#d6edff") + lens,
    activity:
      grid +
      line(
        "M4 61L16 67L23 18L30 89L37 60Q42 54 49 61Q54 65 60 51Q66 35 74 55Q80 70 86 57T96 62",
        "#58eca9",
        3,
      ),
    quicktime:
      dot(54, 54, 35, blue) +
      dot(54, 54, 20, "#fcfdff") +
      line("M57 56L82 82", "#1165f2", 12),
    siri:
      radial(
        6,
        (i) =>
          `<ellipse cx="54" cy="43" rx="27" ry="24" fill="${["#14d8ff", "#50ffdc", "#af40fe", "#00a4ff", "#ed30ac", "#3f56ff"][i]}" opacity=".85"/>`,
      ) + dot(54, 54, 10, white),
    passwords: repeat(
      3,
      (i) =>
        dot(32 + i * 22, 39, 13, [orange, green, blue][i]) +
        dot(32 + i * 22, 37, 5, "black") +
        rect(28 + i * 22, 49, 8, 33, 4, [orange, green, blue][i]),
    ),
    record: repeat(24, (i) => {
      let h = 6 + Math.abs(Math.sin(i * 3.8) * Math.cos(i * 0.4)) * 60;
      return rect(7 + i * 4, 54 - h / 2, 2, h, 1, i < 11 ? red : "#aaa");
    }),
    freeform:
      rect(19, 46, 44, 38, 18, "#ff5e33") +
      rect(46, 20, 40, 41, 9, "#10d3fa") +
      line("M26 69Q53 21 42 57T71 35", "#25262a", 4),
    stickies:
      rect(16, 32, 46, 42, 6, "#54c78b") +
      rect(49, 29, 44, 42, 6, "#fc65aa") +
      rect(29, 46, 46, 42, 6, "#ffdd30") +
      line("M37 58h30 M37 67h30 M37 76h12", orange, 2),
    fontbook: label(54, 77, "Aa", 45),
    textbook: label(54, 80, "A", 68),
    camera:
      rect(18, 30, 72, 54, 11, black) + rect(38, 23, 31, 16, 6, black) + lens,
    wallet: repeat(4, (i) =>
      rect(18, 25 + i * 11, 72, 32, 6, [orange, blue, green, "#16191f"][i]),
    ),
  };
  const more = {
    pages: ["pen-line"],
    journal: ["book-heart", "#b7a3ff"],
    chess: ["crown", "#fbbd52"],
    tips: ["lightbulb"],
    air: ["wifi", blue],
    automator: ["bot", "#1264bb"],
    color: ["flower-2", "#ff4976"],
    audio: ["piano"],
    disk: ["hard-drive", gray],
    capture: ["camera"],
    migration: ["arrow-right", gray],
    screenshot: ["scan", black],
    bluetooth: ["bluetooth"],
    console: ["terminal", black],
    sharing: ["monitor"],
    stick: ["scroll-text", gray],
    info: ["cpu", gray],
    access: ["accessibility", black],
    magnifier: ["search", "#fff4be"],
    assistant: ["panels-top-left", gray],
    picker: ["pipette", blue],
    studio: ["cat", "#ffbb72"],
    freetv: ["camera"],
    compass: ["compass"],
    filesBlue: ["folder", blue],
    health: ["heart", red],
    translate: ["languages"],
    watch: ["watch"],
    feedback: ["message-square-warning"],
    clips: ["star"],
  };
  for (const [id, [ic, c]] of Object.entries(more)) artwork[id] = glyph(ic, c);
  const html = Object.entries(macArt)
    .map(
      ([id, [name, top, bottom]]) =>
        `<linearGradient id="paint-${id}" x2="0" y2="1"><stop stop-color="#${top}"/><stop offset="1" stop-color="#${bottom}"/></linearGradient><g id="mac-${id}"><use href="#squircle" fill="url(#paint-${id})"/><g clip-path="url(#squircleMask)"><g filter="url(#macRelief)">${artwork[id]}</g></g><use href="#squircle" fill="none" stroke="url(#edge)" stroke-width="1.55"/></g>`,
    )
    .join("");
  document.body.insertAdjacentHTML(
    "beforeend",
    `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${html}</defs></svg>`,
  );
}
buildArtwork();
const savePrefs = () => localStorage.setItem("dsa", JSON.stringify(prefs));
actions.badge = async (id) => {
  const name = macArt[id]?.[0] || extraArtwork[id];
  const target = await ask(
    name,
    art(id, 80) +
      `<p>Use this icon for a Finder folder on this device.</p><label>Folder<select name="dest">${folders(folder)}</select></label>`,
    "Apply Icon",
  );
  if (!target) return;
  const n = node(target.dest);
  if (!n?.dir) return;
  prefs.folderIcons ??= {};
  prefs.folderIcons[n.id] = { created: n.created, art: id };
  savePrefs();
  $("#launcher").hidden = true;
  navigate(n.parent >= 3 ? n.parent : 3);
  renderDesk();
};
actions.clearArt = () => {
  delete prefs.folderIcons[selected[0]];
  savePrefs();
  renderDesk();
  renderApp("files");
};
function dockItems() {
  const pinned = [
    "files",
    "launch",
    "safari",
    "mail",
    "photos",
    "calendar",
    "reminders",
    "notes",
    "music",
    "calculator",
    "clock",
    "edit",
    "term",
    "print",
    "history",
    "inspector",
    "settings",
    "bin",
  ];
  const available =
    innerWidth <= 760
      ? [
          "files",
          "launch",
          "edit",
          "term",
          "print",
          "history",
          "inspector",
          "settings",
          "bin",
        ]
      : pinned;
  return available;
}
function localPlayer(el, audio) {
  let url;
  el.innerHTML = `<div class="localViewer">${audio ? art("music", 92) : '<img src="assets/bay.png" alt="Bay wallpaper">'}<b>${audio ? "Choose an audio file" : "Bay"}</b>${audio ? "<audio controls></audio>" : ""}<label class="photo">Open ${audio ? "audio" : "photo"}<input hidden type="file" accept="${audio ? "audio" : "image"}/*"></label></div>`;
  $("input", el).onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    $("b", el).textContent = f.name;
    $(audio ? "audio" : "img", el).src = url;
  };
  el.closest(".window").dispose = () => URL.revokeObjectURL(url);
}
const accessories = {
  safari(el) {
    el.innerHTML = `<div class="pad webStart">${art("safari", 96)}<h2>Favorites</h2><form><input type="url" required placeholder="https://example.com" aria-label="Website"><button class="primary">Open in browser</button></form><p>Websites open in a separate tab and need a connection.</p><div></div></div>`;
    const list = $(".webStart div", el),
      form = $("form", el);
    const render = () => {
      list.replaceChildren();
      (prefs.bookmarks || []).forEach((url, i) => {
        const row = document.createElement("div");
        row.className = "row";
        row.innerHTML =
          '<a target="_blank" rel="noopener noreferrer"></a><button>Remove</button>';
        const a = $("a", row);
        if (!/^https?:\/\//i.test(url)) return;
        a.href = url;
        a.textContent = url;
        $("button", row).onclick = () => {
          prefs.bookmarks.splice(i, 1);
          savePrefs();
          render();
        };
        list.append(row);
      });
    };
    render();
    form.onsubmit = (e) => {
      e.preventDefault();
      const u = new URL($("input", form).value);
      if (!["http:", "https:"].includes(u.protocol))
        return notice("Use an HTTP or HTTPS address.", "safari");
      prefs.bookmarks = [
        ...new Set([u.href, ...(prefs.bookmarks || [])]),
      ].slice(0, 40);
      savePrefs();
      render();
      window.open(u.href, "_blank", "noopener,noreferrer");
    };
  },
  mail(el) {
    el.innerHTML =
      '<div class="pad draft"><h2>New Message</h2><input placeholder="To" aria-label="Recipient"><input placeholder="Subject" aria-label="Subject"><textarea placeholder="Message" aria-label="Message"></textarea><small>Saved locally · export a draft to open in a mail app.</small><button class="primary">Save draft as .eml</button></div>';
    const fields = $$("input,textarea", el);
    fields.forEach((input, i) => {
      input.value = prefs.draft?.[i] || "";
      input.oninput = () => {
        prefs.draft = fields.map((t) => t.value);
        savePrefs();
      };
    });
    $("button", el).onclick = () => {
      const [to, subject, text] = fields.map((x) => x.value),
        a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(
          [
            `To: ${to}\r\nSubject: ${subject}\r\nX-Unsent: 1\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${text}`,
          ],
          { type: "message/rfc822" },
        ),
      );
      a.download = "Draft.eml";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    };
  },
  photos: (el) => localPlayer(el, false),
  music: (el) => localPlayer(el, true),
  calendar(el) {
    let d = new Date();
    d.setDate(1);
    function month() {
      let n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      el.innerHTML = `<div class="pad"><div class="row"><h2 class="grow">${d.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2><button aria-label="Previous month">◀</button><button>Today</button><button aria-label="Next month">▶</button></div><div class="month">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => "<b>" + day + "</b>").join("")}${"<span></span>".repeat(d.getDay())}${Array.from({ length: n }, (_, i) => `<span class="${new Date(d.getFullYear(), d.getMonth(), i + 1).toDateString() === new Date().toDateString() ? "chosen" : ""}">${i + 1}</span>`).join("")}</div></div>`;
      $$("button", el).forEach(
        (b, i) =>
          (b.onclick = () => {
            d =
              i === 1
                ? new Date()
                : new Date(d.getFullYear(), d.getMonth() + i - 1, 1);
            d.setDate(1);
            month();
          }),
      );
    }
    month();
  },
  reminders(el) {
    const list = (prefs.todos ??= []);
    el.innerHTML =
      '<div class="pad"><h2>Reminders</h2><form class="row"><input class="grow" aria-label="Reminder" required maxlength="150" placeholder="New reminder"><button class="primary">Add</button></form><div id="toDo"></div></div>';
    const show = () => {
      $("#toDo").innerHTML = list
        .map(
          (r, i) =>
            `<div class="recordRow"><input aria-label="Complete" type="checkbox" ${r.done ? "checked" : ""}><span class="grow">${esc(r.title)}</span><button>Remove</button></div>`,
        )
        .join("");
      $$(".recordRow", el).forEach((r, i) => {
        $("input", r).onchange = (e) => {
          list[i].done = e.target.checked;
          savePrefs();
        };
        $("button", r).onclick = () => {
          list.splice(i, 1);
          savePrefs();
          show();
        };
      });
    };
    $("form", el).onsubmit = (e) => {
      e.preventDefault();
      const t = $("form input", el);
      list.push({ title: t.value, done: false });
      t.value = "";
      savePrefs();
      show();
    };
    show();
  },
  notes(el) {
    el.innerHTML =
      '<div class="pad draft"><h2>Notes</h2><small>Quick note · saved in this browser</small><textarea maxlength="16000" aria-label="Note" placeholder="Start typing…"></textarea><button class="primary">Save a copy in Documents</button></div>';
    const field = $("textarea", el);
    field.value = prefs.quickNote || "";
    field.oninput = () => {
      prefs.quickNote = field.value;
      savePrefs();
    };
    $("button", el).onclick = async () => {
      const result = await ask(
        "Save note",
        '<label>Name<input name="title" required maxlength="80" value="Note.txt"></label>',
        "Save",
      );
      if (result)
        try {
          await act("create", {
            parent: 5,
            name: result.title,
            text: field.value,
          });
          notice("Saved in Documents", "notes");
        } catch (e) {
          notice(e.message, "notes");
        }
    };
  },
  clock(el) {
    el.innerHTML =
      '<div class="localViewer"><h1></h1><select aria-label="Time zone"></select></div>';
    const z = $("select", el),
      zones = Array.from(
        new Set([
          Intl.DateTimeFormat().resolvedOptions().timeZone,
          "Asia/Kolkata",
          "Europe/London",
          "America/New_York",
          "America/Los_Angeles",
          "Asia/Tokyo",
          "Australia/Sydney",
          "UTC",
        ]),
      );
    z.innerHTML = options(
      zones.map((k) => [k, k]),
      zones[0],
    );
    const render = () =>
      ($("h1", el).textContent = new Date().toLocaleTimeString("en-US", {
        timeZone: z.value,
      }));
    z.onchange = render;
    render();
    const timer = setInterval(render, 1000);
    win("clock").dispose = () => clearInterval(timer);
  },
  calculator(el) {
    let value = "0",
      pending = null,
      previous = 0,
      fresh = true;
    el.innerHTML =
      '<div class="calc"><output>0</output>' +
      [
        "AC",
        "±",
        "%",
        "÷",
        "7",
        "8",
        "9",
        "×",
        "4",
        "5",
        "6",
        "−",
        "1",
        "2",
        "3",
        "+",
        "0",
        ".",
        "⌫",
        "=",
      ]
        .map((t) => "<button>" + t + "</button>")
        .join("") +
      "</div>";
    const op = {
      "+": (x, y) => x + y,
      "−": (x, y) => x - y,
      "×": (x, y) => x * y,
      "÷": (x, y) => x / y,
    };
    $$("button", el).forEach(
      (b) =>
        (b.onclick = () => {
          const t = b.textContent;
          if (t === "AC") {
            value = "0";
            previous = 0;
            pending = null;
            fresh = true;
          } else if (t === "±") value = String(-Number(value));
          else if (t === "%") value = String(Number(value) / 100);
          else if (t === "⌫") value = value.slice(0, -1) || "0";
          else if (t in op || t === "=") {
            if (pending && !fresh)
              value = String(
                +op[pending](previous, Number(value)).toPrecision(12),
              );
            previous = +value;
            pending = t === "=" ? null : t;
            fresh = true;
          } else {
            if (fresh) value = "0";
            fresh = false;
            if (t === "." && !value.includes(".")) value += ".";
            else if (t !== "." && value.length < 14)
              value = (value === "0" ? "" : value) + t;
          }
          $("output", el).textContent = Number.isFinite(+value)
            ? value
            : "Error";
        }),
    );
  },
};
for (const k of Object.keys(accessories)) icons[k] = macArt[k][0];

window.addEventListener("resize", () => {
  if (data && !$("#desktop").hidden) renderDesk();
});
