import type { ITiddlyWiki } from 'tiddlywiki';

export function execute({ name }: { name: string }, { $tw }: { $tw: ITiddlyWiki }) {
  if (typeof name !== 'string' || !name.trim() || name.length > 60) throw new Error('Provide a contact name');
  const { wiki } = $tw;
  const query = name.trim().toLowerCase();
  const names = [];
  const tags = new Set(['Contact', '联系人', ...wiki.getTiddlerList('$:/plugins/linonetwo/contacts/configs/tags/contact', 'text')]);
  const seen = new Set<string>();
  for (const tag of tags) {
    for (const title of wiki.getTiddlersWithTag(tag)) {
      if (seen.has(title) || wiki.isSystemTiddler(title) || !wiki.tiddlerExists(title)) continue;
      seen.add(title);
      const entry = wiki.getTiddler(title);
      if (!entry || entry.isDraft()) continue;
      const label = entry.getFieldString('caption') || title;
      if (!label.toLowerCase().includes(query) && !title.toLowerCase().includes(query)) continue;
      if (names.length === 5) return { names, truncated: true };
      names.push(label.slice(0, 100));
    }
  }
  return { names, truncated: false };
}
