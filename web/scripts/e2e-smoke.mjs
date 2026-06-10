/**
 * E2E smoke test for the "make everything functional" pass.
 * Run: node --env-file=.env.local scripts/e2e-smoke.mjs
 */
import puppeteer from "puppeteer-core";

const BASE = "http://localhost:3000";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const STAMP = Date.now().toString().slice(-5);

let passed = 0;
let failed = 0;
function ok(name, cond, extra = "") {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name} ${extra}`);
  }
}

async function setValue(page, selector, value) {
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.evaluate(
    (sel, val) => {
      const el = document.querySelector(sel);
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    selector,
    value,
  );
}

async function clickButton(page, text, exact = false) {
  return page.evaluate(
    (t, ex) => {
      const els = [...document.querySelectorAll("button")];
      const el = els.find((e) => (ex ? e.textContent.trim() === t : e.textContent.trim().includes(t)));
      if (el) {
        el.click();
        return true;
      }
      return false;
    },
    text,
    exact,
  );
}

/** Poll the page body until `test` passes or timeout. */
async function waitForText(page, test, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const body = await page.evaluate(() => document.body.innerText);
    if (test(body)) return true;
    await new Promise((r) => setTimeout(r, 700));
  }
  return false;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  page.setDefaultTimeout(20000);

  // ---- login ---------------------------------------------------------------
  console.log("Login");
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle2" });
  await setValue(page, 'input[type="email"]', process.env.CEO_EMAIL);
  await setValue(page, 'input[type="password"]', process.env.CEO_PASSWORD);
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);
  ok("logged in", !page.url().includes("/login"), page.url());

  // ---- Topbar: live presence + working search -------------------------------
  console.log("Topbar");
  ok("live online chip appears", await waitForText(page, (b) => /\d+ online/.test(b)));
  await setValue(page, 'input[aria-label="Search"]', "payroll");
  await sleep(700);
  let found = await page.evaluate(() => document.body.innerText.includes("Payroll / Payslips"));
  ok("search dropdown finds Payroll screen", found);
  await clickButton(page, "Payroll / Payslips");
  await sleep(2500);
  ok("search navigates to /payroll", page.url().includes("/payroll"));

  // ---- AI ask ----------------------------------------------------------------
  console.log("AI Assistant");
  await page.goto(`${BASE}/ai`, { waitUntil: "networkidle2" });
  await setValue(page, 'input[aria-label="Ask the AI"]', "What is our payroll this month?");
  await clickButton(page, "Ask", true);
  ok("AI answers with live payroll figure", await waitForText(page, (b) => /Monthly payroll is \$/.test(b)));

  // ---- CEO Space ---------------------------------------------------------------
  console.log("CEO Space");
  await page.goto(`${BASE}/ceo-space`, { waitUntil: "networkidle2" });
  ok("financial stats render", await waitForText(page, (b) => /revenue \(paid\)/i.test(b) && /margin/i.test(b)));
  ok("access management renders", await waitForText(page, (b) => b.includes("Access management")));
  await clickButton(page, "New private note");
  await setValue(page, 'input[placeholder="Note title…"]', `E2E note ${STAMP}`);
  await setValue(page, "textarea", "Created by the smoke test.");
  await clickButton(page, "Save note", true);
  ok("private note saved + listed", await waitForText(page, (b) => b.includes(`E2E note ${STAMP}`)));

  // ---- Work / CRM ----------------------------------------------------------------
  console.log("Work / CRM");
  await page.goto(`${BASE}/work`, { waitUntil: "networkidle2" });
  await clickButton(page, "Add client");
  await setValue(page, 'input[placeholder="Client name…"]', `E2E Client ${STAMP}`);
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Client name…"]'));
    f.querySelector('button[type="submit"]').click();
  });
  await sleep(5000);
  await page.goto(`${BASE}/work`, { waitUntil: "networkidle2" });
  await clickButton(page, "Add deal");
  await sleep(500);
  await page.evaluate((stamp) => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Value"]'));
    const sel = f.querySelector("select");
    const opt = [...sel.options].find((o) => o.text === `E2E Client ${stamp}`);
    if (opt) {
      sel.value = opt.value;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, STAMP);
  await setValue(page, 'input[placeholder="Value"]', "7700");
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Value"]'));
    f.querySelector('button[type="submit"]').click();
  });
  ok(
    "deal created in pipeline",
    await waitForText(page, (b) => b.includes(`E2E Client ${STAMP}`) && b.includes("$7.7k")),
  );
  // move the deal along the pipeline
  await page.evaluate(() => {
    const sel = [...document.querySelectorAll('select[aria-label="Move deal"]')].at(-1);
    sel.value = "Qualified";
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await sleep(4000);
  const stageCount = await page.evaluate(() => {
    const pipes = [...document.querySelectorAll(".pipe")];
    const qualified = pipes.find((p) => p.textContent.includes("Qualified"));
    return qualified ? qualified.querySelectorAll(".deal").length : 0;
  });
  ok("deal moved to Qualified", stageCount >= 1, `qualified deals: ${stageCount}`);

  // ---- Money: invoice --------------------------------------------------------------
  console.log("Money");
  await page.goto(`${BASE}/money`, { waitUntil: "networkidle2" });
  await clickButton(page, "Create invoice");
  await sleep(500);
  await page.evaluate((stamp) => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Amount"]'));
    const sel = f.querySelector("select");
    const opt = [...sel.options].find((o) => o.text === `E2E Client ${stamp}`);
    if (opt) {
      sel.value = opt.value;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, STAMP);
  await setValue(page, 'input[placeholder="Amount"]', "1200");
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Amount"]'));
    f.querySelector('button[type="submit"]').click();
  });
  ok("invoice created for client", await waitForText(page, (b) => b.includes(`E2E Client ${STAMP}`)));
  ok("invoice status select present (CEO)", (await page.$('select[aria-label="Invoice status"]')) !== null);

  // ---- Money: expense ---------------------------------------------------------------
  await clickButton(page, "Log expense");
  await setValue(page, 'input[placeholder="Category (e.g. Travel)…"]', `E2E Expense ${STAMP}`);
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Category (e.g. Travel)…"]'));
    const amt = f.querySelector('input[placeholder="Amount"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(amt, "42");
    amt.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[placeholder="Category (e.g. Travel)…"]'));
    f.querySelector('button[type="submit"]').click();
  });
  ok("expense submitted for review", await waitForText(page, (b) => b.includes(`E2E Expense ${STAMP}`)));

  // ---- Time: clock + leave + meeting ---------------------------------------------------
  console.log("Time");
  await page.goto(`${BASE}/time`, { waitUntil: "networkidle2" });
  const clockBtn = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find(
      (x) => x.textContent.trim() === "Clock in" || x.textContent.trim() === "Clock out",
    );
    if (b) {
      const label = b.textContent.trim();
      b.click();
      return label;
    }
    return null;
  });
  const expectAfter = clockBtn === "Clock in" ? "Clock out" : "Clock in";
  let toggled = false;
  for (let i = 0; i < 20 && !toggled; i++) {
    toggled = await page.evaluate(
      (want) => [...document.querySelectorAll("button")].some((x) => x.textContent.trim() === want),
      expectAfter,
    );
    if (!toggled) await sleep(800);
  }
  ok(`clock toggled (${clockBtn} → ${expectAfter})`, toggled);
  await clickButton(page, "Schedule meeting");
  await setValue(page, 'input[placeholder="Meeting title…"]', `E2E Sync ${STAMP}`);
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[type="datetime-local"]'));
    const dt = f.querySelector('input[type="datetime-local"]');
    const v = new Date(Date.now() + 3600 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    const val = `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}T${pad(v.getHours())}:${pad(v.getMinutes())}`;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(dt, val);
    dt.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.evaluate(() => {
    const f = [...document.querySelectorAll("form")].find((x) => x.querySelector('input[type="datetime-local"]'));
    f.querySelector('button[type="submit"]').click();
  });
  ok("meeting scheduled + listed", await waitForText(page, (b) => b.includes(`E2E Sync ${STAMP}`)));

  // ---- Communication: DMs + presence -----------------------------------------------------
  console.log("Communication");
  await page.goto(`${BASE}/communication`, { waitUntil: "networkidle2" });
  ok("presence shows me online", await waitForText(page, (b) => b.includes("(you)") && /[1-9]\d* online/.test(b)));
  const opened = await page.evaluate(() => {
    const side = document.querySelector(".chat-side");
    const labels = [...side.querySelectorAll(".channel-label")];
    const dmLabel = labels.find((l) => l.textContent.includes("Direct messages"));
    const el = dmLabel?.nextElementSibling;
    if (el && el.classList.contains("channel")) {
      el.click();
      return el.textContent.trim();
    }
    return null;
  });
  await sleep(3000);
  if (opened) {
    await setValue(page, 'input[aria-label="Message"]', `DM smoke ${STAMP}`);
    await page.evaluate(() => document.querySelector("button.send").click());
    ok(`DM with ${opened}: message sent + shown`, await waitForText(page, (b) => b.includes(`DM smoke ${STAMP}`)));
  } else {
    ok("DM person available", false, "(no teammates)");
  }

  // ---- People + AI history -----------------------------------------------------------------
  console.log("People + AI history");
  await page.goto(`${BASE}/people`, { waitUntil: "networkidle2" });
  ok("joiners/leavers live panel", await waitForText(page, (b) => b.includes("Live from your employee records")));
  await page.goto(`${BASE}/ai`, { waitUntil: "networkidle2" });
  ok("AI query logged to history", await waitForText(page, (b) => b.includes("What is our payroll this month?")));
  ok(
    "activity feed picked up e2e events",
    await waitForText(page, (b) => b.includes("Deal created") || b.includes("Client added") || b.includes("Invoice")),
  );

  await browser.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error("E2E crashed:", e.message);
  process.exit(1);
});
