// After `pnpm exec tiddlywiki-plugin-dev build --output dist`: node tests/agent.cjs
const assert = require('node:assert/strict');
const tw = require('tiddlywiki').TiddlyWiki();
const plugin = require('../dist/$__plugins_linonetwo_contacts.json');
tw.preloadTiddler(plugin);
tw.boot.argv = [require('node:path').join(__dirname, 'empty'), '--version'];
tw.boot.boot(() => {
  const wiki = tw.wiki;
  function fields(role) {
    const title = `${plugin.title}/agent/${role}`;
    assert.equal(wiki.getShadowSource(title), plugin.title);
    const data = wiki.getTiddler(title).fields;
    assert.equal(data.language, 'zh-Hans');
    return data;
  }
  for (const role of ['Describe', 'DataSource', 'Actions']) {
    const prompt = fields(role);
    assert.deepEqual(Array.from(prompt.tags), [`$:/tags/AI/Prompt/${role}`]);
    assert.equal(prompt.type, 'text/plain');
    assert.ok(prompt.text.trim());
  }
  // A host can load the overview by tag without knowing the plugin's file layout.
  const overview = wiki.filterTiddlers('[all[tiddlers+shadows]tag[$:/tags/AI/Prompt/Describe]!is[draft]]');
  assert.deepEqual(Array.from(overview, title => wiki.getTiddlerText(title)), [fields('Describe').text]);
  assert.ok(fields('Describe').text.length < 100);
  assert.match(fields('Describe').text, /姓名.*通讯录.*显示名/);
  assert.doesNotMatch(fields('Describe').text, /tw_contacts_|DataSource|Actions|Tool|\$:\/|filter:/);
  const tool = fields('Find');
  for (const term of ['联系人', '通讯录', '姓名']) assert.ok(tool.description.includes(term));
  assert.deepEqual(Array.from(tool.tags), ['$:/tags/AI/Tool']);
  assert.equal(tool.name, 'tw_contacts_find');
  assert.equal(tool.kind, 'module');
  assert.equal(tw.modules.titles[tool.module].moduleType, 'tidgi-ai-tool');
  const schema = JSON.parse(tool.parameters);
  assert.equal(schema.type, 'object');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, ['name']);
  assert.ok(fields('Actions').text.includes(`${tool.name}({${schema.required.join(', ')}})`));
  assert.deepEqual(schema.properties.name, { type: 'string', minLength: 1, maxLength: 60 });
  const find = name => tw.modules.execute(tool.module).execute({ name }, { $tw: tw });
  wiki.addTiddler({ title: `${plugin.title}/configs/tags/contact`, text: '[[Work contacts]]' });
  wiki.addTiddler({ title: 'Alice', tags: ['Contact', '联系人'], telephone: 'secret', text: 'private' });
  wiki.addTiddler({ title: 'Alice B', tags: ['联系人'] });
  wiki.addTiddler({ title: 'ID3', tags: ['Work contacts'], caption: 'Alice C' });
  wiki.addTiddler({ title: 'Alice D', tags: ['Contact'], 'draft.of': '' });
  wiki.addTiddler({ title: '$:/Alice', tags: ['Contact'] });
  wiki.addTiddler({ title: 'Alice notes', text: 'Alice' });
  assert.deepEqual(Array.from(wiki.filterTiddlers(fields('DataSource').filter)), ['Alice', 'Alice B']);
  assert.deepEqual(Array.from(find('alICE').names).sort(), ['Alice', 'Alice B', 'Alice C']);
  assert.doesNotMatch(JSON.stringify(find('Alice')), /secret|private|ID3/);
  assert.equal(find('] [all[tiddlers]]').names.length, 0);
  assert.throws(() => find('  '));
  for (let i = 0; i < 4; i++) wiki.addTiddler({ title: `Alice ${i}`, tags: ['Contact'] });
  assert.equal(find('Alice').names.length, 5);
  assert.equal(find('Alice').truncated, true);
  for (const title of ['Work/36', 'Private/47']) wiki.addTiddler({ title, tags: ['联系人'], caption: '同名' });
  assert.deepEqual(Array.from(find('同名').names), ['同名', '同名']);
  assert.doesNotMatch(JSON.stringify(find('同名')), /Work|Private/);
  console.log('Contacts guide, tag selection, literal search and projection OK');
});
