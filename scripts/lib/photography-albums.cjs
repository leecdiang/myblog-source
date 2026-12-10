'use strict';

const moment = require('moment-timezone');
const dayMs = 24 * 60 * 60 * 1000;

function averageMonth(works) {
  let sum = 0;
  let count = 0;
  for (const {taken: value} of works) {
    const taken = value instanceof Date ? value.toJSON() || '' : String(value ?? '').trim();
    if (!/^\d{4}-\d{2}(?:$|-\d{2}(?:$|[T ]))/.test(taken)) continue;
    const date = moment.parseZone(taken, moment.ISO_8601, true);
    if (!date.isValid()) continue;
    // Work with the camera's calendar date. Month-only entries represent the
    // midpoint between the first and last day of that month.
    const midnight = date.utcOffset(0, true).startOf('day').valueOf();
    sum += midnight + (taken.length === 7 ? (date.daysInMonth() - 1) * dayMs / 2 : 0);
    count++;
  }
  return count ? new Date(sum / count).toISOString().slice(0, 7) : '';
}

module.exports = function photographyAlbums(pages) {
  return pages.filter(p => p.layout === 'photography' && Array.isArray(p.works)).map(p => ({
    path: p.path,
    title: p.title,
    title_en: p.title_en,
    date: p.date,
    created: typeof p.date === 'string' ? moment.tz(p.date, moment.ISO_8601, true, 'Asia/Shanghai').valueOf() : Number(p.date),
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(p.album_month) ? p.album_month : averageMonth(p.works),
    count: p.works.length,
    cover: p.works.find(work => work.cover) || p.works[0]
  })).sort((a, b) =>
    b.month.localeCompare(a.month) || (b.created || 0) - (a.created || 0) || a.path.localeCompare(b.path)
  );
};
