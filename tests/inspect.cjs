const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  os = require("os"),
  path = require("path"),
  { spawn } = require("child_process");
const root = path.resolve(__dirname, ".."),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mac-inspect-")),
  port = 18092,
  url = "http://127.0.0.1:" + port;
fs.cpSync(path.join(root, "frontend"), path.join(tmp, "frontend"), {
  recursive: true,
});
const start = () =>
  spawn(
    path.join(root, process.platform === "win32" ? "dsa-os.exe" : "dsa-os"),
    [String(port)],
    { cwd: tmp, windowsHide: true },
  );
let server = start(),
  browser,
  p;
const errors = [];
const wait = (n) => p.waitForTimeout(n),
  l = (s) => p.locator(s),
  visible = (s) => l(s).first().waitFor(),
  click = (a, area = "") =>
    l(area + ' [data-act="' + a + '"]:visible')
      .first()
      .click(),
  dock = (a) => click("app:" + a, "#dock");
const shot = async (name) => {
  await p.mouse.move(9, 190);
  await wait(480);
  const opts = { path: path.join(root, "screenshots", name + ".png") };
  await p.screenshot(opts).catch(() => p.screenshot(opts));
};
const enter = async (s, v) => {
  await p.fill(s, v);
  await p.press(s, "Enter");
};
async function api(op, args = {}) {
  const r = await fetch(url + "/api/" + op, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  return r.json();
}
async function launch() {
  browser = await chromium.launch({ channel: "chrome" });
  p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  p.setDefaultTimeout(14000);
  await p.goto(url);
  await visible("#script path");
  await p.keyboard.press("Enter");
  await p.click("#welcome .enter");
  await visible("#dock");
  await wait(950);
}
async function run() {
  await launch();

  function check(s, v = true) {
    assert.ok(v, s);
    console.log("PASS ", s);
  }
  const key = async (s) => p.keyboard.press(s);
  const showOp = async (op) =>
    p.waitForFunction(
      (k) =>
        document.querySelector("#insHeading")?.textContent.endsWith("·  " + k),
      op,
    );
  const end = async () =>
    p.waitForFunction(() => {
      const s = document
        .getElementById("insStatus")
        .textContent.match(/(\d+) of (\d+)/);
      return s && s[1] === s[2];
    });
  const stage = async (op) => {
    await showOp(op);
    await end();
  };
  const state = async () => (await api("state")).data;
  const file = async (name, dir) => {
    await click("new:" + (dir ? 1 : 0), "#w-files");
    await enter("#prompt input", name);
    await l("#w-files .record").filter({ hasText: name }).first().waitFor();
  };
  await dock("launch");
  await shot("22-launchpad");
  const count = await l(".library button").count();
  check("Icon library with " + count + " choices", count >= 60);
  await p.fill("#appsearch", "Messages");
  await click("badge:messages");
  await p.selectOption("#prompt select", "5");
  await p.click('#prompt [value="ok"]');
  await visible('#w-files [data-id="5"] .art.messages');
  await l('#w-files [data-id="5"]').click({ button: "right" });
  await click("clearArt", "#popup");
  await visible('#w-files [data-id="5"] .fileart');
  check(
    "Choose folder artwork and restore the original",
    await l('#w-files [data-id="5"] .fileart').count(),
  );
  await click("close:files");
  for (const a of [
    "mail",
    "photos",
    "music",
    "calendar",
    "calculator",
    "clock",
    "safari",
    "reminders",
    "notes",
  ]) {
    await dock(a);
    await visible("#w-" + a + " .body");
    if (a === "calculator") {
      for (const c of ["2", "+", "3", "="])
        await l(".calc").getByText(c, { exact: true }).click();
      assert.equal(await l(".calc output").innerText(), "5");
    }
    if (a === "reminders") {
      await enter("#w-reminders form input", "Exam");
      await visible("#toDo button");
      await l("#toDo button").click();
    }
    assert.ok(await l("#w-" + a + " .body > *").count());
    await click("close:" + a);
  }
  check(
    "All nine local tools open and close, calculator and reminders respond",
  );
  await dock("inspector");
  await shot("11-inspector");
  await click("tilePair", "#w-inspector");
  await shot("23-tiled");
  await p.selectOption("#insSpeed", "4");
  await click("go:5", "#w-files");
  await stage("open");
  await file("Practical", true);
  await stage("create");
  await click("section:tree");
  await shot("25-tree");
  check(
    "Real directory in tree",
    (await l("#insArea").textContent()).includes("Practical"),
  );
  await file("Draft.txt");
  await stage("create");
  await shot("24-change");
  check(
    "Actual file and stack push",
    (await l("#insArea").textContent()).includes("Draft.txt"),
  );
  await click("drawer:source");
  await shot("26-source");
  await click("drawer:source");
  await click("combined");
  await p.locator('#w-files [data-id="17"]').click();
  await key("Delete");
  await stage("delete");
  check(
    "One delete affects three panels",
    (await l(".boardPanel").count()) === 3,
  );
  await shot("27-combined");
  await click("section:list");
  await shot("28-linked-list");
  check(
    "Connected list with real path and null",
    (await l("#insArea").textContent()).includes("NULL") &&
      (await l("#insArea").textContent()).includes("Documents"),
  );
  await click("pinView");
  await dock("bin");
  await click("restore:17", "#w-bin");
  await stage("restore");
  check(
    "Locked view continues capturing",
    await l('[data-structure="list"]').count(),
  );
  await click("close:bin");
  await click("pinView");
  await click("playTrace");
  const before = await l("#insHeading").textContent();
  await file("WhilePaused.txt");
  check(
    "Paused view does not block Finder",
    before === (await l("#insHeading").textContent()) &&
      (await state()).nodes.some((n) => n.name === "WhilePaused.txt"),
  );
  await click("playTrace");
  await stage("create");
  const raw = JSON.stringify(await state());
  await click("again");
  await wait(900);
  check(
    "Replay leaves C state unchanged",
    JSON.stringify(await state()) === raw,
  );
  await click("live");
  await dock("term");
  await enter("#command", "mkdir Downloads/Journal");
  await stage("create");
  check(
    "Terminal change auto-received",
    (await l("#insHeading").textContent()).includes("Terminal"),
  );
  await enter("#command", "mkdir Downloads/Journal");
  await visible("#insDetail.problem");
  check(
    "Actual duplicate error surfaced",
    (await l("#insDetail").textContent()).includes("already"),
  );
  await click("close:term");
  await click("drawer:history");
  await p.selectOption("#ikind", "queue");
  check("History filter", !(await l("#insSide button").count()));
  await p.selectOption("#ikind", "tree");
  await p.selectOption("#iop", "delete");
  await l("#insSide button").first().click();
  await click("step:1");
  check(
    "History selection and stepping",
    (await l("#insHeading").textContent()).includes("delete"),
  );
  await click("live");
  await click("section:queue");
  await api("enqueue", { id: 11, source: "Print Center" });
  await api("enqueue", { id: 12, source: "Print Center" });
  await p.waitForFunction(() =>
    document.querySelector("#insArea").textContent.includes("Agenda.txt"),
  );
  await shot("29-queue");
  check(
    "Other client synchronizes",
    (await l("#insArea").textContent()).includes("REAR"),
  );
  await api("dequeue", { source: "Print Center" });
  await stage("dequeue");
  check(
    "Queue removal",
    !(await l("#insArea").textContent()).includes("Tree notes"),
  );
  await click("close:inspector");
  await api("create", { name: "WhileClosed", dir: 1, parent: 5 });
  await wait(1900);
  await dock("inspector");
  await visible("#insArea");
  check(
    "Open later reads actual current tree",
    (await l("#insArea").textContent()).includes("WhileClosed"),
  );
  await click("drawer:history");
  await p.locator("#insSide button").first().waitFor();
  check(
    "Recent operation retained",
    (await l("#insSide").innerText()).includes("WhileClosed"),
  );
  await click("drawer:history");
  await click("controls", "#bar");
  await click("theme:1", "#popup");
  await click("section:stacks");
  await shot("30-stacks-dark");
  check("Dark appearance", (await l("body.dark .vessel").count()) === 2);
  await click("section:tree");
  await click("scale:1");
  await click("fit");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("tilePair", "#w-inspector");
  await visible("#w-files.focused");
  await dock("inspector");
  check(
    "Phone switching and continuous capture",
    await l("#w-inspector.focused").count(),
  );
  await new Promise((resolve) => {
    server.once("exit", resolve);
    server.kill();
  });
  await p.getByText("Reconnecting…", { exact: true }).waitFor();
  server = start();
  await p.waitForFunction(() =>
    document.getElementById("insCount").textContent.includes("synchronized"),
  );
  check(
    "Reconnection obtains persisted state",
    (await l("#insArea").textContent()).includes("WhileClosed"),
  );
  check(
    "No unexpected exceptions",
    errors.filter(
      (e) =>
        !e.includes("ERR_CONNECTION_REFUSED") &&
        !e.includes("ERR_CONNECTION_RESET"),
    ).length === 0,
  );
}
run()
  .catch(async (e) => {
    console.error(e);
    if (p) await p.screenshot({ path: path.join(tmp, "error.png") });
    console.log(tmp);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.kill();
  });
