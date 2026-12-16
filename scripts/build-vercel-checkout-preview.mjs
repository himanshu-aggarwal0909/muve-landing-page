import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const branch = 'codex/vercel-checkout-preview';
if (process.env.VERCEL_ENV !== 'preview' ||
    process.env.VERCEL_GIT_COMMIT_REF !== branch ||
    process.env.MUVE_PREVIEW_CHECKOUT !== 'simulate') {
  throw new Error(
    'MUVE checkout simulation requires Vercel Preview, the designated checkout preview branch, and MUVE_PREVIEW_CHECKOUT=simulate.',
  );
}

const require = createRequire(import.meta.url);
const build = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const pages = ['out/index.html', 'out/cart/index.html', 'out/smartworkoutsensor/index.html'];
const injection = [
  '<meta name="robots" content="noindex,nofollow,noarchive">',
  '<meta http-equiv="Content-Security-Policy" content="connect-src \'self\'; script-src \'self\' \'unsafe-inline\'; frame-src \'none\'; form-action \'none\'">',
  '<script src="/_checkout-preview.js"></script>',
].join('');
const exportedPages = pages.map((path) => {
  const html = readFileSync(path, 'utf8');
  if (!/<head(?:\s[^>]*)?>/i.test(html) || html.includes('/_checkout-preview.js')) {
    throw new Error('Cannot inject the checkout simulation into ' + path);
  }
  return [path, html.replace(/<head(?:\s[^>]*)?>/i, (head) => head + injection)];
});

copyFileSync('scripts/checkout-preview-simulation.js', 'out/_checkout-preview.js');
for (const [path, html] of exportedPages) writeFileSync(path, html);
