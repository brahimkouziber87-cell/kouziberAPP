import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('All-tabs deep audit: cross-tab event bridges, QR pass button, dropdown sync, PDF filters, PWA banners, and lazy proxies', () => {
  const appSrc = read('public/app.js');
  const analysisSrc = read('src/Analysis.tsx');
  const annualCmpSrc = read('src/AnnualRechartsComparison.tsx');
  const pwaAppSrc = read('src/App.tsx');
  const chunkedPdfSrc = read('public/chunked-pdf-engine.js');
  const lazyLoaderSrc = read('public/lazy-cdn-loader.js');
  const distSrc = read('public/distance-teaching.js');

  // 1. Annual/Analysis tab: openAiRemediationTab event bridge must be handled & cleaned up in Analysis.tsx
  assert.ok(analysisSrc.includes("window.addEventListener('openAiRemediationTab', handleOpenAiRemediation as EventListener)"), 'Analysis.tsx must listen to openAiRemediationTab');
  assert.ok(analysisSrc.includes("window.removeEventListener('openAiRemediationTab', handleOpenAiRemediation as EventListener)"), 'Analysis.tsx must clean up openAiRemediationTab listener');

  // 2. Annual Recharts comparison must listen to globalClassSynced (visibility-gated)
  assert.ok(annualCmpSrc.includes("window.addEventListener('globalClassSynced', onPassiveEvent)"), 'AnnualRechartsComparison.tsx must listen to globalClassSynced');
  assert.ok(annualCmpSrc.includes("window.removeEventListener('globalClassSynced', onPassiveEvent)"), 'AnnualRechartsComparison.tsx must clean up globalClassSynced listener');

  // 3. Global navigation: switchTab must dispatch tabSwitched for voice-search.js
  assert.ok(appSrc.includes("window.dispatchEvent(new CustomEvent('tabSwitched', { detail: { tab } }))"), 'switchTab must dispatch tabSwitched event');

  // 4. Student QR pass button must invoke switchPortfolioTab (not non-existent switchPortfolioModalTab)
  assert.equal(appSrc.includes('switchPortfolioModalTab'), false, 'broken switchPortfolioModalTab reference must not exist');
  assert.ok(appSrc.includes("if(typeof switchPortfolioTab==='function') switchPortfolioTab('qrpass')"), 'QR pass button must call switchPortfolioTab');

  // 5. syncAllTabsClassDropdowns must target real Evolution & Impact dropdown IDs
  assert.ok(appSrc.includes("document.getElementById('dashEvolutionClassFilter')"), 'syncAllTabsClassDropdowns must refresh dashEvolutionClassFilter');
  assert.ok(appSrc.includes("document.getElementById('selImpactClass')"), 'syncAllTabsClassDropdowns must refresh selImpactClass');

  // 6. Manual class sort buttons must not emit duplicate style attributes
  assert.equal(appSrc.includes('disabled style="opacity: 0.5"\' : \'\'} style='), false, 'renderManualClassSort must not output duplicate style attributes');

  // 7. Chunked all-classes attendance PDF export must honor reportDateFrom / reportDateTo
  assert.ok(chunkedPdfSrc.includes("document.getElementById('reportDateFrom')?.value"), 'chunked-pdf-engine must read reportDateFrom');
  assert.ok(chunkedPdfSrc.includes("document.getElementById('reportDateTo')?.value"), 'chunked-pdf-engine must read reportDateTo');

  // 8. PWA install banners on Android/iOS must respect !isInstalled && !dismissed even when offline
  assert.ok(pwaAppSrc.includes('{!isInstalled && !dismissed && !isInstallable && isAndroid && ('), 'Android PWA banner must respect isInstalled and dismissed');
  assert.ok(pwaAppSrc.includes('{!isInstalled && !dismissed && isIOS && ('), 'iOS PWA banner must respect isInstalled and dismissed');

  // 9. Lazy loader must not register orphaned openExamReportModal proxy
  assert.equal(lazyLoaderSrc.includes("registerLazyProxy('openExamReportModal'"), false, 'dead openExamReportModal proxy must be removed');

  // 10. Whiteboard 3D solids studio escapes description consistently
  assert.ok(distSrc.includes('${window.escapeHtml(s.desc)}'), 'whiteboard 3D solid card description must be escaped');
});

test('From-scratch audit: security hardening (URL redirect, SVG attrs, CSV formulas, LaTeX, WS rooms, Electron) and lightweight timer/visibility guards', () => {
  const appSrc = read('public/app.js');
  const lucideSrc = read('public/lucide-icons.js');
  const latexSrc = read('public/cahier-latex-export.js');
  const manualCahierSrc = read('public/cahier-manual-tools.js');
  const examAlertsSrc = read('public/smart-exam-alerts.js');
  const resourcesSrc = read('public/resources.js');
  const weeklySrc = read('public/weekly-absence-summary.js');
  const structuredSrc = read('public/structured-cahier-selector.js');
  const serverSrc = read('server.ts');
  const electronMainSrc = read('electron/main.cjs');
  const dashSrc = read('src/DashboardView.tsx');
  const annualCmpSrc = read('src/AnnualRechartsComparison.tsx');
  const weekdaySrc = read('src/WeekdayAbsenceDistributionCard.tsx');
  const roadmapSrc = read('src/StrategicRoadmapSuite.tsx');

  // 1. safeOpenExternalLink must delegate to openSafeExternalUrl (no raw window.location.href = url)
  assert.equal(appSrc.includes('window.location.href = url;'), false, 'raw window.location.href = url fallback must be removed');
  assert.ok(appSrc.includes("const isSameOriginBlob = parsed.protocol === 'blob:'"), 'openSafeExternalUrl must safely allow same-origin blob URLs');

  // 2. Shared csvSafeCell formula-injection neutralization across CSV exports
  assert.ok(appSrc.includes('window.csvSafeCell = function(val)'), 'app.js must expose shared csvSafeCell helper');
  assert.ok(appSrc.includes('window.csvSafeCell(cell || \'\')'), 'student list CSV fallback must use csvSafeCell');
  assert.ok(resourcesSrc.includes('window.csvSafeCell'), 'tutoring CSV export must neutralize formulas');
  assert.ok(weeklySrc.includes('window.csvSafeCell'), 'weekly absence CSV export must neutralize formulas');
  assert.ok(structuredSrc.includes('window.csvSafeCell'), 'Massar cahier CSV export must neutralize formulas');

  // 3. Lucide SVG renderer escapes attributes and rejects unsafe CSS
  assert.ok(lucideSrc.includes('function _escapeLucideAttr'), 'lucide-icons.js must escape SVG attributes');
  assert.ok(lucideSrc.includes('javascript:|@import|behavior'), 'lucide-icons.js must reject dangerous style directives');

  // 4. LaTeX FORBIDDEN_MATH blocks extended TeX primitives
  assert.ok(latexSrc.includes('InputIfFileExists') && latexSrc.includes('ShellEscape') && latexSrc.includes('scantokens'), 'LaTeX export must block extended TeX command injection primitives');

  // 5. WebSocket /ws/whiteboard enforces peer cap, rate limit, prototype-key stripping, and teacher hijack guard
  assert.ok(serverSrc.includes('WB_MAX_PEERS_PER_ROOM'), 'WS whiteboard must cap peers per room');
  assert.ok(serverSrc.includes('WB_MSG_RATE_MAX'), 'WS whiteboard must rate-limit incoming socket messages');
  assert.ok(serverSrc.includes('stripDangerousKeysDeep'), 'WS whiteboard must strip __proto__/constructor/prototype keys');
  assert.ok(serverSrc.includes('const existingTeacher ='), 'WS whiteboard must prevent secondary teacher takeover');

  // 6. Electron save-backup-file sanitizes defaultFilename
  assert.ok(electronMainSrc.includes('path.basename(String(defaultFilename))'), 'Electron save-backup-file must sanitize defaultFilename with path.basename');

  // 7. Duplicate escapeHtml removed in app.js
  assert.equal(appSrc.includes('function escapeHtml(str)'), false, 'duplicate function escapeHtml declaration in app.js should be removed');

  // 8. Lightweight timer & hidden-tab guards
  assert.ok(appSrc.includes('var _lastHeaderLiveDateKey = \'\';'), 'header clock must cache minute key to avoid per-second DOM overwrites');
  assert.ok(appSrc.includes('window._headerLiveDateTimer = setInterval(updateHeaderLiveDate, 15000);'), 'header clock interval must not tick every 1 second');
  assert.ok(examAlertsSrc.includes('_lastExamHeaderOnlyTickAt'), 'smart-exam-alerts must throttle header-only countdown updates when no card is visible');
  assert.ok(manualCahierSrc.includes('if (!host || isElementHiddenByDisplay(host)) return;'), 'cahier-manual-tools must skip hidden live preview renders');
  assert.ok(dashSrc.includes('let pendingHiddenSync = false;') && dashSrc.includes('15000'), 'DashboardView must defer hidden dbUpdated sync and relax fallback polling');
  assert.ok(annualCmpSrc.includes('pendingSyncRef'), 'AnnualRechartsComparison must visibility-gate dbUpdated renders');
  assert.ok(weekdaySrc.includes('pendingSyncRef'), 'WeekdayAbsenceDistributionCard must visibility-gate dbUpdated renders');
  assert.ok(roadmapSrc.includes('scheduleSecurityRefresh') && roadmapSrc.includes('pendingSyncRef'), 'StrategicRoadmapSuite must debounce and visibility-gate storage/db refreshes');
});

test('Zero-reset & clean start purification: bumped reset key, full IndexedDB wipe, beforeunload wipe guard, and clean empty charts', () => {
  const appSrc = read('public/app.js');
  const idbEngineSrc = read('src/services/indexedDbEngine.ts');
  const annualCmpSrc = read('src/AnnualRechartsComparison.tsx');

  // 1. Fresh unified zero-reset version key across BOTH index.html & app.js (prevents reload ping-pong wipe loop)
  const indexHtmlSrc = read('index.html');
  assert.ok(appSrc.includes("const APP_CLEAN_ZERO_RESET_KEY = 'app_zero_reset_v2026_12_13_v2';"), 'APP_CLEAN_ZERO_RESET_KEY must be bumped to unified v2 key');
  assert.ok(indexHtmlSrc.includes("var ZERO_RESET_KEY = 'app_zero_reset_v2026_12_13_v2';"), 'index.html ZERO_RESET_KEY must match APP_CLEAN_ZERO_RESET_KEY verbatim');
  assert.equal(appSrc.includes('app_zero_reset_v2026_11_21'), false, 'stale hardcoded app_zero_reset_v2026_11_21 key must not remain in wipe handlers');

  // 2. MathPedagogicalSystemIDB defines STORE_CHUNKS / STORE_BACKUPS and deletes every IndexedDB used across the system
  assert.ok(appSrc.includes("STORE_CHUNKS: 'db_chunks'"), 'MathPedagogicalSystemIDB must define STORE_CHUNKS');
  assert.ok(appSrc.includes("STORE_BACKUPS: 'compact_backups'"), 'MathPedagogicalSystemIDB must define STORE_BACKUPS');
  assert.ok(appSrc.includes("'AlMoumenPedagogicalDB_v1'"), 'clearAll must delete AlMoumenPedagogicalDB_v1');
  assert.ok(appSrc.includes("'MathInteractiveWhiteboardDB'"), 'clearAll must delete MathInteractiveWhiteboardDB');
  assert.ok(appSrc.includes("'SchoolLibraryLocalFiles'"), 'clearAll must delete SchoolLibraryLocalFiles');

  // 3. Factory wipe guards against beforeunload re-save, clears sessionStorage, and disconnects modular Firebase + server vault session
  const fbSetupSrc = read('public/firebase-setup.js');
  assert.ok(appSrc.includes('window._isWipingApp = true;'), 'factory wipe must set _isWipingApp guard');
  assert.ok(appSrc.includes('await window.handleDriveLogoutSilently();'), 'factory wipe must sign out modular Firebase Auth and server vault');
  assert.ok(fbSetupSrc.includes('window.handleDriveLogoutSilently = async () => {') && fbSetupSrc.includes('try { await signOut(auth); }'), 'handleDriveLogoutSilently must await modular signOut(auth)');
  assert.ok(fbSetupSrc.includes("fields=files(id)&pageSize=25"), 'deleteCloudBackup must delete all matching app_backup.json copies in Google Drive');
  assert.ok(idbEngineSrc.includes('(window as any)._isWipingApp || (window as any)._isApplyingCloudRestore'), 'indexedDbEngine must skip writes while wiping or restoring');

  // 4. AnnualRechartsComparison defaults to clean empty state (no automatic fake classes/grades)
  assert.ok(annualCmpSrc.includes('const [showPreviewDemo, setShowPreviewDemo] = useState<boolean>(false);'), 'AnnualRechartsComparison must default showPreviewDemo to false');
  assert.ok(annualCmpSrc.includes('{isFallback && !showPreviewDemo ? ('), 'AnnualRechartsComparison must render clean empty state when no real data exists');

  // 5. Local JSON import atomically persists to localStorage + IndexedDB before reload
  assert.ok(appSrc.includes('await window.replaceInMemoryAndIndexedDbForRestore(sanitizedImport);'), 'executePendingImport must atomically persist imported backup before reload');
});

test('Gmail linking & secret cloud sync PIN reliability: env sanitization, Firebase ID token vault auth, and responsive OAuth/PIN UX', () => {
  const serverSrc = read('server.ts');
  const standaloneSrc = read('standalone-server.cjs');
  const fbSetupSrc = read('public/firebase-setup.js');
  const cssSrc = read('public/style.css');

  // 1. Server sanitizes quoted/malformed Secrets for OAuth Client ID and Allowed Emails
  assert.ok(serverSrc.includes('const sanitizeEnvToken ='), 'server.ts must sanitize quoted env secrets');
  assert.ok(serverSrc.includes(".includes('.apps.googleusercontent.com')"), 'server.ts must validate Google OAuth Client ID format before exposing it');
  assert.ok(serverSrc.includes('/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/'), 'server.ts must filter non-email values from CLOUD_SYNC_ALLOWED_EMAILS');
  assert.ok(standaloneSrc.includes(".includes('.apps.googleusercontent.com')"), 'standalone-server.cjs must validate Google OAuth Client ID format');

  // 2. /api/cloud-sync/auth accepts verified Firebase ID tokens (RS256 + emailVerified)
  assert.ok(serverSrc.includes('firebaseIdToken') && serverSrc.includes('fbVerified.emailVerified'), 'server.ts must verify Firebase ID token and emailVerified for cloud-sync auth');

  // 3. Frontend Google sign-in uses basicGoogleProvider by default, passes firebaseIdToken, and raises modal z-index
  assert.ok(fbSetupSrc.includes('const primaryProvider = requireDriveScopes ? provider : basicGoogleProvider;'), 'handleGoogleSignInOfficial must default to basicGoogleProvider unless Drive scopes are explicitly requested');
  assert.ok(fbSetupSrc.includes('firebaseIdToken: fbIdToken'), 'firebase-setup.js must forward firebaseIdToken to authenticateServerGmailVault');
  assert.ok(fbSetupSrc.includes("modal.style.zIndex = '100050'"), 'gmailQuickSwitchModal must appear above Settings and Drive Sync modals');
  assert.ok(cssSrc.includes('z-index: 100020;'), 'drive-sync-modal-backdrop must have high z-index');

  // 4. Secret Cloud Sync PIN is permanently removed from UI and backend (Firebase/Google Auth only)
  const indexHtmlSrc = read('index.html');
  assert.equal(indexHtmlSrc.includes('loginDriveSyncPin'), false, 'index.html must not contain loginDriveSyncPin');
  assert.equal(indexHtmlSrc.includes('قن المزامنة السحابي'), false, 'index.html must not contain Secret Cloud Sync PIN label');
  assert.equal(fbSetupSrc.includes('gmailQuickSwitchSyncPin'), false, 'firebase-setup.js must not contain gmailQuickSwitchSyncPin');
  assert.equal(fbSetupSrc.includes('setServerGmailSyncPin'), false, 'firebase-setup.js must not define setServerGmailSyncPin');
  assert.equal(serverSrc.includes('/api/cloud-sync/set-pin'), false, 'server.ts must not expose /api/cloud-sync/set-pin');
  assert.equal(standaloneSrc.includes('/api/cloud-sync/set-pin'), false, 'standalone-server.cjs must not expose /api/cloud-sync/set-pin');
});


