// Export the shared editor delta, including uncommitted changes and new files.
// Neither repository's index or working tree is modified.
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const upstream=process.argv[2];
if(!upstream)throw Error('Usage: node scripts/eome-patch.mjs <local EOME checkout>');
const pin=JSON.parse(readFileSync(new URL('../src/eome/upstream.json',import.meta.url),'utf8'));
const scratch=mkdtempSync(join(tmpdir(),'emergence-eome-patch-'));
try {
  const base=join(scratch,'base');
  mkdirSync(base);
  const archive=join(scratch,'base.tar');
  execFileSync('git',['-C',resolve(upstream),'archive','-o',archive,pin.commit,'--',...pin.paths]);
  execFileSync('tar',['-xf',archive,'-C',base]);
  cpSync(fileURLToPath(new URL('../vendor/eome',import.meta.url)),join(scratch,'editor'),{recursive:true});
  const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
  const shared=/^\/\* BEGIN shared EOME styles \*\/\n([\s\S]*?)^\/\* END shared EOME styles \*\/$/m.exec(css);
  if(!shared)throw Error('Missing shared EOME section in styles.css.');
  writeFileSync(join(scratch,'editor','styles.css'),shared[1]);
  const diff=spawnSync('git',['diff','--no-index','--binary','--no-ext-diff','--','base','editor'],{cwd:scratch,stdio:'inherit'});
  if(diff.error)throw diff.error;
  if(diff.status!==0&&diff.status!==1)throw Error('Could not export the editor changes.');
} finally {
  rmSync(scratch,{recursive:true,force:true});
}
