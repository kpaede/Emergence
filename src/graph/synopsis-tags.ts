import {getAllTags, type App} from 'obsidian';
import {t} from '../i18n';

export function documentTags(app: App, path: string): string[] {
 const file = app.vault.getFileByPath(path);
 const cache = file && app.metadataCache.getFileCache(file);
 return cache ? getAllTags(cache) ?? [] : [];
}

export function tagRoots(input: string): string[] {
 return [...new Set(input.split(/[\s,;]+/u).map(tag => tag.replace(/^#+|\/+$/gu, '')).filter(Boolean))];
}

/** Compare whole path components, retaining the first spelling in the note. */
export function visibleTags(tags: readonly string[], roots: readonly string[] = []): string[] {
 const allowed = new Set(tagRoots(roots.join(' ')).map(tag => tag.toLowerCase()));
 const seen = new Set<string>(), result: string[] = [];
 for (const raw of tags) {
  const name = raw.trim().replace(/^#/u, ''), key = name.toLowerCase();
  if (!name || seen.has(key)) continue;
  seen.add(key);
  let ancestor = key;
  while (allowed.size && !allowed.has(ancestor) && ancestor.includes('/')) ancestor = ancestor.slice(0, ancestor.lastIndexOf('/'));
  if (!allowed.size || allowed.has(ancestor)) result.push('#' + name);
 }
 return result;
}

interface NavigatorPlugin {
 api?: {navigation?: {navigateToTag?(tag: string): Promise<boolean>}};
}
export async function navigateToTag(app: App, tag: string): Promise<void> {
 const plugins = (app as App & {plugins?: {plugins?: Record<string, NavigatorPlugin>}}).plugins;
 const navigation = plugins?.plugins?.['notebook-navigator']?.api?.navigation;
 if (typeof navigation?.navigateToTag !== 'function') throw new Error(t('settings.navigatorMissing'));
 if (!await navigation.navigateToTag(tag)) throw new Error(t('settings.navigatorTagMissing', {tag}));
}
