// Everything the tool says to people lives here, in plain words.

export const DEVICE_NAMES = {
  D1: { name: 'Desktop', size: '1440 × 900' },
  D2: { name: 'Laptop', size: '1366 × 768' },
  'D3-portrait': { name: 'Tablet, upright', size: '768 × 1024' },
  'D3-landscape': { name: 'Tablet, sideways', size: '1024 × 768' },
  M1: { name: 'Phone', size: '375 × 812' },
  M2: { name: 'Small phone', size: '320 × 640' },
  M3: { name: 'Large phone', size: '430 × 932' },
};
export const deviceName = (d) => DEVICE_NAMES[d]?.name ?? d;

/** Quick choices for the screen-size step. */
export const DEVICE_PRESETS = [
  { label: 'Desktop only', devices: ['D1'], hint: 'Fastest. Good for a first look.' },
  { label: 'Desktop + phone', devices: ['D1', 'M1'], hint: 'Compares the two most used screens.' },
  { label: 'Phones and tablets', devices: ['M1', 'M2', 'M3', 'D3-portrait', 'D3-landscape'], hint: 'Only the layout checks run here.' },
  { label: 'Every size', devices: ['D1', 'D2', 'D3-portrait', 'D3-landscape', 'M1', 'M2', 'M3'], hint: 'The full run. Takes the longest.' },
];

/** Sections grouped the way people think about the admin. */
export const GROUPS = [
  { name: 'Catalogue & stock', ids: ['01_products', '02_inventory', '03_promotions', '04_delivery_charge', '05_action_center', '06_offline_operations'] },
  { name: 'Selling', ids: ['11_orders', '12_customers', '13_returns_exchanges', '14_pos', '15_pos2', '16_social_orders'] },
  { name: 'Insights & records', ids: ['07_reports', '08_activity_log', '09_customer_insights', '17_reports_reconciliation', '18_action_center_followups'] },
];

/** One word for how a section is doing, plus a short line under it. */
export function sectionHealth(summary, running) {
  if (running) return { word: 'Running', level: 'run', line: 'Checking now…' };
  if (!summary || summary.empty) return { word: 'Not checked', level: 'none', line: 'No results yet' };
  const n = (summary.bugs ?? 0) + (summary.stillBroken ?? 0);
  if (summary.serious) return { word: 'Needs attention', level: 'bad', line: `${summary.serious} serious · ${n} problem${n === 1 ? '' : 's'} in total` };
  if (n) return { word: 'Has problems', level: 'warn', line: `${n} problem${n === 1 ? '' : 's'} to fix` };
  if (summary.toCheck) return { word: 'Check by hand', level: 'warn', line: `${summary.toCheck} check${summary.toCheck === 1 ? '' : 's'} to look at` };
  return { word: 'All good', level: 'good', line: `${summary.passed} checks worked` };
}

/** Rough time estimate for a run: automatic checks × screen sizes. */
export function estimate(checks, devices) {
  const auto = checks.filter((c) => c.kind === 'auto');
  const desktop = auto.filter((c) => !c.mobile).length;
  const mobile = auto.filter((c) => c.mobile).length;
  const phoneLike = devices.filter((d) => /^M|^D3/.test(d)).length;
  const desktopLike = devices.filter((d) => d === 'D1').length;
  const primaryExtra = devices.filter((d) => d === 'D2' || d === 'M1').length;
  const secs = desktop * 12 * desktopLike + mobile * 10 * phoneLike + auto.filter((c) => c.primary).length * 12 * primaryExtra + 40;
  const min = Math.max(1, Math.round(secs / 60));
  return min < 60 ? `about ${min} min` : `about ${Math.round(min / 6) / 10} h`;
}

export const SEVERITY = {
  High: { word: 'Serious', hint: 'Money, stock or records can go wrong, or a main job is blocked. Fix first.', rank: 3 },
  Medium: { word: 'Needs fixing', hint: 'Gives a wrong or confusing result, but there is a way around it.', rank: 2 },
  Low: { word: 'Small thing', hint: 'Looks or wording. Worth tidying up.', rank: 1 },
};

export const RETEST = {
  Fixed: { word: 'Fixed now', hint: 'This old problem no longer happens.' },
  'Still Failing': { word: 'Still broken', hint: 'This old problem is still there.' },
  Blocked: { word: 'Could not check', hint: 'Something else got in the way. See the note.' },
};

export const STATUS = {
  passed: 'Worked',
  failed: 'Did not pass',
  timedOut: 'Took too long',
  interrupted: 'Stopped',
  skipped: 'Not checked',
};

export const KIND = {
  auto: 'Checked automatically',
  pending: 'Needs a person (real phone, a sale, a second store …)',
  manual: 'Done by hand on purpose',
};

/** Turns a raw test error into one sentence a person can read. */
export function plainReason(raw = '') {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return 'It stopped without saying why.';
  if (/Test timeout|Timeout \d+ms exceeded/i.test(text)) {
    const what = text.match(/waiting for (?:getByRole\('(\w+)', \{ name: ['/"]?([^'"/}]+)|locator\('([^']+)'\))/);
    const thing = what ? (what[2] ? `the "${what[2].trim()}" ${what[1]}` : 'a part of the page') : 'the page';
    return `We waited, but ${thing} never showed up or could not be pressed.`;
  }
  if (/Target page, context or browser has been closed/i.test(text)) return 'The test browser was closed before this check could run (the run was stopped).';
  if (/net::|ERR_/i.test(text)) return 'The site could not be reached. Check the internet connection.';
  const label = text.match(/^(?:Error:\s*)?(.+?)\s{1,3}expect\(/);
  const expected = text.match(/Expected:?\s*(?:value:\s*)?([^R]{1,60}?)\s+Received:?\s*(?:value:\s*)?(.{1,60}?)(?:\s{2}|$| Call log| at )/);
  if (label && expected) return `"${label[1].trim()}": we expected ${expected[1].trim()} but got ${expected[2].trim()}.`;
  if (label) return `"${label[1].trim()}" was not true.`;
  return text.replace(/^Error:\s*/, '').slice(0, 220);
}

/** Skip reasons from the code, in human words. */
export function plainSkip(reason = '') {
  if (/device policy/i.test(reason)) return 'Not meant for this screen size.';
  if (/staff\.json/i.test(reason)) return 'Needs a staff sign-in. Press "Sign in as staff" at the top.';
  if (/RUN_OFFLINE_TESTS/i.test(reason)) return 'Offline tests are off. Tick "Include offline sale tests" to run them.';
  if (/RUN_SALE_TESTS|Real-sale test/i.test(reason)) return 'Makes a real sale or order. Tick "Include real-sale tests" to run it.';
  if (!reason) return 'Needs a person: a real phone, a finished sale, a second store or similar.';
  return reason;
}

/** Why a check was skipped, and whether a person must act (same rules as the PDF). */
export function skipVerdict(reason = '', note = '') {
  const r = `${reason} ${note}`;
  if (/RUN_SALE_TESTS|Real-sale test/i.test(r)) return { person: 'No (switched off)', why: 'Makes a real sale, order or refund. Runs when "Include real-sale tests" is ticked.' };
  if (/RUN_OFFLINE_TESTS/i.test(r)) return { person: "Owner's OK", why: 'Takes the test browser offline. Runs when "Include offline sale tests" is ticked.' };
  if (/staff\.json|staff sign-in/i.test(r)) return { person: 'Yes, once', why: 'Needs a staff account. Press "Sign in as staff" at the top and log in once.' };
  if (/--project|covered by|covered in|see 0\d|runs? on/i.test(r)) return { person: 'No', why: `Checked elsewhere: ${note || reason}` };
  if (/real phone|camera|microphone|android|by hand|real device|hardware|physical|scan/i.test(r)) return { person: 'Yes', why: note || reason };
  if (/second (active )?store|branch limit|owner|plan limit|baseline data/i.test(r)) return { person: 'Owner decision', why: note || reason };
  if (/sale|order|storefront|404|not loading|500|blocked/i.test(r)) return { person: 'Not now', why: `Depends on something not available yet: ${note || reason}` };
  if (/next iteration|not mapped|not automated/i.test(r)) return { person: 'Not yet', why: `Not automated yet. ${note || reason}` };
  if (reason && !note) return { person: 'No', why: `Nothing to check at that moment: ${reason}` };
  return { person: 'Yes', why: note || reason || 'Needs a person.' };
}

export const timeAgo = (iso) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  return new Date(iso).toLocaleString();
};
