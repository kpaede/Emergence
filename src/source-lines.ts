/** Keep LF/CRLF endings and source offsets without Safari-incompatible lookbehind. */
export function linesWithEndings(source:string):string[]{
 return source.match(/[^\n]*\n|[^\n]+$/gu)??[''];
}
