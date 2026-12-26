export function makeDetector(){throw Error('Research controls excluded')}
export async function json(path){
 const u=new URL(path,import.meta.url);
 if(u.protocol==='file:')return JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8'));
 const response=await fetch(u);if(!response.ok)throw Error(path);return response.json();
}