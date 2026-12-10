import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
// Keep newlines so findings remain actionable; comments are not declarations.
const source=css.replace(/\/\*[\s\S]*?\*\//gu,comment=>comment.replace(/[^\n]/gu,' '));
const findings=[];
for(const [pattern,message]of [
 [/!\s*important/giu,'Avoid overriding themes with important declarations'],
 [/:has\s*\(/giu,'Use explicit component state instead of relational selectors'],
 [/(?:^|[;{])\s*(column-gap|clip-path|break-inside|text-decoration-color|text-decoration-thickness)\s*:/giu,'Use the compatible layout/decoration alternatives for the reviewed CSS features'],
])for(const match of source.matchAll(pattern))findings.push(`styles.css:${source.slice(0,match.index).split('\n').length}: ${message}`);
if(findings.length){process.stderr.write(findings.join('\n')+'\n');process.exitCode=1;}
else process.stdout.write('CSS review checks passed: no important declarations, relational selectors or previously flagged feature declarations.\n');
