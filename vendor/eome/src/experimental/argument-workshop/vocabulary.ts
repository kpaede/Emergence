import { t, localizedLabels } from '../../i18n';
import type { LineStyle } from './line-style';
import type { Definition } from './model';

export const contentTypes = localizedLabels(() => ({
  statement: t("Statement", "Aussage"), concept: t("Concept", "Begriff"), example: t("Case / example", "Fall / Beispiel"),
  circumstance: t("State of affairs", "Sachverhalt"), question: t("Question / problem", "Frage / Problem"), argument: 'Argument', junction: t("Junction","Verbindungsknoten"),
}));
export type ContentType = keyof typeof contentTypes;
export const structures = localizedLabels(() => ({
  visual: t("Visual frame", "Visueller Rahmen"), complex: t("Complex", "Komplex"), argument: t("Argument complex", "Argumentationskomplex"), development: t("Developmental complex", "Entwicklungskomplex"),
}));
export type Structure = keyof typeof structures;
export const families = localizedLabels(() => ({
  none: t("Neutral line","Neutrale Linie"), support: t("Support", "Stützung"), critique: t("Criticism", "Kritik"), definition: t("Determination", "Bestimmung"), foundation: t("Grounding", "Fundierung"),
  illustration: t("Elucidation", "Erschließung"), tension: t("Tension", "Spannung"), development: t("Development", "Entwicklung"),
}));
export type Family = keyof typeof families;
export const subtypes: Record<Family, string[]> = {
  none: [], support: ['Begründet', 'Untermauert', 'Plausibilisiert', 'Belegt', 'Bestätigt', 'Impliziert', 'Rechtfertigt'],
  critique: ['Spricht gegen', 'Bestreitet', 'Widerlegt', 'Untergräbt', 'Schlusskritik', 'Problematisiert', 'Relativiert', 'Entkräftet'],
  definition: ['Bestimmt', 'Definiert', 'Präzisiert', 'Differenziert', 'Grenzt ab', 'Expliziert', 'Spezifiziert', 'Verallgemeinert', 'Ist Begriffsmoment von', 'Negativbestimmung'],
  foundation: ['Fundiert', 'Konstituiert', 'Ermöglicht', 'Ist notwendige Bedingung für', 'Ist hinreichende Bedingung für', 'Verursacht', 'Bringt hervor', 'Realisiert', 'Manifestiert', 'Reproduziert'],
  illustration: ['Veranschaulicht', 'Exemplifiziert', 'Konkretisiert', 'Ist Grenzfall für', 'Ist Paradigma für', 'Interpretiert', 'Kontextualisiert', 'Ist analog zu', 'Ist symptomatisch für'],
  tension: ['Steht in Spannung zu', 'Steht im Gegensatz zu', 'Widerspricht logisch', 'Bildet inneren Widerspruch mit', 'Bildet Antinomie mit', 'Setzt wechselseitig voraus'],
  development: ['Entwickelt weiter', 'Durcharbeitet', 'Revidiert', 'Bestimmt negiert', 'Hebt auf', 'Vermittelt', 'Geht über in', 'Schlägt um in'],
};
export type Direction = 'forward' | 'backward' | 'both' | 'symmetric';
export const directionNames: Record<Direction,string> = localizedLabels(() => ({
  forward:t("To target", "Zum Ziel"), backward:t("From target", "Vom Ziel"), both:t("Bidirectional", "Beidseitig"), symmetric:t("No arrow", "Ohne Pfeil"),
}));
export type DirectionSettings = Partial<Record<Family,Direction>>;
export interface Predicate extends LineStyle {
  family: Family;
  subtype?: string;
  direction: Direction;
}
export interface Relation extends Predicate {
  id: string;
  target: string;
  onRelation?: boolean;
  owner?: string;
  participants: string[];
  caption?: string;
  explanation?: string;
  process?: string;
}
export interface ToolChoice { overrideRelation?:boolean; content: ContentType; subtype?: string; predicate?: Predicate }
export const familyKeys = Object.keys(families) as Family[];
export const contentKeys = Object.keys(contentTypes) as ContentType[];
export const structureKeys = Object.keys(structures) as Structure[];
export function defaultDirection(family: Family, subtype?: string): Direction {
  return family==='none'||family==='tension' ? 'symmetric' : 'forward';
}
export function contentOf(d: Definition): ContentType | undefined {
  return d.kind === 'junction' ? 'junction' : d.kind === 'argument' ? 'argument' : d.kind === 'statement' ? d.content ?? 'statement' : undefined;
}
export function creationDefinition(content: ContentType, subtype?: string): Definition {
  return content === 'junction' ? {kind:'junction',content,label:'',subtype,junction:{participants:[],family:'none',direction:'symmetric',sketch:false}} : content === 'argument' ? { kind: 'argument', label: '', subtype }
    : { kind: 'statement', label: '', subtype, content: content === 'statement' ? undefined : content };
}
export function gloss(p: Predicate & {caption?: string}): string { return p.caption || (p.subtype || (p.family==='none' ? '' : families[p.family])); }
export function toolLabel(choice: ToolChoice): string {
  const { content, predicate } = choice;
  if (content === 'argument' && predicate?.family === 'critique') return t("Counterargument", "Gegenargument");
  if (content === 'example' && predicate?.family === 'critique') return t("Counterexample", "Gegenbeispiel");
  return contentTypes[content];
}

export function contentLabel(content: ContentType, subtype?: string) {
  return subtype || contentTypes[content];
}
