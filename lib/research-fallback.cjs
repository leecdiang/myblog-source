'use strict';

const {load} = require('cheerio');

// The publication SVG contains one translated clip per observation. When the
// mark and its clip have exactly the same transform, move that transform to
// their common parent and reuse the untransformed clip. No coordinate rounding,
// mark removal, glyph substitution or style/opacity changes are permitted.
function compactPublicationSVG(source) {
  const $ = load(source, {xml: true});
  const defs = $('svg > defs').first();
  if (!defs.length) return source;
  const clips = new Map();
  const shared = new Map();
  const ids = new Set($('[id]').map((_, element) => $(element).attr('id')).get());
  const references = new Map();
  for (const [, id] of source.matchAll(/url\(#([^()]+)\)/g)) references.set(id, (references.get(id) || 0) + 1);
  $('clipPath').each((_, element) => clips.set($(element).attr('id'), $(element)));
  let changed = false;
  let serial = 0;
  $('g[clip-path]').each((_, element) => {
    const group = $(element);
    if (Object.keys(element.attribs).length !== 1 || group.children().length !== 1) return;
    const mark = group.children().first();
    if (mark[0].name !== 'use') return;
    const id = /^url\(#([^()]+)\)$/.exec(group.attr('clip-path'))?.[1];
    const clip = clips.get(id);
    if (!clip || references.get(id) !== 1 || clip.children().length !== 1 ||
        Object.keys(clip[0].attribs).join() !== 'id') return;
    const use = clip.children().first();
    const transform = mark.attr('transform');
    const href = use.attr('xlink:href');
    if (use[0].name !== 'use' || Object.keys(use[0].attribs).length !== 2 ||
        !href || !transform || use.attr('transform') !== transform) return;
    let replacement = shared.get(href);
    if (!replacement) {
      do { replacement = 'preview-clip-' + serial++; } while (ids.has(replacement));
      ids.add(replacement);
      shared.set(href, replacement);
      const definition = $('<clipPath/>').attr('id', replacement);
      definition.append($('<use/>').attr('xlink:href', href));
      defs.append(definition);
    }
    group.attr('transform', transform).attr('clip-path', `url(#${replacement})`);
    mark.removeAttr('transform');
    clip.remove();
    changed = true;
  });
  // A figure without the exact repeat pattern keeps its original bytes.
  return changed ? $.xml() : source;
}

module.exports = {compactPublicationSVG};
