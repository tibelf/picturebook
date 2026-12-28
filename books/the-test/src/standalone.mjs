import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const output=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
.replace('<script src="viewer.min.js"></script>',()=>'<script>'+read('viewer.min.js').replace(/<\/script/gi,'<\\/script')+'</script>');
mkdirSync(new URL('dist/',root),{recursive:true});
writeFileSync(new URL('dist/The-Test.html',root),output);
