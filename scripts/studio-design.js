'use strict';
const sections = [
  {id: 'technology', label: '技术', label_en: 'Technology', names: ['Silicon & Circuits', '计算机体系结构']},
  {id: 'everyday', label: '实践', label_en: 'Practice', names: ['Everyday Anatomy']},
  {id: 'photography', label: '影像', label_en: 'Photography', names: ['Visual Narrative']}
];
function sectionFor(post) {
  const names = post.categories.toArray().map(c => c.name);
  return sections.find(section => section.names.some(name => names.includes(name)))?.id || 'other';
}
hexo.extend.helper.register('studio_section', sectionFor);
hexo.extend.helper.register('studio_section_label', post => sections.find(section => section.id === sectionFor(post))?.label || '其他');
hexo.extend.helper.register('studio_sections', function (posts) {
  const items = posts.toArray();
  const groups = sections.map(section => ({...section, count: items.filter(post => sectionFor(post) === section.id).length}));
  const other = items.filter(post => sectionFor(post) === 'other').length;
  if (other) groups.push({id: 'other', label: '其他', count: other});
  return groups.filter(group => group.count);
});
hexo.extend.helper.register('studio_editorial_sections', function (posts) {
  const items = posts.toArray();
  return sections.map(section => ({...section, count: items.filter(post => sectionFor(post) === section.id).length}));
});
// Selection is explicit, independently editable, and resolves to real posts.
// A renamed or unpublished selection must be fixed before publishing.
hexo.extend.helper.register('studio_editorial', function () {
  const data = hexo.locals.get('data').editorial || {};
  const posts = hexo.locals.get('posts').toArray();
  const resolve = item => {
    const post = posts.find(post => post.slug === item.slug);
    if (!post) throw new Error(`Editorial selection does not match a published article: ${item.slug}`);
    return {...item, post, href: '/' + post.path + (item.anchor ? '#' + item.anchor : '')};
  };
  return {
    selected: (data.selected || []).map(resolve),
    explorations: (data.explorations || []).map(resolve)
  };
});
