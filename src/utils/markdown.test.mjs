import assert from 'node:assert/strict';
import test from 'node:test';

import { renderMarkdown } from './markdown.js';

test('script tags in article markdown are stripped', () => {
  const html = renderMarkdown('Hello\n\n<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">');
  assert.equal(html.includes('<script'), false);
  assert.equal(html.toLowerCase().includes('onerror'), false);
  assert.match(html, /Hello/);
});
