'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const CleanCSS = require('clean-css');
const {minify} = require('terser');
const root = hexo.base_dir;
let manifest = {};
let assets = [];
let themeBootstrap = '';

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
  const bootstrap = await minify(fs.readFileSync(path.join(root, 'source/js/studio-theme-state.js'), 'utf8'), {
    compress: {passes: 2}, mangle: true
  });
  themeBootstrap = bootstrap.code;
  function add(name, extension, content) {
    const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
    const route = `assets/studio/${name}.${hash}.${extension}`;
    nextManifest[name] = '/' + route;
    nextAssets.push({path: route, data: content});
  }
  // Keep the original artwork byte-for-byte: shrinking it erases its texture.
  // Embedding preserves first-paint availability without a late image request.
  // Explicit local preview only; production remains on the reviewed v9 assets
  // until one actual browser-reviewed grade is selected and committed.
  const whiteGrade = process.env.STUDIO_WHITE_LIGHT;
  const whiteDir = process.env.STUDIO_WHITE_LIGHT_DIR;
  if (whiteGrade && (!['gentle', 'pure', 'gallery'].includes(whiteGrade) || !whiteDir)) {
    throw new Error('White Light preview requires a valid grade and STUDIO_WHITE_LIGHT_DIR');
  }
  let ambientCSS = ':root{';
  for (const [name, file] of Object.entries({
    'light-landscape': 'halo-light-landscape-v9.webp',
    'light-portrait': 'halo-light-portrait-v9.webp',
    'dark-landscape': 'halo-dark-landscape-v2.webp',
    'dark-portrait': 'halo-dark-portrait-v2.webp'
  })) {
    const preview = whiteGrade && name.startsWith('light-');
    const buffer = fs.readFileSync(preview
      ? path.join(whiteDir, 'halo-' + name + '-white-' + whiteGrade + '.webp')
      : path.join(root, 'source/images/ambient', file));
    ambientCSS += `--ambient-${name}:url("data:image/webp;base64,${buffer.toString('base64')}");`;
  }
  ambientCSS += '}';
  const css = new CleanCSS({level: 1, rebase: false}).minify(
    fs.readFileSync(path.join(root, 'source/css/studio.css'), 'utf8') + '\n' + iconCSS() + '\n' + ambientCSS
  );
  if (css.errors.length) throw new Error(css.errors.join('\n'));
  add('style', 'css', css.styles);
  add('research-data', 'json', fs.readFileSync(path.join(root, 'theme-assets/research/observations.json'), 'utf8'));
  add('photography', 'css', fs.readFileSync(path.join(root, 'source/css/photography.css'), 'utf8'));
  const bundles = {
    core: ['source/js/site-language.js', 'source/js/studio-motion.js', 'source/js/studio-navigation.js', 'source/js/studio.js', 'source/js/studio-home-intent.js'],
    content: ['themes/next/source/js/config.js', 'themes/next/source/js/utils.js'],
    orrery: ['source/js/studio-orrery-loader.js'],
    'research-art': ['source/js/studio-research-art.js']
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
    const match = /^\/assets\/studio\/(style|photography)\.[a-f0-9]{12}\.css$/.exec(pathname);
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
      if (/^(?:(?:style|photography|core|content|math|orrery|research-art)\.[a-f0-9]{12}\.(?:css|js)|research-data\.[a-f0-9]{12}\.json)$/.test(name) && !output.some(asset => asset.path === 'assets/studio/' + name)) {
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
hexo.extend.helper.register('studio_has_math', page => {
  if (page.mathjax === false) return false;
  if (page.mathjax === true) return true;
  const content = String(page.content || '').replace(/<(pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  return /\$\$|\\\(|\\\[|\$(?!\s|\d+[.,]?\d*\b)[^$\n]+\$/.test(content);
});
