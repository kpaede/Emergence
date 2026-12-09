import type {ShortcutRun} from '../shortcuts/runs';
export function originalAnswer(run:ShortcutRun):string{return run.outputs.filter(output=>output.kind==='text').map(output=>output.text).join('\n\n');}
export function answerText(run:ShortcutRun):string{return run.answerEdit??originalAnswer(run);}
