describe('Contacts agent', function() {
  const plugin = '$:/plugins/linonetwo/contacts';
  const source = $tw.wiki.getTiddler(`${plugin}/agent/DataSource`);

  it('publishes a Chinese overview and a read-only contact source', function() {
    for (const role of ['Describe', 'DataSource']) {
      const title = `${plugin}/agent/${role}`;
      expect($tw.wiki.getTiddlersWithTag(`$:/tags/AI/Prompt/${role}`)).toEqual([title]);
      expect($tw.wiki.getTiddler(title).fields.language).toBe('zh-Hans');
    }
    expect($tw.wiki.getTiddlerText(`${plugin}/agent/Describe`)).toMatch(/姓名.*通讯录.*联系人/);
    expect(source.fields.description).toContain('contactName');
    expect($tw.wiki.getTiddlersWithTag('$:/tags/AI/Prompt/Actions')).toEqual([]);
    expect($tw.wiki.getTiddlersWithTag('$:/tags/AI/Tool')).toEqual([]);
  });

  it('searches names in titles and captions using the configured contact tags', function() {
    const wiki = new $tw.Wiki();
    wiki.addTiddlers([
      source,
      { title: 'Alice', tags: ['Contact', '联系人'], text: '小林' },
      { title: 'Bob', tags: ['Contact'] },
      { title: '小林同学', tags: ['联系人'] },
      { title: 'ID1', tags: ['Work contacts'], caption: '小林' },
      { title: 'ID2', tags: ['Colleagues'], caption: '小林' },
      { title: '小林的笔记' },
      { title: '小林草稿', tags: ['联系人'], 'draft.of': '小林同学' },
      { title: '$:/小林', tags: ['Contact'] },
    ]);
    const find = contactName => wiki.filterTiddlers(source.fields.filter, $tw.rootWidget.makeFakeWidgetWithVariables({ contactName }));
    expect(wiki.filterTiddlers(source.fields.filter)).toEqual(['Alice', 'Bob', '小林同学']);
    expect(find('小林')).toEqual(['小林同学']);
    wiki.addTiddler({ title: `${plugin}/configs/tags/contact`, text: '[[Work contacts]] Colleagues' });
    expect(find('小林')).toEqual(['ID1', 'ID2', '小林同学']);
    expect(find('aLi')).toEqual(['Alice']);
    expect(find('王明')).toEqual([]);
    wiki.addTiddler({ title: 'ID3', tags: ['Colleagues'], caption: 'Lin [A+B]' });
    expect(find('[A+B]')).toEqual(['ID3']);
    expect(find('')).toEqual(wiki.filterTiddlers(source.fields.filter));
  });
});
