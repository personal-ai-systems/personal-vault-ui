import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import platformHelpers from '../desktop/platform.cjs';
const target=platformHelpers.desktopTarget();
const fixture=await mkdtemp(path.join(tmpdir(),'personal-vault-desktop-test-'));
const sourceMode=process.argv.includes('--source');
const sourceRootIndex=process.argv.indexOf('--source-root');
const sourceRoot=sourceRootIndex < 0 ? fileURLToPath(new URL('..',import.meta.url)) : path.resolve(process.argv[sourceRootIndex+1]);
const packaged=platformHelpers.appLayout(path.resolve('dist',target.directory),target.platform);
const appBundle=path.resolve(process.argv[2] || packaged.app);
const executable=sourceMode ? createRequire(import.meta.url)('electron') : target.platform === 'win32' ? path.join(appBundle,'Personal Vault.exe') : path.join(appBundle,'Contents/MacOS/Personal Vault');
async function run(command,args) {
  const child=spawn(command,args,{stdio:['ignore','pipe','pipe']});
  let output='';
  child.stdout.on('data',data=>{output+=data;process.stdout.write(data);});
  child.stderr.on('data',data=>{output+=data;process.stderr.write(data);});
  const code=await new Promise((resolve,reject)=>{child.on('exit',resolve);child.on('error',reject);});
  return {code,output};
}
try {
  const child=spawn(executable,sourceMode ? [sourceRoot] : [],{env:{...process.env,PV_DESKTOP_SMOKE_ROOT:fixture,PV_DESKTOP_SMOKE_SHOW:'1'},stdio:['ignore','pipe','pipe']});
  let output='';child.stdout.on('data',data=>{output+=data;process.stdout.write(data);});child.stderr.on('data',data=>process.stderr.write(data));
  const timer=setTimeout(()=>child.kill('SIGTERM'),process.platform === 'win32' ? 360000 : 180000);
  const code=await new Promise((resolve,reject)=>{child.on('exit',resolve);child.on('error',reject);}).finally(()=>clearTimeout(timer));
  assert.equal(code,0);assert.match(output,/DESKTOP_SMOKE_OK/);
  if (!sourceMode && target.platform === 'darwin') {
    const signature=await run('/usr/bin/codesign',['--verify','--deep','--strict','--verbose=2',appBundle]);
    assert.equal(signature.code,0,`The packaged app changed during its first launch:\n${signature.output}`);
    console.log('DESKTOP_SIGNATURE_OK_AFTER_LAUNCH');
  } else if (sourceMode) console.log('DESKTOP_SOURCE_QA_OK: rendered source run; packaged signature acceptance is separate.');
  else console.log('DESKTOP_WINDOWS_PACKAGED_OK: actual executable and rendered MCP/file journeys; unsigned preview.');
} finally {await rm(fixture,{recursive:true,force:true,maxRetries:10,retryDelay:200});}
