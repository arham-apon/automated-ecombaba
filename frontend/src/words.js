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

export const timeAgo = (iso) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  return new Date(iso).toLocaleString();
};
