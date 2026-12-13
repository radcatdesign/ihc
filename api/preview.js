// GET /preview/<id>  (rewritten to /api/preview?id=<id>)
// Shows a case study preview someone shared from the builder. Not indexed, never cached for long.
// Also catches the old "open in a new tab" addresses (www.iheartcomix.com/<id>), which only ever
// worked in the browser that opened them, and explains that instead of showing a bare 404.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { head } = require('@vercel/blob');

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function page(res, status, title, text) {
  res.statusCode = status;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('x-robots-tag', 'noindex, nofollow');
  res.setHeader('cache-control', 'no-store');
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | IHEARTCOMIX</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ffb728;color:#16053a;font:17px/1.5 Archivo,Helvetica,Arial,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:520px;background:#fff;border-radius:36px;padding:40px 36px;box-shadow:0 20px 50px -25px rgba(22,5,58,.5)}
h1{margin:0 0 12px;font:700 44px/.9 FoundersGroteskXCondensed,Impact,sans-serif;text-transform:uppercase;color:#ff142d}p{margin:0 0 12px}a{color:#004fff}</style></head>
<body><main><h1>${title}</h1>${text}<p><a href="/">Go to iheartcomix.com</a></p></main></body></html>`);
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const id = String(url.searchParams.get('id') || '').toLowerCase();
  const legacy = url.searchParams.get('legacy') === '1';
  if (!ID.test(id)) return page(res, 404, 'Page not found', '<p>That address isn’t a page on this site.</p>');
  let html = null;
  if (!legacy) {
    try {
      if (process.env.BUILDER_LOCAL_ROOT) {
        html = fs.readFileSync(path.join(os.tmpdir(), 'ihc-previews', id + '.html'), 'utf8');
      } else {
        const meta = await head(`previews/${id}.html`);
        const r = await fetch(meta.url + '?v=' + Date.now(), { cache: 'no-store' });
        if (r.ok) html = await r.text();
      }
    } catch (e) { /* not found */ }
  }
  if (!html) {
    return page(res, 404, legacy ? 'This preview only worked on one computer' : 'Preview not found',
      legacy
        ? '<p>This link came from “Open in a new tab” in the case study builder. Those previews only open in the browser that made them, so the link can’t be shared.</p><p>The builder now makes links that work anywhere. In the preview bar, click the link icon (<b>Copy a share link</b>) or <b>Open in a new tab</b>, then share that address.</p>'
        : '<p>This preview link doesn’t exist any more. Ask whoever sent it for a new one.</p>');
  }
  res.statusCode = 200;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('x-robots-tag', 'noindex, nofollow');
  res.setHeader('cache-control', 'no-store');
  res.end(html);
};
