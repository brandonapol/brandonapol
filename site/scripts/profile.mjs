// Startup profile under phone-ish CPU throttling: time to overlay hidden,
// plus the hottest functions by self time. Usage: node scripts/profile.mjs [url] [throttle]
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:4180/';
const rate = Number(process.argv[3] ?? 4);
const browser = await chromium.launch({
  executablePath: ['/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => existsSync(p)),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
const t0 = Date.now();
await page.goto(url);
await page.locator('#loading').waitFor({ state: 'hidden', timeout: 120_000 });
const total = Date.now() - t0;
const { profile } = await cdp.send('Profiler.stop');
const nav = await page.evaluate(() => JSON.stringify(performance.getEntriesByType('navigation')[0].toJSON(), ['domContentLoadedEventEnd', 'loadEventEnd']));
const dt = new Map();
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
for (let i = 0; i < profile.samples.length; i++) {
  const n = byId.get(profile.samples[i]);
  const f = n.callFrame;
  const key = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber}`;
  dt.set(key, (dt.get(key) ?? 0) + profile.timeDeltas[i] / 1000);
}
console.log(`throttle ${rate}x: overlay hidden after ${total} ms; nav ${nav}`);
for (const [k, v] of [...dt].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(v.toFixed(0).padStart(6), 'ms', k);
await browser.close();
