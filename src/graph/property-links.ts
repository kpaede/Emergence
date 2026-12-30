import type {Edge, GraphSnapshot, PropertyLink} from '../types';
import type {LinkCache} from './links';

/** Obsidian lists array entries as field.0, field.1, etc. Breadcrumbs can
 * prefix a missing target with the source folder. Keep its existing ID. */
export function additionalLinks(source:string,cache:LinkCache|null,edges:Edge[],resolve:(link:string)=>string|undefined):PropertyLink[]{
 const links:PropertyLink[]=[];
 if(!cache?.frontmatterLinks?.length)return links;
 const known=new Map<string,Set<string>>();
 for(const edge of edges){
  if(!edge.explicit)continue;
  const targets=known.get(edge.field)??new Set<string>();
  targets.add(edge.target);known.set(edge.field,targets);
 }
 for(const entry of cache.frontmatterLinks){
  const field=entry.key.replace(/\.\d+$/u,'');
  const path=entry.link.split(/[|#]/u)[0]!;
  if(!field||field.startsWith('emergence-')||!path)continue;
  const resolved=resolve(path),target=resolved??path.replace(/\.md$/iu,'');
  if(resolved?!resolved.endsWith('.md'):/\.(?:pdf|png|jpe?g|svg|gif|webp|mp3|mp4|canvas|excalidraw)$/iu.test(path))continue;
  const targets=known.get(field);
  if(targets?.has(target))continue;
  if(!resolved&&targets){
   const file=target+'.md';
   if(targets.has(file)||[...targets].some(id=>id.endsWith('/'+file)))continue;
  }
  links.push({source,field,target,resolved:!!resolved});
 }
 return links;
}

export function displayFields(graph:GraphSnapshot):string[]{
 return [...new Set([...graph.fields,...graph.propertyFields??[]])];
}
