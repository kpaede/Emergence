import {t as tr} from '../i18n';
import type {AnalysisResult,GraphSnapshot} from '../types';
import {parseAssignments,parseFieldIdeas,parseAssociativeIdeas,type fieldIdeasSchema} from './assignment-schema';
import type {prepareAssignments,AssignmentOptions} from './assignment-context';
import {assignmentTarget,alreadyAssigned} from './assignment-result';
import {assert} from '../util';
import {resolveEvidence} from './evidence';
import {shortWikilink} from '../review/wikilink';
import {refreshTargetMatch} from '../review/target-matches';

type Prepared=ReturnType<typeof prepareAssignments>;
export interface AssignmentResponsePlan {title:string;targets:Prepared['targets'];sections:Pick<Prepared['sections'][number],'content'>[];contexts:Pick<Prepared['contexts'][number],'format'|'refs'|'evidence'>[]}

/** Both model transports enter this validation and target-resolution boundary. */
export function applyAssignmentResponse(response:string,result:AnalysisResult,prepared:AssignmentResponsePlan,index:number,
 graph:GraphSnapshot,content:string,options:AssignmentOptions,signal:AbortSignal):void {
 const context=prepared.contexts[index]!,section=prepared.sections[index]!,source=result.source,id=result.id,sourceVersion=result.sourceVersion;
    const parsed = options.associative ? parseAssociativeIdeas(response, context.format) : options.perField ? parseFieldIdeas(response, context.format as ReturnType<typeof fieldIdeasSchema>) : parseAssignments(response, context.format);
    assert(!signal.aborted, tr("labels.analysis_cancelled"));
    for (const assignment of parsed.suggestions) {
     assert(!/^N\d+$/u.test(assignment.target) || context.refs.has(assignment.target), tr("fieldIdeas.unknown_target_id"));
     const target = assignmentTarget(assignment, context.refs, prepared.targets, graph, source, options);
     if (!target || target.path === source || alreadyAssigned(source, target.path, assignment.field, graph, content, options.excludeExistingTargets)
      || result.suggestions.some(s => s.target === target.path && (!options.perField || s.field === assignment.field))
      || (options.perField ? result.suggestions.filter(s => s.field === assignment.field).length >= options.perField : result.suggestions.length >= options.maxSuggestions)) {result.discarded!++; continue;}
     const evidence = assignment.evidence === 'T' ? prepared.title : resolveEvidence(assignment.evidence, context.evidence, section.content);
     result.suggestions.push({id: crypto.randomUUID(), analysisId: id, source, sourceVersion, operation: 'add',
      target: target.path, targetKind: target.kind, field: assignment.field, property: assignment.field,
      value: options.perField || options.associative ? shortWikilink(target.path) : `[[${target.path.replace(/\.md$/u, '')}]]`, reason: '', evidence, confidence: 'medium', status: 'pending', outputId: options.outputId,
      contract: 'breadcrumbs-v2', evidenceSource: assignment.evidence === 'T' ? 'title' : 'content', ...(target.label ? {targetLabel: target.label} : {})});
     if (options.perField || options.associative) refreshTargetMatch(result.suggestions.at(-1)!, graph);
    }
}
