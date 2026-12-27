// After `pnpm exec tiddlywiki-plugin-dev build --output dist`: node tests/agent.cjs
const assert = require('node:assert/strict');
const tw = require('tiddlywiki').TiddlyWiki();
const plugin = require('../dist/$__plugins_linonetwo_contacts.json');
tw.preloadTiddler(plugin);
tw.boot.argv = [require('node:path').join(__dirname, 'empty'), '--version'];
tw.boot.boot(() => {
  const { wiki } = tw;
  const query = filter => Array.from(wiki.filterTiddlers(filter));
  const prompt = role => {
    const titles = query(`[all[tiddlers+shadows]tag[$:/tags/AI/Prompt/${role}]!is[draft]]`);
    assert.equal(titles.length, 1);
    assert.equal(wiki.getShadowSource(titles[0]), plugin.title);
    const { fields } = wiki.getTiddler(titles[0]);
    assert.equal(fields.language, 'zh-Hans');
    return fields;
  };
  assert.match(prompt('Describe').text, /姓名.*通讯录.*联系人/);
  const source = prompt('DataSource');
  assert.equal(wiki.getTiddlersWithTag('$:/tags/AI/Prompt/Actions').length, 0);
  assert.equal(wiki.getTiddlersWithTag('$:/tags/AI/Tool').length, 0);

  wiki.addTiddlers([
    { title: 'Alice', tags: ['Contact', '联系人'], text: '小林' },
    { title: 'Bob', tags: ['Contact'] },
    { title: '小林同学', tags: ['联系人'] },
    { title: 'ID1', tags: ['Work contacts'], caption: '小林' },
    { title: 'ID2', tags: ['Colleagues'], caption: '小林' },
    { title: '小林的笔记' },
    { title: '小林草稿', tags: ['联系人'], 'draft.of': '小林同学' },
    { title: '$:/小林', tags: ['Contact'] },
  ]);
  assert.deepEqual(query(source.filter), ['Alice', 'Bob', '小林同学']);

  // Execute the published example before and after changing the plugin's tag list.
  const example = source.text.split('\n').find(line => line.startsWith('[subfilter'));
  assert.deepEqual(query(example), ['小林同学']);
  wiki.addTiddler({ title: `${plugin.title}/configs/tags/contact`, text: '[[Work contacts]] Colleagues' });
  assert.deepEqual(query(source.filter), ['Alice', 'Bob', 'ID1', 'ID2', '小林同学']);
  assert.deepEqual(query(example), ['ID1', 'ID2', '小林同学']);
  assert.deepEqual(query(example.replace('小林', 'aLi')), ['Alice']);
  assert.deepEqual(query(example.replace('小林', '王明')), []);
  console.log('Contacts overview, configured tags and native name search OK');
});
