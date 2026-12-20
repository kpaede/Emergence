import { t } from '../../i18n';
import { encodeNodeContent, frontmatterEnd, outlineVersion } from '../../domain/outline-format';
import { previewMigration } from '../../domain/outline-migration';
import { flattenOutline, isOutlineCompatible, parseOutline } from '../../utils/outline';
import { parseNoteProperties } from '../../integration/note-view-preference';
import { isCardHeading } from './outline-syntax';

/** Generate an editable v2 projection in memory. Never change the preferred view. */
export function projectMarkdown(source: string): string {
  if (/\r(?!\n)/.test(source) || (source.includes('\r\n') && /(^|[^\r])\n/.test(source))) {
    throw new Error(t("Mixed line endings. The file remains unchanged.", "Uneinheitliche Zeilenumbrüche. Die Datei bleibt unverändert."));
  }
  const lines = source.split(/\r?\n/);
  const end = frontmatterEnd(lines);
  const properties = parseNoteProperties(source);
  const version = outlineVersion(source);
  const implicit = version === 1 && properties?.['eome-view'] === 'workshop';
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const header = end ? lines.slice(0, end) : ['---', '---'];
  if (version === 1 && !implicit) header.splice(1, 0, 'eome-outline-format: 2');
  const body = lines.slice(end);
  const proposed = [...header, ...body].join(newline);
  if (!body.some(line => line.trim())) return proposed;

  // Prefer EOME's existing hierarchy. For a manually typed argument outline,
  // recognise two-space continuation lines even without a format property.
  const typed = body.some(line => /^\t*- /.test(line) && isCardHeading(line.replace(/^\t*- (?:\[[ xX]\] )?/, '')));
  const migrated = version === 2 ? source : typed || implicit ? ['---', 'eome-outline-format: 2', '---', ...body].join(newline) : isOutlineCompatible(source) ? previewMigration(source).after : undefined;
  if (migrated) {
    const nodes = flattenOutline(parseOutline(migrated));
    if (nodes.length) {
      const input = migrated.split(/\r?\n/);
      return [...header,...input.slice(frontmatterEnd(input))].join(newline);
    }
  }
  return [...header,...encodeNodeContent(body.join('\n'),'none',''),''].join(newline);
}
