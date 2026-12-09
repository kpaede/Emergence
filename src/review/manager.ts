import {t as tr} from '../i18n';
import type {AnalysisResult, GraphSnapshot, Profile, Suggestion} from '../types';
import {assert, clone} from '../util';
import {validateSuggestion} from './validator';
import {refreshTargetMatch} from './target-matches';

export interface ReviewState {analysis:AnalysisResult;applied:[string,Suggestion][]}

export class ReviewManager {
 private result?: AnalysisResult;
 private appliedIdeas = new Map<string, Suggestion>();
 revision = 0;
 set(result: AnalysisResult): void {
  this.result = clone(result); this.revision++;
  this.appliedIdeas.clear();
  for (const s of this.result.suggestions) s.status = 'pending';
 }
 snapshot():ReviewState|undefined {return this.result?{analysis:clone(this.result),applied:clone([...this.appliedIdeas])}:undefined;}
 restore(state:ReviewState):void {this.result=clone(state.analysis);this.appliedIdeas=new Map(clone(state.applied));this.revision++;}
 get analysis(): AnalysisResult | undefined {return this.result ? clone(this.result) : undefined;}
 refreshTargets(graph: GraphSnapshot): void {
  if (!this.result?.perField && !this.result?.associative) return;
  let changed = false;
  for (const s of this.result.suggestions) if (s.status === 'pending') changed = refreshTargetMatch(s, graph) || changed;
  if (changed) this.revision++;
 }
 clear(): void {this.result = undefined; this.appliedIdeas.clear(); this.revision++;}
 consumeIdea(id: string, journalId: string, version: string): void {
  const s = this.result?.suggestions.find(s => s.id === id); if (!s || !this.result) return;
  this.appliedIdeas.set(journalId, clone(s));
  this.result.suggestions = this.result.suggestions.filter(s => s.id !== id);
  this.result.sourceVersion = version;
  for (const remaining of this.result.suggestions) remaining.sourceVersion = version;
  this.revision++;
 }
 restoreIdea(journalId: string, version: string): void {
  const s = this.appliedIdeas.get(journalId); if (!s || this.result?.id !== s.analysisId) return;
  this.result.suggestions.push({...s, status: 'pending', sourceVersion: version});
  this.result.sourceVersion = version; this.appliedIdeas.delete(journalId); this.revision++;
 }
 setCandidateStatus(id: string, status: 'proposed' | 'keep-for-later' | 'rejected'): void {
  const c = this.result?.candidates.find(c => c.id === id); assert(c, tr("labels.candidate_is_missing")); c.status = status;
 }
 proposeCandidateLink(id: string, target: string, field: string, property: string, outputId: string): void {
  const result = this.result; assert(result?.status === 'complete', tr("common.only_complete_analyses_can_suggest_wiki_links"));
  const candidate = result.candidates.find(c => c.id === id); assert(candidate && candidate.status !== 'rejected', tr("common.the_candidate_is_missing_or_was_rejected"));
  result.suggestions.push({id: crypto.randomUUID(), analysisId: result.id, source: result.source, sourceVersion: result.sourceVersion,
   operation: 'add', target, targetKind: 'unresolved', field, property, value: `[[${target.replace(/\.md$/u, '')}]]`,
   reason: candidate.reason, evidence: candidate.evidence, confidence: 'medium', status: 'pending', outputId});
  this.revision++;
 }
 decide(id: string, decision: 'accepted' | 'rejected', graph: GraphSnapshot, content: string, profile: Profile): void {
  const s = this.result?.suggestions.find(s => s.id === id); assert(s, tr("labels.suggestion_is_missing"));
  if (decision === 'accepted') {
   assert(this.result?.status === 'complete', tr("common.partial_or_cancelled_analyses_cannot_write_data"));
   assert(!validateSuggestion(s, graph, content, profile).some(i => i.level === 'block'), tr("common.the_suggestion_has_blocking_validation_errors"));
  }
  s.status = decision; this.revision++;
 }
 edit(id: string, patch: Pick<Suggestion, 'target' | 'targetKind' | 'field' | 'property' | 'value'> & Partial<Pick<Suggestion, 'targetLabel' | 'targetCandidates' | 'targetSelected'>>): void {
  const s = this.result?.suggestions.find(s => s.id === id); assert(s, tr("labels.suggestion_is_missing"));
  if (!Object.prototype.hasOwnProperty.call(patch, 'targetSelected')) s.targetSelected = true;
  Object.assign(s, patch); s.status = 'pending'; this.revision++;
 }
 rejectPending(): void {for (const s of this.result?.suggestions ?? []) if (s.status === 'pending') s.status = 'rejected'; this.revision++;}
 accepted(): Suggestion[] {
  assert(this.result?.status === 'complete', tr("common.only_complete_analyses_can_be_approved"));
  assert(this.result.suggestions.every(s => s.status !== 'pending'), tr("common.unreviewed_suggestions_block_approval"));
  const accepted = this.result.suggestions.filter(s => s.status === 'accepted');
  assert(accepted.length > 0, tr("common.no_accepted_changes"));
  return clone(accepted);
 }
}
