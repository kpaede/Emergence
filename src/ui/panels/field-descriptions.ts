import {t as tr} from '../../i18n';
import {validateSettings} from '../../config';
import {button,input,select} from '../helpers';
import {disclosure,type PanelContext} from '../panel';
import {trackDisclosure} from '../disclosure-state';

/** Only the field meanings belong below the idea composer. */
export function renderFieldDescriptions(ctx:PanelContext):void {
 const {host,controller:c}=ctx,s=c.settings(),fields=c.analysisFields,state=ctx.state.analysis;
 const missing = fields.filter(field => !c.graph.snapshot.rules[field]?.description.trim());
 const descriptions = disclosure(host, missing.length ? tr("messages.missingDescriptions",{count:missing.length}) : tr("labels.field_descriptions"), state.descriptionsOpen ?? missing.length > 0, 'analysis-descriptions');
 trackDisclosure(descriptions, open => {state.descriptionsOpen = open;});
 if (c.graph.snapshot.fields.length) {
  const field = state.descriptionField ?? missing[0] ?? fields[0] ?? c.graph.snapshot.fields[0]!;
  select(descriptions, tr("fieldIdeas.field"), Object.fromEntries(c.graph.snapshot.fields.map(f => [f, f])), field, value => {state.descriptionField = value; ctx.repaint();});
  state.descriptions ??= {};
  const editor = input(descriptions, tr("labels.meaning"), state.descriptions[field] ?? s.fieldDescriptions[field] ?? c.graph.snapshot.rules[field]?.description ?? '', value => {state.descriptions![field] = value;}, true) as HTMLTextAreaElement;
  editor.rows = 4; editor.placeholder = tr("fieldIdeas.how_should_a_concept_in_this_field_relate_to_the_analyzed");
  button(descriptions.createDiv({cls: 'em-actions'}), tr("mermaid.save"), () => {void ctx.run(async () => {
   const previous = {...s.fieldDescriptions}; s.fieldDescriptions[field] = editor.value.trim();
   try {validateSettings(s); await c.persist(); delete state.descriptions![field]; c.invalidateAssignments(); c.rebuild();}
   catch (error) {s.fieldDescriptions = previous; throw error;}
  });});
 }
}
