// Daily Protocol opt-in. Isolated from the blog renderer so styling edits
// in worker.js do not have to touch this file.
//
// Signup saves a D1 backup, then adds the person to Beehiiv with the
// "daily protocol" tag. Kit is no longer the destination for this form.
// After Beehiiv succeeds, a Resend delivery email goes out when
// RESEND_API_KEY is set. Email failure never blocks the signup.

import { beehiivConfigured, subscribeToBeehiiv } from './beehiiv.js';

const TAG_NAME = 'Peak Humans Daily Protocol';
const SEQUENCE_NAME = 'Peak Humans Daily Protocol';
const WELCOME_SUBJECT = 'Your Peak Humans Daily Protocol';
const PDF_PATH = '/gifts/peak-humans-daily-protocol.pdf';
const UNDERSTANDING_WOMEN_PDF = '/assets/gifts/understanding-women-peak-humans.pdf';
const THINKING_TOOLS_PDF = '/assets/gifts/7-thinking-tools-peak-humans.pdf';
const PDF_URL = 'https://naeemmood.com' + PDF_PATH;
const SITE_ORIGIN = 'https://naeemmood.com';
const RESEND_FROM = 'Naeem <n@naeemmood.com>';
const RESEND_REPLY_TO = 'n@naeemmood.com';
const POPUP_SCRIPT = '<script src="/assets/js/gift-popup.js" defer></script>';
const SEND_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

let kitReady = null;

export async function handleSubscribe(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { Allow: 'POST, OPTIONS' },
    });
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }
  if (!originAllowed(request)) {
    return json({ error: 'Signup is not available from this site.' }, 403);
  }

  const length = Number(request.headers.get('content-length') || 0);
  if (length > 20000) return json({ error: 'That request is too large.' }, 413);

  let payload;
  try {
    payload = await readPayload(request);
  } catch {
    return json({ error: 'That request could not be read.' }, 400);
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const firstName = cleanName(payload.first_name || payload.firstName || '');
  const source = sourcePage(payload.source || payload.source_page || '', request);

  if (!isValidEmail(email)) {
    return json({ error: 'Enter a valid email address.' }, 400);
  }
  if (!env.BLOG_DB) {
    console.error('BLOG_DB binding is missing');
    return json({ error: 'Signup is temporarily unavailable.' }, 503);
  }

  try {
    await ensureSubscribers(env);
    const createdAt = new Date().toISOString();
    await env.BLOG_DB.prepare(
      `INSERT OR IGNORE INTO subscribers (email, first_name, source_page, created_at)
       VALUES (?, ?, ?, ?)`
    ).bind(email, firstName, source, createdAt).run();
  } catch (err) {
    console.error('subscriber save failed', err);
    return json({ error: 'We could not save your signup. Please try again.' }, 500);
  }

  if (!beehiivConfigured(env)) {
    console.error('BEEHIIV_API_KEY is not configured');
    return json({ error: 'Signup is temporarily unavailable.' }, 503);
  }

  const profile = isProfileGift(payload.gift, source);
  const thinkingTools = !profile && isThinkingToolsGift(payload.gift, source);
  const understandingWomen = !profile && !thinkingTools && isUnderstandingWomenGift(payload.gift, source);
  const dailyProtocol = !profile && !thinkingTools && !understandingWomen && isDailyProtocolGift(source);

  try {
    if (profile) {
      await subscribeToBeehiiv(env, {
        email,
        firstName,
        source,
        campaign: 'peak-humans-profile',
        tags: ['peak humans profile', 'source peak humans profile'],
        customFields: [{ name: 'Signup Source', value: 'peak humans profile' }],
      });
    } else if (thinkingTools) {
      await subscribeToBeehiiv(env, {
        email,
        firstName,
        source,
        campaign: 'thinking-tools',
        tags: ['thinking tools', 'source thinking tools'],
        customFields: [{ name: 'Signup Source', value: 'thinking tools' }],
      });
    } else if (understandingWomen) {
      await subscribeToBeehiiv(env, {
        email,
        firstName,
        source,
        campaign: 'understanding-women',
        tags: ['understanding women', 'source understanding women'],
        customFields: [{ name: 'Signup Source', value: 'understanding women' }],
      });
    } else {
      const signupSource = source === '/gift' || source === '/gift.html' ? 'gift' : 'blog';
      await subscribeToBeehiiv(env, {
        email,
        firstName,
        source,
        campaign: signupSource === 'gift' ? 'gift' : 'blog',
        tags: ['daily protocol', `source ${signupSource}`],
        customFields: [{ name: 'Signup Source', value: signupSource }],
      });
    }
  } catch (err) {
    console.error('Beehiiv subscribe failed', err);
    return json({ error: 'We could not finish your signup. Please try again.' }, 502);
  }

  const origin = new URL(request.url).origin;
  const pdf = thinkingTools ? THINKING_TOOLS_PDF : understandingWomen ? UNDERSTANDING_WOMEN_PDF : PDF_PATH;
  const giftKind = profile ? '' : thinkingTools ? 'thinking-tools' : understandingWomen ? 'understanding-women' : dailyProtocol ? 'daily-protocol' : '';
  const emailEnabled = Boolean(env.RESEND_API_KEY);
  let profileEmailSent = false;
  if (profile && emailEnabled) {
    try {
      profileEmailSent = await sendProfileEmail(env, { email, firstName, answers: payload.profile });
    } catch (err) {
      console.error('Resend profile email failed', err);
    }
  } else if (giftKind && emailEnabled) {
    try {
      await sendGiftEmail(env, { email, firstName, giftKind });
    } catch (err) {
      console.error('Resend gift email failed', err);
    }
  }
  return json({ ok: true, downloadUrl: origin + pdf, emailEnabled: profile ? profileEmailSent : emailEnabled });
}

function isProfileGift(gift, source) {
  const requested = String(gift || '').trim().toLowerCase();
  const path = String(source || '').replace(/\/+$/, '');
  return requested === 'peak-humans-profile'
    || path === '/profile'
    || path === '/profile.html';
}

function isThinkingToolsGift(gift, source) {
  const requested = String(gift || '').trim().toLowerCase();
  const path = String(source || '').replace(/\/+$/, '');
  return requested === 'thinking-tools'
    || path === '/thinking-tools'
    || path === '/thinking-tools.html';
}

function isDailyProtocolGift(source) {
  const path = String(source || '').replace(/\/+$/, '');
  return path === '/gift' || path === '/gift.html';
}

function giftEmail(giftKind, firstName) {
  const gifts = {
    'daily-protocol': {
      subject: 'Your Peak Humans Daily Protocol',
      line: 'Here is your Peak Humans Daily Protocol.',
      url: SITE_ORIGIN + PDF_PATH,
    },
    'understanding-women': {
      subject: 'Your guide: Understanding Women',
      line: 'Here is your guide, Understanding Women.',
      url: SITE_ORIGIN + UNDERSTANDING_WOMEN_PDF,
    },
    'thinking-tools': {
      subject: 'Your guide: 7 Thinking Tools for Peak Performers',
      line: 'Here is your guide, 7 Thinking Tools for Peak Performers.',
      url: SITE_ORIGIN + THINKING_TOOLS_PDF,
    },
  };
  const gift = gifts[giftKind];
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,';
  const text = `${greeting}\n\n${gift.line}\n\nDownload it here:\n${gift.url}\n\nNaeem\n`;
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#ffffff;color:#000000;font-family:Georgia,serif;font-size:16px;line-height:1.5;"><p>${escapeHtml(greeting)}</p><p>${escapeHtml(gift.line)}</p><p><a href="${gift.url}" style="color:#000000;">Download it here</a></p><p>Naeem</p></body></html>`;
  return { subject: gift.subject, text, html };
}

async function sendGiftEmail(env, { email, firstName, giftKind }) {
  const message = giftEmail(giftKind, firstName);
  await sendResendEmail(env, { email, message });
}

const PROFILE_BOOK_URL = 'https://tidycal.com/peakhumans/peakhuman-protocol-30';
const PROFILE_FOCUS = {
  work: 'Work, Career & Mission',
  money: 'Money & Finances',
  health: 'Health & Energy',
  love: 'Love & Relationship',
  family: 'Family & Friends',
  growth: 'Personal Growth',
  fun: 'Fun & Adventure',
};
const PROFILE_BEST = {
  results: "I'd see the results: the numbers, the outcomes, the proof.",
  feel: "I'd feel it: energy, peace, confidence in my body.",
  freedom: "I'd have the freedom. My time would finally be mine.",
  notice: "My people would notice, and they'd say something.",
  fear: "The fear would be gone. I'd stop thinking about it.",
};
const PROFILE_NEEDS = {
  certainty: 'Certainty',
  variety: 'Variety',
  significance: 'Significance',
  connection: 'Connection',
  growth: 'Growth',
  contribution: 'Contribution',
};
const PROFILE_PATTERNS = {
  push: 'I lock in and push harder',
  quiet: 'I pull back and go quiet',
  overthink: 'I overthink it. I spin without deciding.',
  please: 'I keep everyone happy and lose myself',
};
const PROFILE_MOVES = {
  work: 'This week, book one conversation with someone one level ahead of you. Ask them one question: what made the biggest difference at your stage?',
  money: 'Tonight, write down every dollar going out monthly. Not to judge it. To see it. Clarity comes before control.',
  health: 'Pick one thing: sleep, movement, or food. Change only that one for 14 days. One lever, all the way down.',
  love: "Tonight, tell the person who matters most one true thing you've been holding back. Start small, but start.",
  growth: "Block 30 minutes this week for the thing you keep saying you'll learn. Calendar it, or it isn't real.",
  fun: 'Put one adventure on the calendar in the next 30 days. Booked, not discussed.',
  family: "This week, call one person you've been meaning to reach. No agenda. Just connection.",
};

export function buildProfileEmail(answers, firstName) {
  const profile = readProfileAnswers(answers);
  if (!profile) return null;
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,';
  const blocks = [
    ['Your Focus', `${profile.focus}. The one that lifts the rest.`],
    ['Your Engine', `${profile.engine}. What's really pulling you.`],
    ['Your Pattern', `${sentence(profile.pattern)} What happens when it gets hard.`],
    ['At Your Best', profile.best.map(sentence).join('\n')],
    ['Your First Move', profile.move],
  ];
  const text = [
    greeting,
    '',
    'Here is your Peak Humans Profile.',
    '',
    ...blocks.flatMap(([label, value]) => [label, value, '']),
    'Ready to close the gap? Book a free discovery call with Naeem.',
    PROFILE_BOOK_URL,
    '',
    'Naeem',
    '',
  ].join('\n');
  const htmlBlocks = blocks.map(([label, value]) => (
    `<p style="margin:0 0 4px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;">${escapeHtml(label)}</p><p style="margin:0 0 16px;">${htmlLines(value)}</p>`
  )).join('');
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#ffffff;color:#000000;font-family:Georgia,serif;font-size:16px;line-height:1.5;"><p>${escapeHtml(greeting)}</p><p>Here is your Peak Humans Profile.</p>${htmlBlocks}<p>Ready to close the gap? Book a free discovery call with Naeem.</p><p><a href="${PROFILE_BOOK_URL}" style="color:#000000;">Book My Call</a></p><p>Naeem</p></body></html>`;
  return { subject: 'Your Peak Humans Profile', text, html };
}

function readProfileAnswers(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const focusKey = allowedKey(raw.focus, PROFILE_FOCUS);
  const patternKey = allowedKey(raw.pattern, PROFILE_PATTERNS);
  const bestKeys = allowedKeyList(raw.best, PROFILE_BEST, 1, 2);
  const needKeys = allowedKeyList(raw.needs, PROFILE_NEEDS, 3, 3);
  if (!focusKey || !patternKey || !bestKeys || !needKeys) return null;
  return {
    focus: PROFILE_FOCUS[focusKey],
    engine: PROFILE_NEEDS[needKeys[0]],
    pattern: PROFILE_PATTERNS[patternKey],
    best: bestKeys.map((key) => PROFILE_BEST[key]),
    move: PROFILE_MOVES[focusKey],
  };
}

function allowedKey(value, table) {
  if (typeof value !== 'string') return '';
  return Object.prototype.hasOwnProperty.call(table, value) ? value : '';
}

function allowedKeyList(value, table, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return null;
  const keys = value.map((item) => allowedKey(item, table));
  if (keys.some((key) => !key) || new Set(keys).size !== keys.length) return null;
  return keys;
}

function sentence(value) {
  return String(value || '').replace(/\.+$/, '') + '.';
}

function htmlLines(value) {
  return String(value || '').split('\n').map(escapeHtml).join('<br>');
}

async function sendProfileEmail(env, { email, firstName, answers }) {
  const message = buildProfileEmail(answers, firstName);
  if (!message) {
    console.error('Profile email skipped because the answers were not on the allowed list');
    return false;
  }
  await sendResendEmail(env, { email, message });
  return true;
}

async function sendResendEmail(env, { email, message }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: RESEND_FROM,
      to: [email],
      reply_to: RESEND_REPLY_TO,
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend HTTP ${res.status} ${detail.slice(0, 300)}`);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isUnderstandingWomenGift(gift, source) {
  const requested = String(gift || '').trim().toLowerCase();
  const path = String(source || '').replace(/\/+$/, '');
  return requested === 'understanding-women'
    || path === '/understanding-women'
    || path === '/understanding-women.html';
}

export function injectGiftPopup(response) {
  if (!response || response.body == null) return response;
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;
  if (response.status === 204 || response.status === 304) return response;
  return new HTMLRewriter()
    .on('body', {
      element(element) {
        element.append(POPUP_SCRIPT, { html: true });
      },
    })
    .transform(response);
}

async function readPayload(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return await request.json();
  if (type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data')) {
    const form = await request.formData();
    return {
      email: form.get('email'),
      first_name: form.get('first_name'),
      source: form.get('source'),
      gift: form.get('gift'),
    };
  }
  const text = await request.text();
  if (!text) return {};
  return JSON.parse(text);
}

function originAllowed(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  let host = '';
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  const self = new URL(request.url).hostname;
  return host === self
    || host === 'naeemmood.com'
    || host === 'www.naeemmood.com'
    || host === 'localhost'
    || host === '127.0.0.1';
}

function isValidEmail(email) {
  if (email.length < 6 || email.length > 254) return false;
  return /^[a-z0-9._%+\-]+@[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?)+$/.test(email);
}

function cleanName(value) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function sourcePage(value, request) {
  const raw = String(value || request.headers.get('referer') || '').trim();
  if (!raw) return '';
  try {
    const url = raw.startsWith('/') ? new URL(raw, request.url) : new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.pathname.slice(0, 300);
  } catch {
    return '';
  }
}

async function ensureSubscribers(env) {
  await env.BLOG_DB.prepare(
    `CREATE TABLE IF NOT EXISTS subscribers (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       email TEXT NOT NULL UNIQUE COLLATE NOCASE,
       first_name TEXT NOT NULL DEFAULT '',
       source_page TEXT NOT NULL DEFAULT '',
       created_at TEXT NOT NULL
     )`
  ).run();
}

async function subscribeInKit(env, person) {
  const ids = await kitIds(env);
  await kit(env, 'POST', '/subscribers', {
    email_address: person.email,
    first_name: person.firstName || null,
  });
  await kit(env, 'POST', `/tags/${ids.tagId}/subscribers`, {
    email_address: person.email,
  });
  if (ids.formId) {
    const referrer = person.source ? 'https://naeemmood.com' + person.source : 'https://naeemmood.com/';
    await kit(env, 'POST', `/forms/${ids.formId}/subscribers`, {
      email_address: person.email,
      referrer,
    });
  }
  await kit(env, 'POST', `/sequences/${ids.sequenceId}/subscribers`, {
    email_address: person.email,
  });
}

function kitIds(env) {
  if (!kitReady) {
    kitReady = loadKitIds(env).catch((err) => {
      kitReady = null;
      throw err;
    });
  }
  return kitReady;
}

async function loadKitIds(env) {
  const tag = await kit(env, 'POST', '/tags', { name: TAG_NAME });
  const tagId = tag && tag.tag && tag.tag.id;
  if (!tagId) throw new Error('Kit did not return a tag id');

  const forms = await listAll(env, '/forms?status=all', 'forms');
  const form = forms.find((item) => String(item.name || '').trim().toLowerCase() === TAG_NAME.toLowerCase());

  const sequences = await listAll(env, '/sequences', 'sequences');
  let sequence = sequences.find((item) => String(item.name || '').trim().toLowerCase() === SEQUENCE_NAME.toLowerCase());
  if (!sequence) sequence = await createSequence(env);
  if (!sequence || !sequence.id) throw new Error('Kit did not return a sequence id');
  if (!sequence.active) {
    const updated = await kit(env, 'PUT', `/sequences/${sequence.id}`, { active: true });
    sequence = (updated && updated.sequence) || sequence;
  }
  await ensureWelcomeEmail(env, sequence.id);

  return { tagId, formId: form ? form.id : null, sequenceId: sequence.id };
}

async function createSequence(env) {
  const sendingAddress = await accountSendingAddress(env);
  const templateId = await defaultTemplateId(env);
  const body = {
    name: SEQUENCE_NAME,
    send_days: SEND_DAYS,
    send_hour: 8,
    time_zone: 'America/New_York',
    active: true,
  };
  if (sendingAddress) body.email_address = sendingAddress;
  if (templateId) body.email_template_id = templateId;
  const created = await kit(env, 'POST', '/sequences', body);
  return created && created.sequence;
}

async function accountSendingAddress(env) {
  const data = await kit(env, 'GET', '/account');
  const addresses = (data.account && data.account.sending_addresses) || [];
  const match = addresses.find((item) => item.is_default && item.is_verified)
    || addresses.find((item) => item.is_verified)
    || addresses.find((item) => item.is_default);
  return match ? match.email_address : '';
}

async function defaultTemplateId(env) {
  const data = await kit(env, 'GET', '/email_templates?per_page=100');
  const templates = data.email_templates || [];
  const match = templates.find((item) => item.is_default) || templates[0];
  return match ? match.id : null;
}

async function ensureWelcomeEmail(env, sequenceId) {
  const emails = await listAll(env, `/sequences/${sequenceId}/emails`, 'emails');
  const existing = emails.find((item) => item.subject === WELCOME_SUBJECT);
  if (existing && existing.published) return;
  if (existing && !existing.published) {
    await kit(env, 'PUT', `/sequences/${sequenceId}/emails/${existing.id}`, { published: true });
    return;
  }
  const templateId = await defaultTemplateId(env);
  const body = {
    subject: WELCOME_SUBJECT,
    preview_text: 'The daily system is ready to download.',
    content: welcomeHtml(),
    delay_value: 0,
    delay_unit: 'days',
    published: true,
    position: 0,
    send_days: SEND_DAYS,
  };
  if (templateId) body.email_template_id = templateId;
  await kit(env, 'POST', `/sequences/${sequenceId}/emails`, body);
}

function welcomeHtml() {
  return [
    '<p>Here is The Peak Humans Daily Protocol.</p>',
    '<p>It is a simple daily system for high-performing men who are ready to stop operating at 70% and start showing up with energy, focus, and presence.</p>',
    `<p><a href="${PDF_URL}">Download The Peak Humans Daily Protocol</a></p>`,
    '<p>Morning, midday, and evening. Tick every box you hit. Aim for progress, not perfection.</p>',
    '<p>Naeem Mahmood<br>Peak Humans</p>',
  ].join('\n');
}

async function listAll(env, path, key) {
  const all = [];
  let cursor = '';
  for (let page = 0; page < 10; page++) {
    const joiner = path.includes('?') ? '&' : '?';
    const query = `${path}${joiner}per_page=500${cursor ? `&after=${encodeURIComponent(cursor)}` : ''}`;
    const data = await kit(env, 'GET', query);
    const batch = (data && data[key]) || [];
    all.push(...batch);
    if (!data || !data.pagination || !data.pagination.has_next_page || !data.pagination.end_cursor) break;
    cursor = data.pagination.end_cursor;
  }
  return all;
}

async function kit(env, method, path, body) {
  const res = await fetch('https://api.kit.com/v4' + path, {
    method,
    headers: {
      'X-Kit-Api-Key': env.KIT_API_KEY,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 300) };
    }
  }
  if (!res.ok) {
    const errors = data && Array.isArray(data.errors) ? data.errors.join('; ') : '';
    const message = errors || (data && data.error) || `Kit HTTP ${res.status}`;
    throw new Error(message);
  }
  return data || {};
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
