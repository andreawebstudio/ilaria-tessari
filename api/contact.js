/*
 * Funzione serverless Vercel: riceve la richiesta di appuntamento dal form
 * e la inoltra via email alla professionista tramite Resend (https://resend.com).
 *
 * Variabili d'ambiente da impostare su Vercel (Project → Settings → Environment Variables):
 *   RESEND_API_KEY      chiave API di Resend
 *   CONTACT_TO_EMAIL    indirizzo email della Dott.ssa Tessari che riceve le richieste
 *   CONTACT_FROM_EMAIL  mittente verificato su Resend (es. "Sito Dott.ssa Tessari <richieste@dominio.it>")
 *
 * Finché le variabili non sono impostate la funzione risponde 503 e il sito
 * mostra un messaggio con il numero di telefono.
 */

const SEDI = ['Centro Fisiomedico Parco della Contessa', '01 Medica — Mestre', 'Desidero maggiori informazioni'];
const RICHIESTE = ['Richiesta di un primo appuntamento', "Informazioni sull'agopuntura", 'Desidero essere ricontattato/a'];

const clean = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ ok: false, error: 'bad_json' }); }
  }

  // Honeypot anti-spam: se compilato, fingiamo successo senza inviare
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const nome = clean(body.nome, 120);
  const telefono = clean(body.telefono, 40);
  const email = clean(body.email, 160);
  const sede = clean(body.sede, 80);
  const richiesta = clean(body.richiesta, 80);

  const errors = [];
  if (nome.length < 3) errors.push('nome');
  if (!/^\+?\d{6,15}$/.test(telefono.replace(/[\s().\/-]/g, ''))) errors.push('telefono');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push('email');
  if (!SEDI.includes(sede)) errors.push('sede');
  if (!RICHIESTE.includes(richiesta)) errors.push('richiesta');
  if (body.privacy !== true) errors.push('privacy');
  if (errors.length) return res.status(422).json({ ok: false, error: 'validation', fields: errors });

  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }

  const rows = [['Nome e cognome', nome], ['Telefono', telefono], ['Email', email || '—'], ['Sede preferita', sede], ['Richiesta', richiesta]];
  const text = 'Nuova richiesta di appuntamento dal sito\n\n' + rows.map((r) => r[0] + ': ' + r[1]).join('\n');
  const html = '<h2 style="font-family:Georgia,serif;color:#133A67">Nuova richiesta di appuntamento</h2>' +
    '<table style="font-family:Arial,sans-serif;font-size:15px;color:#293640;border-collapse:collapse">' +
    rows.map((r) => '<tr><td style="padding:6px 16px 6px 0;color:#133A67;font-weight:bold">' + r[0] + '</td><td style="padding:6px 0">' + esc(r[1]) + '</td></tr>').join('') +
    '</table>';

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: [CONTACT_TO_EMAIL],
        reply_to: email || undefined,
        subject: 'Richiesta di appuntamento — ' + nome,
        text,
        html
      })
    });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'send_failed' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
};
