const crypto = require('crypto');
const path = require('path');
const express = require('express');
const nodemailer = require('nodemailer');

const { APP_USER, APP_PASSWORD, SMTP_HOST, SMTP_PORT = '587', SMTP_USER, SMTP_PASS, PORT = 3001 } = process.env;
if (!APP_USER || !APP_PASSWORD || !SMTP_HOST) {
  console.error('Set APP_USER, APP_PASSWORD and SMTP_HOST first.');
  process.exit(1);
}

const app = express();
const hash = s => crypto.createHash('sha256').update(s).digest();

// Login for the whole site, so strangers cannot send mail through your server
app.use((req, res, next) => {
  const given = Buffer.from((req.headers.authorization || '').split(' ')[1] || '', 'base64').toString();
  if (crypto.timingSafeEqual(hash(given), hash(`${APP_USER}:${APP_PASSWORD}`))) return next();
  res.set('WWW-Authenticate', 'Basic realm="Postmark Studio"').status(401).send('Login required');
});

app.use(express.json({ limit: '500kb' }));
app.use(express.static(path.join(__dirname, 'public')));

let recent = []; // at most 10 test emails per minute
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

app.post('/api/send-test', async (req, res) => {
  const b = req.body || {};
  if (!EMAIL.test(b.to || '') || !EMAIL.test(b.fromEmail || '')) {
    return res.status(400).json({ ok: false, error: 'Invalid email address' });
  }
  recent = recent.filter(t => Date.now() - t < 60000);
  if (recent.length >= 10) return res.status(429).json({ ok: false, error: 'Too many tests, wait a minute' });
  recent.push(Date.now());

  const user = b.username || SMTP_USER;
  const pass = b.password || b.apiKey || SMTP_PASS;
  if (!user || !pass) return res.status(400).json({ ok: false, error: 'User name and password or API key needed' });

  const fill = s => String(s || '').replace(/\{\{first_name\}\}/g, 'Alex')
    .replace(/\{\{unsubscribe_url\}\}/g, 'https://example.com/unsubscribe');

  try {
    const transport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      requireTLS: Number(SMTP_PORT) !== 465,
      auth: { user, pass }
    });
    await transport.sendMail({
      from: { name: String(b.fromName || ''), address: b.fromEmail },
      to: b.to,
      replyTo: b.replyTo || undefined,
      subject: fill(b.subject),
      html: fill(b.html),
      text: fill(b.text)
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => console.log(`Running on port ${PORT}`));
