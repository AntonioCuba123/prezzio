import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import worker from '../dist/server/index.js';

test('el PDF solamente sale tras registrar un correo válido; deduplica',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(fs.readFileSync('drizzle/0000_playbook_leads.sql','utf8'));
 const env={DB:{prepare(sql){return {bind(...args){return {run:async()=>db.prepare(sql).run(...args)}}}}}};
 const request=(path,method='GET',email)=>worker.fetch(new Request('https://prezzio.test'+path,{method,...(email!==undefined?{body:JSON.stringify({email}),headers:{'Content-Type':'application/json','Origin':'https://prezzio.test'}}:{})}),env);
 assert.equal((await request('/')).status,200);
 assert.equal((await request('/playbook.pdf')).status,404);
 assert.equal((await request('/api/download','POST','bad')).status,400);
 const r=await request('/api/download','POST','sample@example.test');
 assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/pdf');
 assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
 assert.equal((await request('/api/download','POST','SAMPLE@example.test')).status,200);
 assert.equal(db.prepare('SELECT download_count FROM playbook_leads').get().download_count,2);
 const failed=await worker.fetch(new Request('https://prezzio.test/api/download',{method:'POST',body:JSON.stringify({email:'sample@example.test'})}),{});
 assert.equal(failed.status,503);
 db.close();
});
