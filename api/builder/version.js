// GET /api/builder/version  ->  { version }
// The builder version this deployment serves. An open builder tab checks it now and then and asks
// to be reloaded when it's behind, so nobody publishes with an old copy of the page renderer.
const { send, VERSION } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  send(res, 200, { version: VERSION });
};
