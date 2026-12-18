import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const chromeCandidates=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
let executablePath;for(const p of chromeCandidates){try{await access(p);executablePath=p;break}catch{}}
if(!executablePath)throw new Error('Chrome/Chromium executable not found');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','18888','--strictPort'],{stdio:['ignore','pipe','pipe']});
let browser;
try {
 server.stderr.on('data',d=>process.stderr.write(d));
 let ready=false;for(let i=0;i<80;i++){if(server.exitCode!==null)throw new Error('vite exited');try{const response=await fetch('http://127.0.0.1:18888/');if(response.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}if(!ready)throw new Error('vite startup timeout');
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:18888/',{waitUntil:'networkidle'});await page.locator('#loading').waitFor({state:'hidden'});
 await page.locator('[data-mode="local"]').click();await page.locator('#start').click();await page.locator('#sound').click();await page.screenshot({path:'smoke-preview.png'});
 async function clickSquare(square){const point=await page.evaluate(async square=>{const THREE=await import('/node_modules/three/build/three.module.js');const canvas=document.querySelector('#board'),r=canvas.getBoundingClientRect(),aspect=r.width/r.height;const fov=Math.max(35,2*Math.atan(5.3/(16.74*Math.min(aspect,1)))*180/Math.PI);const camera=new THREE.PerspectiveCamera(fov,aspect,.1,100);camera.position.set(0,15.7,5.8);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();const v=new THREE.Vector3(square.charCodeAt(0)-97-3.5,.055,3.5-(Number(square[1])-1)).project(camera);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};},square);await page.mouse.click(point.x,point.y);}
 async function move(a,b){await clickSquare(a);await clickSquare(b);await page.waitForTimeout(850);}
 await move('e2','e4');assert.match(await page.locator('#status').innerText(),/hitam/i);
 await move('d7','d5');await move('d1','h5');await move('g7','g6');
 assert.equal(await page.locator('#alert-banner').innerText(),'RATU TERANCAM!');
 await page.locator('#menu').click();await page.locator('#effects-toggle').click();assert.equal(await page.locator('#effects-toggle').getAttribute('aria-checked'),'false');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lunyx.chess.v1')).effectsOn),false);
 assert.deepEqual(errors,[]);console.log('Chromium WebGL smoke: actual board moves, queen alert and toggle passed');
}finally{await browser?.close();server.kill();}
