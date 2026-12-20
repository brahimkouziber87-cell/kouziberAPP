/**
 * اختبار E2E خفيف لمقاس الهاتف 390×844 وتماسك طباعة A4 وLTR للعبارات الرياضية.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('Mobile 390x844 CSS guards, F-17 LTR isolation & unified A4 12mm print margins', () => {
    const css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8');
    const prep = fs.readFileSync(path.join(ROOT, 'public/cahier-lesson-prep.js'), 'utf8');
    const weekly = fs.readFileSync(path.join(ROOT, 'public/core/weekly-report-engine.js'), 'utf8');
    const ui = fs.readFileSync(path.join(ROOT, 'public/cahier-ui-enhancements.js'), 'utf8');

    // F-16 header edge containment on 390x844
    assert.ok(css.includes('max-width: calc(100vw - 56px);'), '#headerMathSymbolsAndSvgBtn must stay inside mobile viewport');
    assert.ok(css.includes('min-height: 40px !important;'), 'mobile touch targets must be >= 40px');
    assert.ok(css.includes('bottom: 72px !important;'), 'floating voice button must clear bottom inputs on mobile');

    // F-17 dynamic checkbox LaTeX observer with dir="ltr" isolation
    assert.ok(ui.includes("span.setAttribute('dir', 'ltr');"), 'converted inline math spans must isolate dir="ltr"');
    assert.ok(ui.includes('MutationObserver'), 'checkbox LaTeX sanitizer must observe dynamic selector renders');

    // Unified A4 12mm print margins across style.css, LessonPrep & WeeklyReport
    assert.ok(css.includes('margin: 12mm;'), 'style.css @page must use 12mm margin');
    assert.ok(prep.includes('margin:12mm;'), 'cahier-lesson-prep.js @page must use unified 12mm margin');
    assert.ok(weekly.includes('margin:12mm;'), 'weekly-report-engine.js @page must use unified 12mm margin');
    assert.ok(css.includes('.print-dotted-header-label'), 'dotted header label nowrap helper must exist');
});

test('Mobile 390x844 E2E: scrollWidth <= innerWidth (skipped if Chromium unavailable)', async (t) => {
    const distServer = path.join(ROOT, 'dist/server.cjs');
    if (!fs.existsSync(distServer)) {
        t.skip('dist/server.cjs not built yet');
        return;
    }
    let puppeteer;
    try {
        puppeteer = (await import('puppeteer')).default;
    } catch {
        t.skip('puppeteer unavailable');
        return;
    }
    let browser;
    try {
        browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    } catch {
        t.skip('Chromium binary unavailable in this environment');
        return;
    }

    const port = 3199;
    const srv = spawn(process.execPath, [distServer], {
        cwd: ROOT,
        env: { ...process.env, PORT: String(port), NODE_ENV: 'production' },
        stdio: 'pipe'
    });
    try {
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('server boot timeout')), 8000);
            srv.stdout.on('data', (d) => {
                if (String(d).includes(String(port))) {
                    clearTimeout(timeout);
                    resolve();
                }
            });
            srv.once('error', reject);
        });
        const page = await browser.newPage();
        await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
        await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        const metrics = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth
        }));
        assert.ok(
            metrics.scrollWidth <= metrics.innerWidth,
            `Expected scrollWidth (${metrics.scrollWidth}) <= innerWidth (${metrics.innerWidth}) on 390x844`
        );
    } finally {
        await browser.close().catch(() => {});
        srv.kill();
    }
});
