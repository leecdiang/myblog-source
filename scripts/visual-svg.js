'use strict';
// Keep theme variables in the document while keeping long SVG paths out of prose.
const fs = require('fs');
const path = require('path');
const frontMatter = require('hexo-front-matter');

hexo.extend.tag.register('visual_svg', function (args, content) {
  const name = args[0] || '';
  if (!/^[a-z0-9_-]+\/[a-z0-9_-]+$/.test(name)) throw new Error('Invalid visual_svg name');
  const svg = fs.readFileSync(path.join(hexo.source_dir, '_visuals', name + '.svg'), 'utf8').trim();
  if (Buffer.byteLength(svg) > 200000) throw new Error('visual_svg exceeds 200 KB: ' + name);
  const title = svg.match(/<svg\b[^>]*\baria-label="([^"]+)"/)?.[1];
  if (!title?.trim()) throw new Error('Missing SVG aria-label: ' + name);
  return '<figure class="v-figure v-chart-scroll">' +
    '<p class="v-scroll-hint">左右滑动查看完整图表，聚焦后也可用方向键。</p>' +
    '<div class="v-chart-viewport" tabindex="0" role="region" aria-label="' + title + '">' + svg + '</div>' +
    '<figcaption class="v-caption">' + content.trim() + '</figcaption></figure>';
}, { ends: true });

// Hexo caches post HTML by Markdown source. Edits to an included SVG never
// touch that key, even with --force. Refresh only posts that include figures
// before Hexo's render_post filter (priority 10) computes content and excerpts.
hexo.extend.filter.register('before_generate', async function () {
  for (const post of this.model('Post').find({_content: /\{%\s*visual_svg\s/}).toArray()) {
    if (post.content == null) continue;
    post.content = undefined;
    post.excerpt = frontMatter.parse(post.raw).excerpt;
    await post.save();
  }
}, 5);
