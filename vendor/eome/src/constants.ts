import { localizedLabels, t } from './i18n';

declare const EOME_HOST_PREFIX: string;
const prefix = typeof EOME_HOST_PREFIX === 'string' && EOME_HOST_PREFIX === 'emergence-' ? 'emergence-' : '';
export const VIEW_TYPE_MINDMAP = `${prefix}mindmap-view` as const;
export const ICON_MINDMAP = 'flow-chart';

export const VIEW_TYPE_ARGUMENT_WORKSHOP = `${prefix}eome-argument-workshop` as const;
export const viewLabels = localizedLabels(()=>({
  mindmap: t('Open as mindmap (EOME)','Als Mindmap öffnen (EOME)'),
  workshop: t('Open in argument workshop','In Argumentationswerkstatt öffnen'),
}));
