// Lighthouse scores for the built site, or for a live one with --url.
// node scripts/audit.mjs [--url https://example.com | --dir dist --port 4410] [--form mobile,desktop] [--runs 1] [--out report-dir] [/path/ ...]
// With several runs, the one with the median performance score is reported.
import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { existsSync } from 'node:fs';
import lighthouse, { desktopConfig } from 'lighthouse';
import puppeteer from 'puppeteer-core';
import { serve } from './serve.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string' },
    dir: { type: 'string', default: 'dist' },
    port: { type: 'string', default: '4410' },
    form: { type: 'string', default: 'mobile,desktop' },
    runs: { type: 'string', default: '1' },
    out: { type: 'string' },
  },
});
const pages = positionals.length ? positionals : ['/'];
const executablePath =
  process.env.CHROME_PATH ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find(existsSync);

const server = values.url ? null : await serve({ dir: values.dir, port: Number(values.port) });
const origin = values.url?.replace(/\/$/, '') ?? `http://localhost:${values.port}`;
const browser = await puppeteer.launch({ executablePath, headless: true });
let failed = false;

try {
  for (const path of pages) {
    for (const form of values.form.split(',')) {
      const results = [];
      for (let run = 0; run < Number(values.runs); run++) {
        const page = await browser.newPage();
        results.push(
          await lighthouse(
            `${origin}${path}`,
            { logLevel: 'error', output: 'json' },
            form === 'desktop' ? desktopConfig : undefined,
            page,
          ),
        );
        await page.close();
      }
      const speed = ({ lhr }) => lhr.categories.performance.score;
      results.sort((a, b) => speed(a) - speed(b));
      const { lhr, report } = results[results.length >> 1];
      const scores = Object.values(lhr.categories).map((category) => {
        const applicable = category.auditRefs
          .filter((ref) => ref.weight > 0)
          .map((ref) => lhr.audits[ref.id])
          .filter((audit) => audit.score !== null && audit.scoreDisplayMode !== 'notApplicable');
        if (category.id === 'agentic-browsing') {
          const passed = applicable.filter((audit) => audit.score >= 0.9).length;
          if (passed < applicable.length) failed = true;
          return `${category.id} ${passed}/${applicable.length}`;
        }
        if (category.score < 1) failed = true;
        return `${category.id} ${Math.round(category.score * 100)}`;
      });
      const metric = (id) => lhr.audits[id].displayValue;
      const spread = results.length > 1 ? ` (performance runs: ${results.map((r) => Math.round(speed(r) * 100)).join(', ')})` : '';
      console.log(`${path} ${form}: ${scores.join(' | ')}${spread}`);
      console.log(
        `  FCP ${metric('first-contentful-paint')}  LCP ${metric('largest-contentful-paint')}  TBT ${metric('total-blocking-time')}  CLS ${metric('cumulative-layout-shift')}  SI ${metric('speed-index')}`,
      );
      for (const category of Object.values(lhr.categories)) {
        for (const ref of category.auditRefs) {
          const audit = lhr.audits[ref.id];
          if (ref.weight > 0 && audit.score !== null && audit.score < 1) {
            console.log(`  - [${category.id}] ${audit.id}: ${audit.displayValue ?? audit.title}`);
          }
        }
      }
      if (values.out) {
        await mkdir(values.out, { recursive: true });
        const name = `${path.replaceAll('/', '_')}-${form}.json`;
        await writeFile(`${values.out}/${name}`, report);
      }
    }
  }
} finally {
  // Closing Chrome can stall on Windows, so do not wait for it forever.
  await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
  browser.process()?.kill();
  server?.close();
}
process.exit(failed ? 1 : 0);
