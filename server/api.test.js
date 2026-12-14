import test from 'node:test'
import assert from 'node:assert/strict'
import {connect} from './db.js'
import {createApp} from './app.js'
test('auth, leads, roles and tenant isolation',async t=>{
  const srv=createApp(await connect('', 'memory://')).listen(0);t.after(()=>srv.close())
  const call=async(method,path,body,cookie='')=>{const r=await fetch(`http://localhost:${srv.address().port}/api${path}`,{method,headers:{'content-type':'application/json',cookie},body:body&&JSON.stringify(body)})
    return {s:r.status,b:await r.json(),c:r.headers.get('set-cookie')?.split(';')[0]}}
  const reg=n=>call('POST','/auth/register',{org:n,name:n,email:n+'@x.in',password:'long-password-1'})
  const a=(await reg('alpha')).c, b=(await reg('beta')).c
  assert.equal((await reg('alpha')).s,409)
  assert.equal((await call('GET','/leads')).s,401)
  assert.equal((await call('POST','/auth/login',{email:'alpha@x.in',password:'wrong'})).s,401)
  const made=await call('POST','/leads',{name:'Rahul',value:'500000.50',stage:'Won'},a)
  assert.equal(made.s,201);assert.equal(made.b.value_paise,'50000050')
  assert.equal((await call('POST','/leads',{name:'X',value:'-1'},a)).s,400)
  const id=made.b.id
  assert.equal((await call('GET','/leads',null,b)).b.total,0)
  assert.equal((await call('PUT','/leads/'+id,{name:'hack'},b)).s,404)
  assert.equal((await call('DELETE','/leads/'+id,null,b)).s,404)
  assert.equal((await call('GET','/stats',null,b)).b.revenue,'0')
  await call('POST','/users',{name:'S',email:'s@x.in',password:'long-password-1'},a)
  const s=(await call('POST','/auth/login',{email:'s@x.in',password:'long-password-1'})).c
  assert.equal((await call('GET','/leads',null,s)).b.total,0)
  assert.equal((await call('POST','/users',{},s)).s,403)
  assert.equal((await call('GET','/stats',null,a)).b.revenue,'50000050')
  assert.equal((await call('DELETE','/leads/'+id,null,a)).s,200)
  assert.equal((await call('GET','/leads',null,a)).b.total,0)
  await call('POST','/auth/logout',{},a)
  assert.equal((await call('GET','/me',null,a)).s,401)
})
