import { defaultNotation,setNotation } from './experimental/argument-workshop/card-language';
import { Notice, PluginSettingTab, Setting, type Plugin } from 'obsidian';
import { language, setLanguage, t, type Language } from './i18n';

export function savedLanguage(data: unknown): Language {
  return data && typeof data === 'object' && 'language' in data && data.language === 'de' ? 'de' : 'en';
}

export class LanguageSettings extends PluginSettingTab {
  constructor(private readonly owner: Plugin) { super(owner.app, owner); }

  getSettingDefinitions() {
    return [{
      name: t('Interface language','Sprache der Oberfläche'),
      desc: t('Applies to mind maps and the argument workshop. Note contents stay unchanged.',
        'Gilt für Mindmaps und die Argumentationswerkstatt. Notizinhalte bleiben unverändert.'),
      control: {type:'dropdown' as const,key:'language',defaultValue:'en',options:{ en:'English',de:'Deutsch' }},
    },{name:t('Workshop notation','Werkstattnotation'),desc:t('Default for new cards','Standard für neue Karten'),control:{type:'dropdown' as const,key:'notation',defaultValue:'de',options:{ en:'English',de:'Deutsch' }}}];
  }

  getControlValue(key:string) { return key==='notation'?defaultNotation():key==='language' ? language() : undefined; }

  async setControlValue(key:string,value:unknown) {
    if ((key!=='language' && key!=='notation') || (value!=='de' && value!=='en') || value===this.getControlValue(key)) return;
    try {
      const previous: unknown = await this.owner.loadData();
      const data = previous && typeof previous==='object' ? previous : {};
      await this.owner.saveData({...data,[key]:value});
    } catch {
      new Notice(t('Could not save the language preference.', 'Spracheinstellung konnte nicht gespeichert werden.'));
      return;
    }
    if(key==='notation') setNotation(value);else setLanguage(value);
  }

  // Obsidian 1.8.7–1.12 uses the imperative settings API.
  display(): void {
    this.containerEl.empty();
    for(const {name,desc,control} of this.getSettingDefinitions())
    new Setting(this.containerEl).setName(name).setDesc(desc)
      .addDropdown(dropdown=>dropdown.addOptions(control.options)
        .setValue(this.getControlValue(control.key)!).onChange(async value=>{
          dropdown.setDisabled(true);
          await this.setControlValue(control.key,value);
          this.display();
        }));
  }
}
