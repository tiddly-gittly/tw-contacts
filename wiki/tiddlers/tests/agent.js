describe('Contacts agent', function() {
  const plugin = '$:/plugins/linonetwo/contacts';
  const source = $tw.wiki.getTiddler(`${plugin}/agent/DataSource`);

  const find = (contactName, wiki = $tw.wiki) => wiki.filterTiddlers(
    source.fields.filter, $tw.rootWidget.makeFakeWidgetWithVariables({ contactName }),
  );

  it('describes an optional contact name filter', function() {
    expect($tw.wiki.getTiddler(`${plugin}/agent/Describe`).hasTag('$:/tags/AI/Prompt/Describe')).toBe(true);
    expect(source.hasTag('$:/tags/AI/Prompt/DataSource')).toBe(true);
    const schema = JSON.parse(source.fields.parameters);
    expect(schema.properties.contactName.type).toBe('string');
    expect(schema.required || []).not.toContain('contactName');
    expect(schema.additionalProperties).toBe(false);
  });

  it('lists both contact tags and searches titles and captions, not notes', function() {
    const all = $tw.wiki.filterTiddlers(source.fields.filter);
    expect(all).toEqual(['Alex Chen', '林晓']);
    expect(find('')).toEqual(all);
    expect(find('aLe')).toEqual(['Alex Chen']);
    expect(find('小林')).toEqual(['林晓']);
    expect(find('林晓')).toEqual(['林晓']);
    expect(find('读书会')).toEqual([]);
  });

  it('matches literal names in configured groups, excluding drafts and system entries', function() {
    const wiki = new $tw.Wiki();
    wiki.addTiddlers([
      { title: 'Lin [A+B]', tags: ['Work contacts'] },
      { title: 'Draft', tags: ['联系人'], 'draft.of': '林晓' },
      { title: '$:/System', tags: ['Contact'] },
    ]);
    expect(find('', wiki)).toEqual([]);
    wiki.addTiddler({ title: `${plugin}/configs/tags/contact`, text: '[[Work contacts]]' });
    expect(find('[A+B]', wiki)).toEqual(['Lin [A+B]']);
  });
});
