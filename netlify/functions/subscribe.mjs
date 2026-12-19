// Quick subscribe: the on-page newsletter form posts here, and this adds the
// email to The Feeder Report on beehiiv. The API key never reaches the browser.
// Netlify env vars needed: BEEHIIV_API_KEY, BEEHIIV_PUBLICATION_ID (pub_...).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const wantsJson = (req.headers.get('accept') || '').includes('application/json');
  const type = req.headers.get('content-type') || '';
  let data = {};
  try {
    if (type.includes('application/json')) data = await req.json();
    else data = Object.fromEntries(await req.formData());
  } catch { data = {}; }

  const reply = (ok, message, status = ok ? 200 : 400) => wantsJson
    ? Response.json({ ok, message }, { status })
    : new Response(null, { status: 303, headers: { Location: `/newsletter/?${ok ? 'subscribed=1' : 'error=1'}#signup` } });

  // Honeypot: bots fill the hidden "company" field. Pretend it worked.
  if (data.company) return reply(true, 'Thanks!');

  const email = String(data.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return reply(false, 'Please enter a valid email address.');

  const key = process.env.BEEHIIV_API_KEY;
  const pub = process.env.BEEHIIV_PUBLICATION_ID;
  if (!key || !pub) {
    console.error('subscribe: BEEHIIV_API_KEY or BEEHIIV_PUBLICATION_ID not set');
    return reply(false, 'Sign-up is temporarily unavailable. Please try again later.', 503);
  }

  const page = String(data.page || req.headers.get('referer') || '').slice(0, 300);
  let path = '';
  try { path = new URL(page).pathname; } catch {}

  try {
    const res = await fetch(`https://api.beehiiv.com/v2/publications/${pub}/subscriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        reactivate_existing: false,
        send_welcome_email: true,
        utm_source: 'birdfeederslab.com',
        utm_medium: 'website',
        utm_campaign: 'quick-subscribe',
        utm_content: path || undefined,
        referring_site: page || 'https://birdfeederslab.com',
      }),
    });
    if (!res.ok) {
      console.error('subscribe: beehiiv', res.status, (await res.text()).slice(0, 500));
      return reply(false, 'Something went wrong. Please try again in a minute.', 502);
    }
    return reply(true, "You're in! Check your inbox for a welcome email from The Feeder Report.");
  } catch (err) {
    console.error('subscribe: fetch failed', err);
    return reply(false, 'Something went wrong. Please try again in a minute.', 502);
  }
};

export const config = { path: '/api/subscribe' };
