'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const CleanCSS = require('clean-css');
const {minify} = require('terser');
const sharp = require('sharp');
const {compactPublicationSVG} = require('../lib/research-fallback.cjs');
const root = hexo.base_dir;
let manifest = {};
let assets = [];
let themeBootstrap = '';
let archiveCover = {};

// Ship only the SVG glyphs used by this site, retaining the existing fa-* API.
function iconCSS() {
  const bank = JSON.parse(fs.readFileSync(path.join(root, 'theme-assets/fontawesome/studio-icons.json')));
  const names = new Set(['copy', 'check-circle', 'times-circle', 'angle-down']);
  function scan(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      if (entry.name === 'data') continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) scan(file);
      else if (/\.(?:njk|md|html|js|yml)$/.test(file)) {
        const content = fs.readFileSync(file, 'utf8');
        for (const match of content.matchAll(/\bfa-([a-z0-9]+(?:-[a-z0-9]+)*)/g)) names.add(match[1]);
      }
    }
  }
  scan(path.join(root, 'source'));
  scan(path.join(root, 'themes/next/layout'));
  let css = '/*! Font Awesome Free 7.0.0 SVG icons: CC BY 4.0; see theme-assets/fontawesome/FONT-AWESOME-LICENSE.txt. */\n';
  css += '.fa,.fas,.far,.fab{display:inline-block;font-style:normal;font-variant:normal;line-height:1;vertical-align:-.125em}.fa::before,.fas::before,.far::before,.fab::before{content:"";display:inline-block;width:1em;height:1em;background:currentColor;-webkit-mask:var(--studio-icon) center/contain no-repeat;mask:var(--studio-icon) center/contain no-repeat}.fa-fw{width:1.25em;text-align:center}';
  const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  for (const name of [...names].sort()) {
    const icon = bank.icons[name] || bank.icons[bank.aliases[name]];
    if (!icon) continue; // Utility classes, such as fa-fw, are not glyphs.
    css += `.fa-${name}{--studio-icon:${url(icon.solid || icon.brands || icon.regular)}}`;
    if (icon.regular) css += `.far.fa-${name}{--studio-icon:${url(icon.regular)}}`;
    if (icon.brands) css += `.fab.fa-${name}{--studio-icon:${url(icon.brands)}}`;
  }
  return css;
}

hexo.extend.filter.register('before_generate', async () => {
  const nextManifest = {};
  const nextAssets = [];
  function add(name, extension, content) {
    const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
    const route = `assets/studio/${name}.${hash}.${extension}`;
    nextManifest[name] = '/' + route;
    nextAssets.push({path: route, data: content});
    return nextManifest[name];
  }
  // Keep the approved artwork byte-for-byte, independently cacheable. Its early
  // preload selects the actual visit theme and orientation before the CSS loads.
  const original = 'v9';
  const selected = 'white-pure-v1';
  const previewGrade = process.env.STUDIO_WHITE_LIGHT;
  const previewDir = process.env.STUDIO_WHITE_LIGHT_DIR;
  if (previewGrade && previewGrade !== 'original' &&
      (!['gentle', 'pure', 'gallery'].includes(previewGrade) || !previewDir)) {
    throw new Error('White Light preview requires a valid grade and STUDIO_WHITE_LIGHT_DIR');
  }
  let ambientCSS = ':root{';
  const ambientManifest = {};
  for (const orientation of ['landscape', 'portrait']) {
    const light = `light-${orientation}`;
    const dark = `dark-${orientation}`;
    const files = [
      [light, previewGrade && previewGrade !== 'original'
        ? path.join(previewDir, `halo-${light}-white-${previewGrade}.webp`)
        : path.join(root, `source/images/ambient/halo-${light}-${previewGrade === 'original' ? original : selected}.webp`)],
      [dark, path.join(root, `source/images/ambient/halo-${dark}-v2.webp`)]
    ];
    for (const [name, file] of files) {
      const buffer = fs.readFileSync(file);
      const url = add('ambient-' + name, 'webp', buffer);
      ambientManifest[name] = url;
      ambientCSS += `--ambient-${name}:url("${url}");`;
    }
  }
  ambientCSS += '}';
  const bootstrap = await minify(
    fs.readFileSync(path.join(root, 'source/js/studio-theme-state.js'), 'utf8') + '\n;\n' +
    '(' + fs.readFileSync(path.join(root, 'source/js/studio-ambient.js'), 'utf8') + ')' +
    '(' + JSON.stringify(ambientManifest) + ');',
    {compress: {passes: 2}, mangle: true}
  );
  themeBootstrap = bootstrap.code;
  const css = new CleanCSS({level: 1, rebase: false}).minify(
    fs.readFileSync(path.join(root, 'source/css/studio.css'), 'utf8') + '\n' + iconCSS() + '\n' + ambientCSS
  );
  if (css.errors.length) throw new Error(css.errors.join('\n'));
  add('style', 'css', css.styles);
  const aboutCSS = new CleanCSS({level: 1, rebase: false}).minify(
    fs.readFileSync(path.join(root, 'source/css/studio-about.css'), 'utf8')
  );
  if (aboutCSS.errors.length) throw new Error(aboutCSS.errors.join('\n'));
  add('about', 'css', aboutCSS.styles);
  for (const [name, files] of Object.entries({
    archive: ['studio-archive.css', 'studio-archive-art.css'],
    links: ['studio-links.css']
  })) {
    const result = new CleanCSS({level: 1, rebase: false}).minify(
      files.map(file => fs.readFileSync(path.join(root, 'source/css', file), 'utf8')).join('\n')
    );
    if (result.errors.length) throw new Error(result.errors.join('\n'));
    add(name, 'css', result.styles);
  }
  // The selected photograph gets small viewing copies, with its full framing
  // and original file retained. Sharp's default output strips private metadata.
  const coverFile = path.join(root, 'source/_posts/eight-thousand-miles/000008-2.jpg');
  if (!fs.existsSync(coverFile)) throw new Error('[Editorial] Restore source/_posts/eight-thousand-miles/000008-2.jpg from the complete author checkout before building the selected photograph.');
  const candidates = [];
  for (const width of [480, 960]) {
    const {data, info} = await sharp(coverFile).rotate().toColourspace('srgb')
      .resize({width, height: width, fit: 'inside', withoutEnlargement: true})
      .webp({quality: 82, effort: 5}).toBuffer({resolveWithObject: true});
    const url = add('archive-cover-' + width, 'webp', data);
    candidates.push({url, width: info.width});
    archiveCover = {width: info.width, height: info.height};
  }
  archiveCover.srcset = [...new Map(candidates.map(item => [item.width, item])).values()]
    .map(item => item.url + ' ' + item.width + 'w').join(', ');
  add('research-data', 'json', fs.readFileSync(path.join(root, 'theme-assets/research/observations.json'), 'utf8'));
  for (const [key, file] of [['refbound', 'refbound-query-flow.svg'], ['asv', 'asv-gain-pairs.svg']]) {
    const original = fs.readFileSync(path.join(root, 'source/images/about', file), 'utf8');
    add('research-fallback-' + key, 'svg', compactPublicationSVG(original));
  }
  add('photography', 'css', fs.readFileSync(path.join(root, 'source/css/photography.css'), 'utf8'));
  const bundles = {
    core: ['source/js/site-language.js', 'source/js/studio-motion.js', 'source/js/studio-navigation.js', 'source/js/studio.js'],
    edge: ['source/js/studio-home-intent.js'],
    content: ['themes/next/source/js/config.js', 'themes/next/source/js/utils.js'],
    orrery: ['source/js/studio-orrery-loader.js'],
    'research-art': ['source/js/studio-research-art.js'],
    'archive-art': ['source/js/studio-archive-art.js'],
    'monet-links': ['source/js/monet-links.js']
  };
  for (const [name, files] of Object.entries(bundles)) {
    const result = await minify(files.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n;\n'), {
      compress: {passes: 2}, mangle: true, format: {comments: /^!/}
    });
    add(name, 'js', result.code);
  }
  manifest = nextManifest;
  assets = nextAssets;
});
// A tab opened before a watch rebuild can still request the previous stylesheet.
// Run after Hexo's route and static middleware so existing hashes keep their contents.
hexo.extend.filter.register('server_middleware', app => {
  if (hexo.env.args.static || hexo.env.args.s) return;
  app.use((req, res, next) => {
    const pathname = req.url.split('?')[0];
    const match = /^\/assets\/studio\/(style|about|photography|archive|links)\.[a-f0-9]{12}\.css$/.exec(pathname);
    if (!['GET', 'HEAD'].includes(req.method) || !match) return next();
    const current = manifest[match[1]];
    if (!current || current === pathname) return next();
    res.writeHead(302, {'Location': current, 'Cache-Control': 'no-store'});
    res.end();
  });
}, 20);
hexo.extend.generator.register('studio-assets', () => {
  const output = [...assets];
  // Cached HTML can outlive a deployment; keep previously shipped content hashes.
  const compatibility = path.join(root, 'theme-assets/studio-compat');
  if (fs.existsSync(compatibility)) {
    for (const name of fs.readdirSync(compatibility)) {
      if (/^(?:(?:style|about|photography|archive|links|core|content|math|orrery|research-art|archive-art|monet-links)\.[a-f0-9]{12}\.(?:css|js)|research-data\.[a-f0-9]{12}\.json|research-fallback-(?:refbound|asv)\.[a-f0-9]{12}\.svg|ambient-(?:light|dark)-(?:landscape|portrait)\.[a-f0-9]{12}\.webp|archive-cover-(?:480|960)\.[a-f0-9]{12}\.webp)$/.test(name) && !output.some(asset => asset.path === 'assets/studio/' + name)) {
        output.push({path: 'assets/studio/' + name, data: () => fs.createReadStream(path.join(compatibility, name))});
      }
    }
  }
  // Keep MathJax components and fonts same-origin; its loader discovers these paths.
  const base = path.join(root, 'node_modules/mathjax/es5');
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else output.push({path: 'vendor/mathjax/' + path.relative(base, file).split(path.sep).join('/'), data: () => fs.createReadStream(file)});
    }
  }
  visit(base);
  output.push({path: 'vendor/mathjax/LICENSE', data: () => fs.createReadStream(path.join(root, 'node_modules/mathjax/LICENSE'))});
  return output;
});
hexo.extend.helper.register('studio_asset', name => manifest[name]);
hexo.extend.helper.register('studio_theme_bootstrap', () => themeBootstrap);
hexo.extend.helper.register('studio_archive_cover', () => archiveCover);
hexo.extend.helper.register('studio_has_math', page => {
  if (page.mathjax === false) return false;
  if (page.mathjax === true) return true;
  const content = String(page.content || '').replace(/<(pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  return /\$\$|\\\(|\\\[|\$(?!\s|\d+[.,]?\d*\b)[^$\n]+\$/.test(content);
});
