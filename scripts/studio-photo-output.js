'use strict';

const {optimizeGalleryRoutes, readBytes} = require('../lib/photo-output.cjs');

// Before general article compression and content/feed metadata. Derivatives
// are made directly from each source, never from one another.
hexo.extend.filter.register('after_generate', async function () {
  const route = this.route;
  const report = await optimizeGalleryRoutes({
    list: route.list(),
    read: name => readBytes(route.get(name)),
    write: (name, data) => route.set(name, data),
    origin: this.config.url
  });
  this._studioCompressedPhotos = new Set(report.aliases);
  this.log.info(`[Photos] ${report.images} capped viewing copies and ${report.derivatives} responsive images for ${report.pages} gallery pages.`);
}, 20);
