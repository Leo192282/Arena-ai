const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const api = require('../src/core/project.cjs');
const { Processes } = require('../src/core/processes.cjs');
test('open, list, read, save and detect external edits', async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'studio-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 await fs.writeFile(path.join(dir,'default.project.json'),JSON.stringify({name:'Test',tree:{}})); await fs.mkdir(path.join(dir,'src'));await fs.writeFile(path.join(dir,'src','test.luau'),'print(1)');
 const project=await api.openProject(path.join(dir,'default.project.json'));assert.deepEqual(await api.listFiles(project),[path.join('src','test.luau')]);
 const rel=path.join('src','test.luau');const data=await api.readFile(project,rel);await api.saveFile(project,rel,'print(2)',data.hash);assert.equal((await api.readFile(project,rel)).text,'print(2)');
 await assert.rejects(()=>api.saveFile(project,rel,'bad',data.hash),/berubah/);await assert.rejects(()=>api.readFile(project,'../outside.luau'));
});
test('refuses symlinks to outside project', async t=>{if(process.platform==='win32')return t.skip('Windows symlink creation requires privileges');const dir=await fs.mkdtemp(path.join(os.tmpdir(),'studio-test-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));const outside=path.join(os.tmpdir(),`outside-${Date.now()}.luau`);t.after(()=>fs.rm(outside,{force:true}));await fs.writeFile(outside,'x');await fs.writeFile(path.join(dir,'a.project.json'),'{"name":"x","tree":{}}');await fs.symlink(outside,path.join(dir,'link.luau'));const p=await api.openProject(path.join(dir,'a.project.json'));assert.deepEqual(await api.listFiles(p),[]);await assert.rejects(()=>api.readFile(p,'link.luau'),/luar/);});
test('process output and exit are delivered',async()=>{const events=[];await new Promise((resolve,reject)=>{const p=new Processes(e=>{events.push(e);if(e.type==='exit')resolve();});p.start('test',process.execPath,['-e','console.log("hello");console.error("oops");process.exit(3)'],process.cwd());setTimeout(()=>reject(Error('timeout')),5000).unref();});assert.ok(events.some(e=>e.type==='stdout'&&e.text.includes('hello')));assert.ok(events.some(e=>e.type==='stderr'&&e.text.includes('oops')));assert.ok(events.some(e=>e.type==='exit'&&e.code===3));});
