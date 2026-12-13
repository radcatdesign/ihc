// POST /api/builder/share  { slug, html, id? }  ->  { id, url }
// Saves a snapshot of a case study as it looks in the builder (published or not) so it can be shared:
// www.iheartcomix.com/preview/<id> shows it to anyone with the link. Sending the id of an earlier
// share replaces that snapshot, so a link already sent around shows the newer version.
// Snapshots live in the public Blob store under previews/, served through /api/preview.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { put } = require('@vercel/blob');
const { guard, send, readBody } = require('./_lib');

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX = 3.5 * 1024 * 1024;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!(await guard(req, res))) return;
  const local = process.env.BUILDER_LOCAL_ROOT; // local development: keep snapshots in a temp folder
  if (!local && !process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) return send(res, 503, { error: 'No Blob store is connected to this Vercel project yet.' });
  let body;
  try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad JSON' }); }
  const html = String(body.html || '');
  if (!/^[a-z0-9-]+$/.test(String(body.slug || ''))) return send(res, 400, { error: 'Bad slug.' });
  if (!html.includes('<html') || html.length > MAX) return send(res, 400, { error: 'That page is too big to share.' });
  const id = ID.test(String(body.id || '')) ? body.id : crypto.randomUUID();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = /^(localhost|127\.)/.test(host) ? 'http' : 'https';
  try {
    if (local) {
      fs.mkdirSync(path.join(os.tmpdir(), 'ihc-previews'), { recursive: true });
      fs.writeFileSync(path.join(os.tmpdir(), 'ihc-previews', id + '.html'), html);
      return send(res, 200, { id, url: `${proto}://${host}/preview/${id}` });
    }
    await put(`previews/${id}.html`, html, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'text/plain; charset=utf-8', cacheControlMaxAge: 60 });
    send(res, 200, { id, url: `${proto}://${host}/preview/${id}` });
  } catch (e) {
    send(res, 500, { error: String(e && e.message || e) });
  }
};
