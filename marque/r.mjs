import {createRequire} from 'module'; import {pathToFileURL} from 'url'; import path from 'path';
const pw=createRequire('C:/Users/bensa/source/repos/Krooven/package.json')('playwright-core');
const b=await pw.chromium.launch({channel:'chrome'}); const p=await b.newPage({viewport:{width:2960,height:780}});
await p.goto(pathToFileURL(path.resolve('marque/logo.html')).href); await p.waitForTimeout(300); await p.screenshot({path:'marque/kroover.png',omitBackground:true}); await b.close();
