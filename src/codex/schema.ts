import {object,type WireObject} from './rpc';

/** Codex strict output rejects uniqueItems. Keep the original schema for local validation. */
export function codexIdeaSchema(schema:unknown):WireObject {
 const compatible=structuredClone(object(schema)),ideas=object(object(compatible.properties).ideas);
 delete ideas.uniqueItems;
 return compatible;
}
