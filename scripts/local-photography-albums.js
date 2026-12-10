'use strict';
const photographyAlbums = require('./lib/photography-albums.cjs');
hexo.extend.helper.register('photography_albums', pages => photographyAlbums(pages.toArray()));
