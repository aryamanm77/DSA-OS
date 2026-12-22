const { chromium } = require("playwright");
const { spawn } = require("node:child_process"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const root = path.resolve(__dirname, ".."),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dsa-more-"));
fs.cpSync(path.join(root, "frontend"), path.join(tmp, "frontend"), {
  recursive: true,
});
const server = spawn(
  path.join(root, process.platform === "win32" ? "dsa-os.exe" : "dsa-os"),
  ["18090"],
  { cwd: tmp, windowsHide: true },
);
let browser, p;
const check = (s, x) => {
  if (!x) throw Error(s);
  console.log("PASS  " + s);
};
server.once("exit", (code) => {
  if (code === 1) process.exitCode = 1;
});
server.stdout.once("data", async () => {
  try {
    browser = await chromium.launch({ channel: "chrome" });
    p = await browser.newPage({ viewport: { width: 1280, height: 780 } });
    p.setDefaultTimeout(9000);
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (a, sel = "") =>
      p
        .locator(sel + ' [data-act="' + a + '"]:visible')
        .first()
        .click();
    const dock = (a) => click("app:" + a, "#dock");
    const accept = () => p.click('#prompt [value="ok"]');
    const show = (s) => p.locator(s).first().waitFor();
    await p.goto("http://127.0.0.1:18090/");
    await show("#script path");
    for (let word of ["Namaste", "Namaskara", "Bonjour", "Hola"])
      await p.getByRole("img", { name: word, exact: true }).waitFor();
    check("Greeting cycle reached all five greetings", true);
    await click("setup");
    await p.fill("#username", "Student");
    await p.setInputFiles("#photo", path.join(root, "frontend/assets/bay.png"));
    await show("img.avatar");
    await p.click("#welcome .enter");
    await show("#bar img.avatar");
    await p.reload();
    await show('#script[data-word="hello"] path');
    await click("setup");
    await show("#locktime strong");
    await show("#welcome img.avatar");
    if (await p.locator("#username").count()) throw Error("Setup repeated for an existing profile");
    await p.click("#welcome .enter");
    await show("#bar img.avatar");
    check(
      "Hello on reload preserves profile picture and name",
      (await p.innerText("#bar")).includes("Student"),
    );
    await dock("files");
    await click("go:5", ".sidebar");
    await show('[data-id="12"]');
    await p.click('[data-id="12"]');
    for (const k of ["c", "v", "v"]) {
      await p.keyboard.press("Control+" + k);
      await p.waitForTimeout(350);
    }
    await show('[data-id="17"]');
    check(
      "C selects non-conflicting names for repeated copies",
      (await p.innerText(".records")).includes("Agenda.txt copy 2"),
    );
    await p.locator('[data-id="17"]').click({ button: "right" });
    await click("move", "#popup");
    await p.selectOption("#prompt select", "6");
    await accept();
    await p.locator('[data-id="17"]').waitFor({ state: "detached" });
    await click("go:6", ".sidebar");
    await show('[data-id="17"]');
    await click("back");
    await show('[data-id="12"]');
    await click("forward");
    await show('[data-id="17"]');
    check("Move and history navigation", true);
    await p.click('[data-id="17"]');
    await p.keyboard.press("Delete");
    await show(".records .empty");
    await dock("bin");
    await click("purge:17");
    await click("dismiss");
    check(
      "Cancel permanent deletion",
      await p.isVisible('[data-act="restore:17"]'),
    );
    await click("purge:17");
    await accept();
    await show("#w-bin .empty");
    check("Confirm permanent deletion", true);
    await dock("edit");
    await p.fill("#text", "Do not lose this");
    p.once("dialog", (d) => d.dismiss());
    await click("close:edit");
    check(
      "Unsaved warning allows cancellation",
      (await p.inputValue("#text")) === "Do not lose this",
    );
    p.once("dialog", (d) => d.accept());
    await click("close:edit");
    await click("user", "#bar");
    await click("logout", "#popup");
    await show("#welcome");
    check(
      "Log out preserves local profile",
      (await p.innerText("#welcome")).includes("Student"),
    );
    await p.click("#welcome .enter");
    await dock("settings");
    p.once("dialog", (d) => d.accept());
    await click("resetProfile");
    await show("#script");
    await click("setup");
    check(
      "Reset profile restores Aryaman",
      (await p.inputValue("#username")) === "Aryaman",
    );
    await p.click("#welcome .enter");
    await p.setViewportSize({ width: 390, height: 844 });
    await dock("files");
    await click("go:5", ".sidebar");
    await show('[data-id="12"]');
    await p.click('[data-id="12"]');
    await click("open:12", "#popup");
    check(
      "Phone file action opens editor",
      (await p.inputValue("#text")).includes("Create a folder"),
    );
    check("No unhandled browser exceptions", errors.length === 0);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
});
