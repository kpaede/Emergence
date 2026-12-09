/** Text actions in Shortcuts need one string; API clients can keep using messages. */
export function shortcutTextPrompt(messages:readonly {role:string;content:string}[]):string{
 return messages.map(message=>`[${message.role}]\n${message.content}`).join('\n\n');
}
