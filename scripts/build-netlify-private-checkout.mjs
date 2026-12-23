import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Only the team-protected site may publish this checkout. Never run it as a PR preview.
const { NETLIFY, BRANCH, SITE_ID, CONTEXT, CI } = process.env;
if (NETLIFY === 'true') {
  if (SITE_ID !== '455a5933-dbc3-4a2a-8162-084611ef1f7f' ||
      BRANCH !== 'staging-master' || CONTEXT !== 'production') {
    throw new Error('Use the private MUVE staging site and its staging-master branch.');
  }
  await import('./check-staging-api.mjs');
} else if (CI || process.env.VERCEL) {
  throw new Error('This test checkout is restricted to the private Netlify site.');
}

const require = createRequire(import.meta.url);
// Keep function credentials out of Next's client and server bundle generation.
const buildEnv = { ...process.env };
delete buildEnv.MUVE_DELHIVERY_STAGE;
delete buildEnv.MUVE_STAGE_PROXY_SECRET;
const build = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  stdio: 'inherit', env: buildEnv,
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);
if (existsSync('out/_checkout-preview.js')) {
  throw new Error('The provider test export contains the checkout simulator.');
}

const injection = [
  '<meta name="robots" content="noindex,nofollow,noarchive">',
  '<meta name="muve-store-mode" content="provider-test">',
  '<meta name="muve-store-transport" content="netlify-proxy">',
].join('');
const pages = ['out/index.html', 'out/cart/index.html', 'out/smartworkoutsensor/index.html'];
const exportedPages = pages.map((path) => {
  const html = readFileSync(path, 'utf8');
  if (!/<head(?:\s[^>]*)?>/i.test(html) || html.includes('muve-store-mode')) {
    throw new Error('Cannot add the staging checkout configuration to ' + path);
  }
  return [path, html.replace(/<head(?:\s[^>]*)?>/i, (head) => head + injection)];
});

rmSync('out/CNAME', { force: true });
for (const [path, html] of exportedPages) writeFileSync(path, html);
writeFileSync('out/_headers', '/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n');

// Keep the unpublished policy drafts on the previous team-only deploy, outside Git.
const reviewOrigin = 'https://6b2605cc26127d591f49ff54--lighthearted-pie-5fc91c.netlify.app';
const drafts = ['about', 'contact', 'pricing', 'policies', 'terms', 'privacy', 'refunds-cancellations', 'shipping'];
const redirects = drafts.map((page) => `/${page}/  ${reviewOrigin}/${page}/  302`);
writeFileSync('out/_redirects', redirects.join('\n') + '\n');
