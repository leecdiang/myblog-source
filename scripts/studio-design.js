'use strict';
const sections = [
  {id: 'technology', label: '技术与研究', names: ['Silicon & Circuits', '计算机体系结构']},
  {id: 'everyday', label: '日常与实践', names: ['Everyday Anatomy']},
  {id: 'photography', label: '影像与旅行', names: ['Visual Narrative']}
];
function sectionFor(post) {
  const names = post.categories.toArray().map(c => c.name);
  return sections.find(section => section.names.some(name => names.includes(name)))?.id || 'other';
}
hexo.extend.helper.register('studio_section', sectionFor);
hexo.extend.helper.register('studio_sections', function (posts) {
  const items = posts.toArray();
  const groups = sections.map(section => ({...section, count: items.filter(post => sectionFor(post) === section.id).length}));
  const other = items.filter(post => sectionFor(post) === 'other').length;
  if (other) groups.push({id: 'other', label: '其他', count: other});
  return groups.filter(group => group.count);
});
