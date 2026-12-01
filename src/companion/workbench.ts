import {t} from '../i18n';
import {newId,type CompanionDocument,type CompanionSection,type NavigationHeading,type SourceHeading} from './model';
import {navigationOutline} from './outline-rules';
import {reconcile} from './reconcile';

export type CompanionOrganization='headings'|'free';
export interface HeadingAssignment {source:string;heading:NavigationHeading}
export interface AssignmentTarget {title:string;section?:string;assignment?:HeadingAssignment}

export function freeThoughts(document:CompanionDocument):CompanionSection|undefined{return document.organization==='free'?document.sections.find(section=>section.state==='general'):undefined;}
/** A general section already uses every existing editor, move operation and storage layout. */
export function withWorkbench(document:CompanionDocument):CompanionDocument{
 const next=structuredClone(document);next.organization='free';
 if(!next.sections.some(section=>section.state==='general'))next.sections.push({id:newId(),title:t('companion.freeThoughts'),level:1,state:'general',raw:next.newline,format:2});
 return next;
}
export function assignmentTargets(document:CompanionDocument,current:string):AssignmentTarget[]{
 const free=freeThoughts(document),targets:AssignmentTarget[]=free&&free.id!==current?[{title:t('companion.freeThoughts'),section:free.id}]:[];
 for(const heading of document.outline??[])if(heading.kind==='section'&&heading.section!==current&&!document.unavailableFiles?.[heading.section??'']){
  const titles=[heading.title||t('companion.untitled')];let parent=heading.parent;while(parent>=0){const ancestor=document.outline?.[parent];if(!ancestor)break;titles.unshift(ancestor.title||t('companion.untitled'));parent=ancestor.parent;}
  targets.push({title:t('companion.assignmentHeading',{title:titles.join(' › '),line:heading.line+1}),assignment:{source:document.source,heading:{...heading}}});
 }
 return targets;
}
/** Resolve against the source at save time. An obsolete outline index alone is never a target. */
export function assignableSection(document:CompanionDocument,headings:SourceHeading[],assignment:HeadingAssignment,tracked?:ReadonlyMap<string,number>):{document:CompanionDocument;section:string}{
 if(document.organization!=='free'||document.source!==assignment.source||assignment.heading.kind!=='section')throw new Error(t('companion.assignmentChanged'));
 const expected=assignment.heading,from=tracked?.get(expected.key)??expected.from,duplicates=headings.filter(heading=>heading.title===expected.title&&heading.level===expected.level).length>1;
 const index=headings.findIndex(heading=>heading.from===from&&heading.title===expected.title&&heading.level===expected.level&&(!duplicates||heading.body===expected.body));
 if(index<0)throw new Error(t('companion.assignmentChanged'));
 const next=reconcile(document,'',tracked,headings).document,target=next.outline?.[index];
 if(target?.kind!=='section')throw new Error(t('companion.assignmentChanged'));
 let section=next.sections.find(section=>section.id===target.section);
 if(!section){const heading=headings[index]!;section={id:newId(),title:heading.title,level:heading.level,state:'linked',raw:next.newline,format:2,base:{...heading,index}};next.sections.push(section);next.outline=navigationOutline(next,headings);}
 return {document:next,section:section.id};
}
