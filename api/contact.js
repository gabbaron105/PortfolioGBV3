// Funkcja Vercel: POST /api/contact
import nodemailer from 'nodemailer';

const hits = new Map(); // prosty limit na instancję funkcji
function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 1000) hits.delete(hits.keys().next().value);
  return recent.length > 5;
}

export default async function handler(req, res) {
  const reply = (status, code) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ code }));
  };
  if (req.method !== 'POST') return reply(405, 'method');

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const text = (key, max) => (typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '');
  const name = text('name', 80).replace(/[\r\n]+/g, ' ');
  const email = text('email', 160);
  const message = text('message', 4000);
  if (text('website', 100)) return reply(200, 'ok'); // pułapka na boty
  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return reply(400, 'invalid');

  const { EMAIL_USER: user, EMAIL_PASSWORD: pass } = process.env;
  if (!user || !pass) return reply(503, 'config');
  if (tooMany(String(req.headers['x-forwarded-for'] ?? '').split(',')[0])) return reply(429, 'limit');

  try {
    await nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }).sendMail({
      from: user, to: user, replyTo: email,
      subject: `Portfolio: wiadomość od ${name}`,
      text: `${name} <${email}>\n\n${message}`, // sam tekst, bez HTML
    });
    reply(200, 'ok');
  } catch (err) {
    console.error('Błąd wysyłki:', err.message);
    reply(502, 'send');
  }
}
