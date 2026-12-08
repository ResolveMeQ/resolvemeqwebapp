import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function read(relativePath) {
  return readFileSync(new URL(relativePath, import.meta.url), 'utf8');
}

test('the app does not request Google Fonts', () => {
  const html = read('../../index.html');
  const css = read('../index.css');
  assert.equal(html.includes('fonts.googleapis.com'), false);
  assert.equal(html.includes('fonts.gstatic.com'), false);
  assert.equal(css.includes('fonts.googleapis.com'), false);
  assert.match(css, /Schibsted Grotesk/);
  assert.match(css, /\/fonts\/jetbrains-mono-latin-400-normal\.woff2/);
});

test('buttons use cobalt and the title drops the old claim', () => {
  const html = read('../../index.html');
  const tailwind = read('../../tailwind.config.js');
  assert.match(tailwind, /600:\s*'#1F4BFF'/);
  assert.equal(tailwind.includes('#2563eb'), false);
  assert.equal(html.includes('AI-Powered'), false);
  assert.match(html, /#F4F5F7/);
});

test('the sidebar lockup is the cobalt ticket', () => {
  const lockup = read('../../public/brand/logo-lockup.svg');
  const mark = read('../../public/favicon.svg');
  assert.match(lockup, /#1F4BFF/);
  assert.match(mark, /#1F4BFF/);
});
