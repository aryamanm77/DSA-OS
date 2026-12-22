// Run with Node and Playwright, with Google Chrome installed.
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dsa-test-"));
const root = path.resolve(__dirname, "..");
fs.cpSync(path.join(root, "frontend"), path.join(tmp, "frontend"), {
  recursive: true,
});
const server = spawn(
  path.join(root, process.platform === "win32" ? "dsa-os.exe" : "dsa-os"),
  ["18089"],
  { cwd: tmp, windowsHide: true },
);
let p,
  browser,
  checks = 0,
  errors = [];
const check = (s, x = true) => {
  assert.ok(x, s);
  console.log(++checks + "  PASS  " + s);
};
const click = async (a, prefix = "") =>
  p
    .locator(prefix + ' [data-act="' + a + '"]:visible')
    .first()
    .click();
const dock = (a) => click("app:" + a, "#dock");
const wait = (n) => p.waitForTimeout(n);
const shot = async (n) => {
  await p.mouse.move(11, 371);
  await wait(375);
  const opts = { path: path.join(root, "screenshots", n + ".png") };
  try {
    await p.screenshot(opts);
  } catch {
    await p.screenshot(opts);
  }
};
const shown = async (s) => p.locator(s).first().waitFor({ state: "visible" });
const content = (s) => p.locator(s).first().innerText();
const enter = async (s, v) => {
  await p.fill(s, v);
  await p.press(s, "Enter");
};
const confirm = () => p.click('#prompt [value="ok"]');
const react = async (a) => {
  const res = p.waitForResponse((r) => r.url().endsWith("/api/" + a));
  await click(a, ".focused");
  assert.equal((await res).status(), 200);
  await wait(170);
};
async function run() {
  browser = await chromium.launch({ channel: "chrome" });
  p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  p.setDefaultTimeout(9500);
  p.on("pageerror", (m) => {
    errors.push(m.message);
    console.error(m);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("http://127.0.0.1:18089/");
  await wait(170);
  const progress = await p.locator("#track i").evaluate((e) => e.offsetWidth);
  await shot("01-boot");
  check("Boot progress", progress > 0);
  const helloPath = '#script[data-word="hello"] path';
  const waitForInk = async (done) =>
    p.waitForFunction(
      ({ selector, done }) => {
        const pen = document.querySelector(selector);
        if (!pen) return false;
        const offset = parseFloat(getComputedStyle(pen).strokeDashoffset);
        return done ? Math.abs(offset) < 0.00001 : offset > 0.01 && offset < 1;
      },
      { selector: helloPath, done },
    );
  await shown(helloPath);
  await waitForInk(false);
  await waitForInk(true);
  check(
    "Hello draws a partial stroke and then finishes",
    (await p.locator("#script").isVisible()) &&
      !(await p.locator("#cover button").count()),
  );
  await shot("02-hello");
  await click("setup");
  await shot("03-profile");
  check("Default name", (await p.inputValue("#username")) === "Aryaman");
  await p.click("#welcome .enter");
  await shown("#desktop");
  await wait(810);
  const dockArtReady = () =>
    p.locator("#dock button .art").evaluateAll((images) => {
      const links = images.map((svg) =>
        svg.querySelector("use").getAttribute("href"),
      );
      const paint = [
        ...document.querySelectorAll("svg defs [fill],svg defs [stroke]"),
      ];
      return (
        images.length === 18 &&
        new Set(links).size === images.length &&
        images.every((svg) => svg.getBBox().width > 0) &&
        paint.every((node) =>
          ["fill", "stroke"].every((attribute) => {
            const value = node.getAttribute(attribute);
            return (
              !value?.startsWith("url(#") ||
              !!document.getElementById(value.slice(5, -1))
            );
          }),
        )
      );
    });
  const trashIcon = () => p.locator("#dock .art.bin use").getAttribute("href");
  check("Desktop and 18 distinct Dock icons", await dockArtReady());
  await shot("04-desktop");
  await p.screenshot({
    path: path.join(root, "screenshots/19-dock.png"),
    clip: { x: 40, y: 740, width: 1286, height: 110 },
  });
  check(
    "Finder menu bar and Apple mark",
    (await content("#bar .brand")) === "Finder" &&
      (await p.locator("#bar img[alt=Apple]").count()) === 1,
  );
  await click("system", "#bar");
  await shown("#popup [data-act=about]");
  await shot("16-apple-menu");
  await click("about", "#popup");
  check(
    "About This Mac identifies the student simulation",
    (await content("#w-settings")).includes("Virtual desktop simulation"),
  );
  await click("close:settings");
  await click("spotlight", "#bar");
  await p.fill("#spotlight input", "Agenda");
  await shown('#results [data-act="open:12"]');
  await shot("17-spotlight");
  await p.press("#spotlight input", "Enter");
  await shown("#text");
  check(
    "Spotlight opens C search result in TextEdit",
    (await p.inputValue("#text")).includes("Create a folder") &&
      (await dockArtReady()),
  );
  check(
    "Spotlight Enter leaves the opened file unmodified",
    !(await content("#filename")).includes("•"),
  );
  await click("close:edit");
  await p.locator("#w-edit").waitFor({ state: "detached" });
  await click("menu:Go", "#bar");
  await click("go:5", "#popup");
  await shown('[data-id="12"]');
  check(
    "Go menu opens Documents",
    (await content(".finderMain .toolbar h2")) === "Documents",
  );
  await click("go:3", ".sidebar");
  await click("close:files");
  await dock("files");
  await shown('[data-id="5"]');
  await shot("05-files");
  let w = p.locator("#w-files"),
    r = await w.boundingBox();
  async function drag(x, y, dx, dy) {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 5 });
    await p.mouse.up();
  }
  await drag(r.x + 190, r.y + 17, -60, 50);
  let r2 = await w.boundingBox();
  check("Drag window", r2.x < r.x - 40);
  await drag(r2.x + r2.width - 5, r2.y + r2.height - 5, 55, 40);
  check("Resize window", (await w.boundingBox()).width > r2.width + 40);
  await click("max:files");
  check("Maximize", (await w.boundingBox()).width === 1366);
  await click("max:files");
  await click("min:files");
  check("Minimize", !(await w.isVisible()));
  await dock("files");
  await click("full:files");
  await p.keyboard.press("Escape");
  check("Full screen exit", !(await p.locator(".full").count()));
  await click("new:1", "#w-files");
  await p.fill("#prompt input", "Viva");
  await confirm();
  await p.getByText("Viva", { exact: true }).dblclick();
  await shown("#w-files .empty");
  check("Create folder, open empty directory");
  await click("new:0", "#w-files");
  await p.fill("#prompt input", "Notes.txt");
  await confirm();
  await p.getByText("Notes.txt", { exact: true }).dblclick();
  await p.fill("#text", "Data Structures\nAryaman");
  await p.keyboard.press("Control+s");
  await wait(280);
  check("Editor save shortcut", (await content("#count")).includes("2 lines"));
  await click("saveAs");
  await p.fill("#prompt input", "Second.txt");
  await confirm();
  await wait(280);
  await shot("06-editor");
  await click("close:edit");
  await shown('[data-id="18"]');
  await p.locator('[data-id="18"]').click({ button: "right" });
  await click("rename", "#popup");
  await p.fill("#prompt input", "Revised.txt");
  await confirm();
  await shown("text=Revised.txt");
  check("Save As and context rename");
  await p.click('[data-id="17"]');
  await p.keyboard.down("Control");
  await p.click('[data-id="18"]');
  await p.keyboard.up("Control");
  check("Multi-selection", (await p.locator(".picked").count()) === 2);
  await p.keyboard.press("Control+c");
  await click("go:6", ".sidebar");
  await shown(".empty");
  await p.keyboard.press("Control+v");
  await shown('[data-id="20"]');
  check("Copy and paste two files");
  await p.click('[data-id="19"]');
  await p.keyboard.press("Delete");
  await wait(220);
  await dock("bin");
  await shown("#w-bin .recordRow");
  const fullTrash = await trashIcon();
  await shot("07-bin");
  await click("restore:19");
  await shown("#w-bin .empty");
  check(
    "Recycle and restore with Trash icon update",
    fullTrash === "#mac-bin-full" && (await trashIcon()) === "#mac-bin",
  );
  await click("close:bin");
  await dock("history");
  await react("undo");
  await shot("08-history");
  check(
    "Undo to redo stack",
    (await p.locator(".stackGrid .frame").count()) >= 6,
  );
  await react("redo");
  await click("close:history");
  await shown('[data-id="19"]');
  check("Redo restores file");
  await dock("term");
  await enter("#command", "mkdir Downloads/FromShell");
  await shown("text=FromShell");
  await enter("#command", "tree Downloads");
  await wait(250);
  await shot("09-terminal");
  await p.press("#command", "ArrowUp");
  check(
    "Terminal history and file sync",
    (await p.inputValue("#command")) === "tree Downloads" &&
      (await content("#output")).includes("Revised.txt"),
  );
  await click("close:term");
  await enter("#searchFiles input", "revised");
  await shown(".record small");
  check("Explorer search", (await p.locator(".record[data-id]").count()) === 1);
  await click("go:5", ".sidebar");
  await wait(170);
  await click("viewMode");
  await p.selectOption("#sortKey", "size");
  await shown(".record.head");
  check("List view and sort by size");
  await click("close:files");
  await dock("print");
  await react("enqueue");
  await p.selectOption("#printFile", "11");
  await react("enqueue");
  await react("pause");
  check(
    "Printer pause",
    await p.locator('#w-print [data-act="dequeue"]').isDisabled(),
  );
  await react("resume");
  await shot("10-printer");
  await react("dequeue");
  check(
    "Process one of two jobs",
    (await content("#w-print")).includes("Completed · 1"),
  );
  await click("close:print");
  await dock("inspector");
  await shown('.board [data-fold="5"]');
  await p.locator('.board [data-fold="5"]').click();
  check(
    "Collapse folder",
    !(await p.locator('.board [data-node="12"]').count()),
  );
  await p.locator('.board [data-fold="5"]').click();
  check("Expand branch", await p.locator('.board [data-node="12"]').count());
  await click("tilePair", "#w-inspector");
  await shown("#w-files .records");
  const left = await p.locator("#w-files").boundingBox(),
    right = await p.locator("#w-inspector").boundingBox();
  check("Finder and Inspector tiled", left.x + left.width <= right.x + 1);
  await p.selectOption("#insSpeed", "4");
  await click("go:5", "#w-files");
  await shown('#w-files [data-id="12"]');
  await enter("#searchFiles input", "Agenda");
  await shown('.board [data-node="12"] .added');
  check(
    "C search match appears in Inspector",
    (await content("#insDetail")).includes("Agenda"),
  );
  await p.selectOption("#sortKey", "name");
  await shown('[data-structure="array"]');
  await p.waitForFunction(() =>
    document.getElementById("insDetail").textContent.includes("sorted"),
  );
  check(
    "Sort follows C order",
    (await content("#insArea")).includes("Agenda.txt"),
  );
  await shot("12-sorting");
  await click("drawer:source");
  check(
    "Function reference",
    (await content("#insSide")).includes("sortFiles"),
  );
  await click("drawer:history");
  await shown('#insSide [data-act^="record:"]');
  check(
    "Ordered capture history",
    (await p.locator('#insSide [data-act^="record:"]').count()) > 10,
  );
  await p.locator('#insSide [data-act^="record:"]').first().click();
  await click("step:1");
  check("Read-only replay", (await content("#insBadge")) === "Replay");
  await click("live");
  await click("section:queue");
  check("Queue diagram", (await content("#insArea")).includes("FRONT"));
  await click("section:stacks");
  check("Vertical stacks", (await p.locator(".vessel").count()) === 2);
  await click("close:inspector");
  await click("close:files");
  await dock("launch");
  check(
    "Mac artwork library",
    (await p.locator("#launcher .library button").count()) >= 60,
  );
  await p.keyboard.press("Escape");
  await dock("settings");
  await click("settings:Appearance");
  await click("theme:1", "#w-settings");
  await click("wall:tide");
  await click("settings:About");
  await shot("14-about");
  check(
    "Dark mode, wallpaper and About",
    (await content("#w-settings")).includes("M25BCS304"),
  );
  await click("settings:System");
  await p.check("#skip");
  await p.reload();
  await shown("#welcome .enter");
  await wait(680);
  await shot("18-lock-screen");
  const pic = await p.locator("#welcome .avatar").boundingBox(),
    enterBtn = await p.locator("#welcome .enter").boundingBox();
  assert.ok(Math.abs((pic.y + enterBtn.y + enterBtn.height) / 2 - 425) < 3);
  assert.equal(await p.locator(".lockActions button").count(), 1);
  assert.equal(await p.locator("#username").count(), 0);
  check(
    "Centered profile and saved skip preference",
    await p.locator("#locktime strong").isVisible(),
  );
  check(
    "Saved profile bypasses first setup",
    !(await p.locator("#username").count()),
  );
  await p.click("#welcome .enter");
  await p.keyboard.press("Alt+Space");
  await shown("#appsearch");
  await enter("#appsearch", "Terminal");
  await shown("#command");
  check("Application launcher shortcut", await dockArtReady());
  await click("close:term");
  await click("controls", "#bar");
  await click("theme:0", "#popup");
  await p.setViewportSize({ width: 390, height: 844 });
  for (const a of [
    "files",
    "term",
    "edit",
    "history",
    "bin",
    "inspector",
    "print",
    "settings",
  ]) {
    await dock(a);
    await wait(300);
    await shown(".focused");
    if (a === "files")
      check(
        "Phone shortcut names fit",
        await p
          .locator(".sidebar button")
          .evaluateAll((bs) =>
            bs.every((b) => b.scrollWidth <= b.clientWidth + 1),
          ),
      );
    if (a === "files" || a === "inspector") await shot("15-mobile-" + a);
    if (a === "inspector") {
      check(
        "Phone tree labels stay readable",
        await p
          .locator(".board [data-node] text")
          .first()
          .evaluate((n) => n.getBoundingClientRect().height >= 11),
      );
      await p.locator('[data-act="fit"]').click();
      check(
        "Fit shows entire mobile tree",
        await p
          .locator(".drawing")
          .first()
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
      );
    }
    check(
      "Phone width " + a,
      await p
        .locator(".focused")
        .evaluate(
          (w) =>
            w.offsetWidth <= 390 && w.querySelector(".body").scrollWidth <= 390,
        ),
    );
    await click("close:" + a);
  }
  check("No browser exceptions or console errors", errors.length === 0);
  console.log(checks + " browser checks passed");
}
run()
  .catch(async (err) => {
    console.error(err, errors);
    if (p) await p.screenshot({ path: path.join(tmp, "error.png") });
    console.error(tmp);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.kill();
  });
