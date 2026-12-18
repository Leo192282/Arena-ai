import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { access } from 'node:fs/promises';
import assert from 'node:assert/strict';
const candidates=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
let executablePath;for(const p of candidates){try{await access(p);executablePath=p;break}catch{}}
if(!executablePath)throw new Error('Chrome/Chromium tidak ditemukan');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','18889','--strictPort'],{stdio:['ignore','pipe','pipe']});let browser;
try{
 server.stderr.on('data',d=>process.stderr.write(d));let ready=false;
 for(let i=0;i<80;i++){if(server.exitCode!==null)throw new Error('Vite berhenti');try{if((await fetch('http://127.0.0.1:18889/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}if(!ready)throw new Error('Vite timeout');
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:18889/',{waitUntil:'networkidle'});await page.locator('canvas').waitFor();await page.waitForTimeout(1200);
 assert.equal(await page.locator('h1').innerText(),'Ruang Santai');
 assert.equal(await page.locator('canvas').evaluate(c=>!!(c.getContext('webgl2')||c.getContext('webgl'))),true);
 await page.screenshot({path:'smoke-preview.png'});
 const names=['Ruang Santai','Dapur','Kamar Mandi','Kamar Tidur'];
 for(let i=0;i<4;i++){await page.locator('nav button').nth(i).click();assert.equal(await page.locator('h1').innerText(),names[i]);}
 await page.getByRole('button',{name:'Pergi ke halaman'}).click();assert.equal(await page.locator('h1').innerText(),'Halaman');await page.getByRole('button',{name:'Kembali ke ruang santai'}).click();
 await page.getByRole('button',{name:'Pengaturan'}).click();await page.locator('#pet-name').fill('Bimo');await page.getByRole('button',{name:'Simpan',exact:true}).click();await page.getByRole('button',{name:'Tutup pengaturan'}).click();
 await page.locator('nav button').nth(1).click();await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('h1').innerText(),'Dapur');assert.match(await page.locator('.profile-text').innerText(),/Bimo/);
 await page.addInitScript(()=>{const key='lunyx.virtual-pet.v1';const saved=JSON.parse(localStorage.getItem(key));if(saved){saved.state.lastSavedTimestamp=Date.now()-100000;saved.state.stats.hunger=80;localStorage.setItem(key,JSON.stringify(saved));}});
 await page.reload({waitUntil:'networkidle'});assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('lunyx.virtual-pet.v1')).state.stats.hunger)<78);
 assert.deepEqual(errors,[]);console.log('Browser: WebGL, lima ruangan, nama, simpan dan waktu offline lulus.');
}finally{await browser?.close();server.kill();}
