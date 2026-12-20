import type {ShortcutRun} from '../shortcuts/runs';
import type {EmergenceController} from '../controller';

export interface PreviousAnswer {runId:string;name:string;text:string}
/** Attach exactly the answer displayed by the result pager. */
export function previousAnswer(c:EmergenceController,selectedRun?:string):PreviousAnswer|undefined {
 const runs=c.shortcutRuns?.items??[],id=selectedRun??c.agencySelectedRun;
 const run=id?runs.find(run=>run.id===id):undefined;
 return answerText(run);
}
function answerText(run?:ShortcutRun):PreviousAnswer|undefined {
 if(!run||run.status!=='complete'||run.agency?.task==='ideas'||run.input==='fieldIdeas')return;
 const text=run.answerEdit??run.outputs.filter(output=>output.kind==='text').map(output=>output.text).join('\n\n');
 if(!text.trim())return;
 return {runId:run.id,name:run.name,text};
}
