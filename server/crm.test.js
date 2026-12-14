import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from './db.js'
import {createApp} from './app.js'
test('companies, contacts, deals, tasks, notes and isolation',async t=>{
  const srv=createApp(await connect('', 'memory://crm')).listen(0);t.after(()=>srv.close())
  const call=async(method,path,body,cookie='')=>{const r=await fetch(`http://localhost:${srv.address().port}/api${path}`,{method,headers:{'content-type':'application/json',cookie},body:body&&JSON.stringify(body)})
    return {s:r.status,b:await r.json(),c:r.headers.get('set-cookie')?.split(';')[0]}}
  const reg=n=>call('POST','/auth/register',{org:n,name:n,email:n+'@y.in',password:'long-password-1'})
  const a=(await reg('one')).c,b=(await reg('two')).c
  const co=await call('POST','/companies',{name:'Acme',city:'Pune'},a);assert.equal(co.s,201)
  const ct=await call('POST','/contacts',{name:'Asha',company_id:co.b.id},a);assert.equal(ct.s,201)
  // cross-tenant links are rejected
  assert.equal((await call('POST','/contacts',{name:'Evil',company_id:co.b.id},b)).s,400)
  assert.equal((await call('POST','/deals',{title:'D',company_id:co.b.id},b)).s,400)
  const d=await call('POST','/deals',{title:'Big deal',company_id:co.b.id,contact_id:ct.b.id,value:'1000.5',expected_close:'2027-01-31'},a)
  assert.equal(d.s,201);assert.equal(d.b.stage,'Prospect');assert.equal(d.b.value_paise,'100050')
  assert.equal((await call('POST','/deals',{title:'x',stage:'Bogus'},a)).s,400)
  assert.equal((await call('POST','/deals',{title:'x',expected_close:'nope'},a)).s,400)
  const mv=await call('PUT','/deals/'+d.b.id,{stage:'Won'},a);assert.equal(mv.b.stage,'Won');assert.equal(mv.b.title,'Big deal')
  const acts=await call('GET',`/activities?entity=deals&id=${d.b.id}`,null,a);assert.match(acts.b[0].body,/Prospect to Won/)
  assert.equal((await call('POST','/activities',{entity:'deals',entity_id:d.b.id,body:'Called client'},a)).s,201)
  assert.equal((await call('POST','/activities',{entity:'deals',entity_id:d.b.id,body:'spy'},b)).s,404)
  assert.equal((await call('GET',`/activities?entity=deals&id=${d.b.id}`,null,b)).s,404)
  assert.equal((await call('PUT','/deals/'+d.b.id,{stage:'Lost'},b)).s,404)
  assert.equal((await call('GET','/deals?stage=Won',null,a)).b.total,1)
  assert.equal((await call('GET','/deals',null,b)).b.total,0)
  const tk=await call('POST','/tasks',{title:'Follow up',due_date:'2020-01-01',deal_id:d.b.id},a);assert.equal(tk.s,201)
  assert.equal((await call('GET','/overview',null,a)).b.tasks_due,1)
  assert.equal((await call('PUT','/tasks/'+tk.b.id,{done:true},a)).b.done,true)
  assert.equal((await call('GET','/tasks?done=false',null,a)).b.total,0)
  assert.equal((await call('GET','/overview',null,a)).b.won_value,'100050')
  // sales users only see their own records
  await call('POST','/users',{name:'S',email:'s@y.in',password:'long-password-1'},a)
  const s=(await call('POST','/auth/login',{email:'s@y.in',password:'long-password-1'})).c
  assert.equal((await call('GET','/deals',null,s)).b.total,0)
  assert.equal((await call('GET','/companies',null,s)).b.total,0)
  assert.equal((await call('DELETE','/companies/'+co.b.id,null,s)).s,404)
  assert.equal((await call('DELETE','/companies/'+co.b.id,null,a)).s,200)
  assert.equal((await call('GET','/companies',null,a)).b.total,0)
})
