import { Modal, type App } from 'obsidian';
import { t } from '../../../i18n';
import { importArgdown } from './parse';
import type { WorkshopDocument } from '../model';

export class ImportArgdown extends Modal {
  constructor(app:App,private readonly save:(doc:WorkshopDocument)=>Promise<void>,private readonly append=false) { super(app); }
  onOpen() {
    this.setTitle(t('Import Argdown','Argdown importieren'));
    const host=this.contentEl;
    host.addClass('eome-exchange');
    host.createEl('p',{text:this.append
      ? t('Append independent cards. The current note keeps its settings.','Hängt eigenständige Karten an. Die aktuelle Notiz behält ihre Einstellungen.')
      : t('Creates a new workshop note. The original stays unchanged.','Erstellt eine neue Werkstattnotiz. Das Original bleibt unverändert.')});
    const selected=host.createEl('select',{attr:{'aria-label':t('Vault file','Datei im Vault')}});
    selected.createEl('option',{text:t('Paste text or select a file…','Text einfügen oder Datei auswählen …'),value:''});
    const files=this.app.vault.getFiles().filter(f=>/^(argdown|ad|arg)$/i.test(f.extension));
    for (const f of files) selected.createEl('option',{text:f.path,value:f.path});
    const input=host.createEl('textarea',{attr:{rows:'9',spellcheck:'false','aria-label':'Argdown'}});
    input.placeholder='[A]: …\n  <+ [B]: …';
    const extra=new Map<string,string>();
    let include:HTMLSelectElement|undefined;
    if (files.length) {
      const details=host.createEl('details');
      details.createEl('summary',{text:t('Select @include files','Dateien für @include auswählen')});
      include=details.createEl('select',{attr:{multiple:'multiple','aria-label':'@include'}});
      for (const f of files) include.createEl('option',{text:f.path,value:f.path});
    }
    const status=host.createDiv({attr:{role:'status'}});
    const preview=host.createEl('pre',{cls:'eome-arg-source-preview'});
    const actions=host.createDiv({cls:'modal-button-container'});
    const inspect=actions.createEl('button',{text:t('Check','Prüfen')});
    const save=actions.createEl('button',{cls:'mod-cta',text:this.append?t('Append cards','Karten anhängen'):t('Create workshop','Werkstatt anlegen')});
    let document:WorkshopDocument|undefined;
    let version=0;
    const reset=()=>{
      version++; document=undefined; save.disabled=true;
      status.empty(); preview.empty();
    };
    const error=(reason:unknown)=>{ status.setText(reason instanceof Error?reason.message:String(reason)); };
    reset();
    input.oninput=reset;
    if (include) include.onchange=reset;
    selected.onchange=()=>{
      reset();
      const f=files.find(f=>f.path===selected.value);
      const current=version;
      input.value='';
      if (f) void this.app.vault.read(f).then(text=>{ if (version===current) input.value=text; }).catch(error);
    };
    inspect.onclick=()=>{
      reset();
      const current=version;
      const run=async()=>{
        extra.clear();
        for (const option of Array.from(include?.selectedOptions??[])) {
          const f=files.find(f=>f.path===option.value);
          if (f) extra.set(f.path,await this.app.vault.read(f));
          if (current!==version) return;
        }
        const result=importArgdown(input.value,extra,selected.value);
        if (!result.document.cards.length) throw new Error(t('No cards found.', 'Keine Karten gefunden.'));
        status.setText([result.profile,result.document.cards.length+t(' cards',' Karten'),...result.warnings].join(' · '));
        document=result.document;
        preview.setText(document.source);
        save.disabled=false;
      };
      void run().catch(error);
    };
    save.onclick=()=>{
      if (!document || save.disabled) return;
      save.disabled=true;
      void this.save(document).then(()=>this.close()).catch(e=>{error(e);save.disabled=false;});
    };
  }
  onClose() { this.contentEl.empty(); }
}
