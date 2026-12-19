const fs = require('node:fs/promises');
const https = require('node:https');
const crypto = require('node:crypto');
const path = require('node:path');
const AdmZip = require('adm-zip');
const root = path.resolve(__dirname, '..');
const assets = [
  {url:'https://github.com/luau-lang/luau/releases/download/0.751/luau-windows.zip', sha:'07381c4c45006cbf4e26082729163ad89a7dea41430430c5dbb1322ab99e1752', file:'luau.exe'},
  {url:'https://github.com/rojo-rbx/rojo/releases/download/v7.8.1/rojo-7.8.1-windows-x86_64.zip', sha:'24e97b03021afe7a24f32823098bb32b050f79b861d2eeb7247c1e491f146ee4', file:'rojo.exe'}
];
function download(url, redirects=0) { return new Promise((resolve,reject)=>{ if(redirects>8)return reject(Error('Too many redirects')); https.get(url,{headers:{'User-Agent':'Lunyx-Luau-Studio-build'}},res=>{if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){res.resume();return resolve(download(new URL(res.headers.location,url).toString(),redirects+1));}if(res.statusCode!==200){res.resume();return reject(Error(`HTTP ${res.statusCode} for ${url}`));}const chunks=[];let size=0;res.on('data',c=>{size+=c.length;if(size>100*1024*1024)res.destroy(Error('Download too large'));else chunks.push(c);});res.on('end',()=>resolve(Buffer.concat(chunks)));res.on('error',reject);}).on('error',reject);}); }
(async()=>{const dest=path.join(root,'vendor','win-x64');await fs.mkdir(dest,{recursive:true}); for(const asset of assets){console.log('Downloading',asset.url);const zip=await download(asset.url);const sha=crypto.createHash('sha256').update(zip).digest('hex');if(sha!==asset.sha)throw Error('Checksum mismatch: '+asset.file);const entries=new AdmZip(zip).getEntries().filter(e=>!e.isDirectory&&e.entryName.split('/').pop().toLowerCase()===asset.file);if(entries.length!==1)throw Error('Expected exactly one '+asset.file);await fs.writeFile(path.join(dest,asset.file),entries[0].getData());console.log('Verified',asset.file,sha);}})().catch(e=>{console.error(e);process.exitCode=1;});
