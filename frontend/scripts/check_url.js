const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
  const url = process.argv[2] || 'http://localhost:5173/';
  const outScreenshot = process.argv[3] || 'runtime_screenshot.png';

  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  const logs = [];

  page.on('console', (msg) => {
    try {
      logs.push({ type: 'console', text: msg.text(), location: msg.location() });
    } catch (e) {
      logs.push({ type: 'console', text: String(msg) });
    }
  });

  page.on('pageerror', (err) => {
    logs.push({ type: 'pageerror', text: err.message, stack: err.stack });
  });

  page.on('requestfailed', (req) => {
    const f = req.failure() || {};
    logs.push({ type: 'requestfailed', url: req.url(), errorText: f.errorText || f.message || '' });
  });

  page.on('response', (res) => {
    const status = res.status();
    if (status >= 400) {
      logs.push({ type: 'responseError', url: res.url(), status });
    }
  });

  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
  } catch (err) {
    logs.push({ type: 'navigationError', text: err.message });
  }

  
  await new Promise((res) => setTimeout(res, 1000));

  try {
    await page.screenshot({ path: outScreenshot, fullPage: true });
    logs.push({ type: 'screenshot', path: outScreenshot });
  } catch (err) {
    logs.push({ type: 'screenshotError', text: err.message });
  }

  await browser.close();

  const summary = { url, timestamp: new Date().toISOString(), logs };
  const out = 'runtime_check_report.json';
  fs.writeFileSync(out, JSON.stringify(summary, null, 2));
  console.log('Wrote report to', out);
  console.log('Logs:');
  logs.forEach((l) => console.log(JSON.stringify(l)));
  process.exit(0);
})();
