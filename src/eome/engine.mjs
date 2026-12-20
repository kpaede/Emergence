// Re-export the separately type-checked upstream TypeScript project.
export {default as MindmapPlugin} from '../../vendor/eome/src/main';
export {MindmapView} from '../../vendor/eome/src/view/mindmap-view';
export {WorkshopView} from '../../vendor/eome/src/experimental/argument-workshop/workshop-view';
export {setLanguage} from '../../vendor/eome/src/i18n';
export {projectMarkdown} from '../../vendor/eome/src/experimental/argument-workshop/markdown-source';
export {readWorkshop} from '../../vendor/eome/src/experimental/argument-workshop/codec';
export {setNotation} from '../../vendor/eome/src/experimental/argument-workshop/card-language';
export {refreshLabels} from '../../vendor/eome/src/experimental/argument-workshop/codec';
import {workshopSnapshot} from '../../vendor/eome/src/experimental/argument-workshop/controller';
import {renderWorkshopMap} from '../../vendor/eome/src/experimental/argument-workshop/map-render';
import {fitWorkshopEmbed} from '../../vendor/eome/src/experimental/argument-workshop/workshop-embed';
export function previewWorkshop(host,app,file,owner,source){
 const {surface}=renderWorkshopMap(host,app,file,owner,workshopSnapshot(source));
 fitWorkshopEmbed(host,surface,owner,100);
}
