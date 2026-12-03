import { cp, mkdir, rm } from 'node:fs/promises';
const target=new URL('./dist/',import.meta.url);
await rm(target,{recursive:true,force:true});
await mkdir(target,{recursive:true});
await cp(new URL('../public/tat/',import.meta.url),new URL('./dist/tat/',import.meta.url),{recursive:true});
