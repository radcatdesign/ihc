// GET /api/builder/photo?url=<photo address>  ->  the photo itself
// Lets the builder re-crop a photo that's already in a case study. Photos in Vercel Blob (and older
// ones on Webflow's CDN) live on other domains, so the builder page can't always read them directly.
const { guard, send } = require('./_lib');

const HOSTS = [/^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/, /^cdn\.prod\.website-files\.com$/];
const MAX = 4.4 * 1024 * 1024; // Vercel caps function responses at 4.5 MB; builder photos are well under

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  if (!(await guard(req, res))) return;
  let u;
  try { u = new URL(new URL(req.url, 'http://x').searchParams.get('url') || ''); } catch (e) { return send(res, 400, { error: 'That isn’t a photo address.' }); }
  if (u.protocol !== 'https:' || !HOSTS.some((rx) => rx.test(u.hostname))) return send(res, 400, { error: 'Only photos stored for the site can be cropped here.' });
  try {
    const r = await fetch(u.href);
    if (!r.ok) return send(res, 502, { error: `Couldn’t load the photo (${r.status}).` });
    const type = (r.headers.get('content-type') || '').split(';')[0];
    if (!/^image\/(webp|jpeg|png|avif)$/.test(type)) return send(res, 415, { error: 'That file isn’t a photo the crop step can open.' });
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return send(res, 413, { error: 'That photo is too big to crop here.' });
    res.statusCode = 200;
    res.setHeader('content-type', type);
    res.setHeader('cache-control', 'no-store');
    res.end(buf);
  } catch (e) {
    send(res, 502, { error: 'Couldn’t load the photo.' });
  }
};
