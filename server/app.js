import express from 'express'
import bcrypt from 'bcryptjs'
import {randomBytes,createHash} from 'node:crypto'
import {mount} from './resources.js'
const hash=t=>createHash('sha256').update(t).digest('hex')
const bad=(m,s=400)=>Object.assign(new Error(m),{status:s})
const text=(v,label,{req,max=200}={})=>{v=typeof v==='string'?v.trim():'';if(req&&!v)throw bad(label+' is required');if(v.length>max)throw bad(label+' is too long');return v}
const STAGES=['New','Contacted','Qualified','Proposal','Won','Lost']
function lead(b){
  const stage=b.stage||'New';if(!STAGES.includes(stage))throw bad('Invalid stage')
  const m=/^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(String(b.value||'0'));if(!m)throw bad('Deal value must be a positive amount')
  return [text(b.name,'Name',{req:true}),text(b.phone,'Phone'),text(b.email,'Email'),text(b.company,'Company'),text(b.source,'Source'),stage,
    (BigInt(m[1])*100n+BigInt((m[2]||'').padEnd(2,'0'))).toString()]
}
export function createApp(q){
  const app=express(), hits=new Map()
  app.disable('x-powered-by'); app.use(express.json({limit:'20kb'}))
  const h=fn=>(req,res,next)=>fn(req,res).catch(next)
  const limit=(req,res,next)=>{const now=Date.now(),a=(hits.get(req.ip)||[]).filter(t=>now-t<60000);a.push(now);hits.set(req.ip,a);a.length>10?next(bad('Too many attempts. Wait a minute.',429)):next()}
  const start=async(res,id)=>{const t=randomBytes(32).toString('hex')
    await q("insert into sessions values($1,$2,now()+interval '7 days')",[hash(t),id])
    res.cookie('sid',t,{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:6048e5})}
  const token=req=>/(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1]
  const creds=b=>{const email=text(b.email,'Email',{req:true}).toLowerCase(),pw=String(b.password||'')
    if(!/^\S+@\S+\.\S+$/.test(email))throw bad('Enter a valid email')
    if(pw.length<10||Buffer.byteLength(pw)>72)throw bad('Password must be 10 to 72 characters');return [email,pw]}
  const unique=e=>{throw e.code==='23505'?bad('That email is already registered',409):e}

  app.post('/api/auth/register',limit,h(async(req,res)=>{
    const [email,pw]=creds(req.body),org=text(req.body.org,'Business name',{req:true}),name=text(req.body.name,'Your name',{req:true})
    const [u]=await q(`with o as(insert into organizations(name) values($1) returning id)
      insert into users(org_id,name,email,password_hash,role) select id,$2,$3,$4,'admin' from o returning id`,[org,name,email,await bcrypt.hash(pw,12)]).catch(unique)
    await start(res,u.id);res.status(201).json({ok:true})}))
  app.post('/api/auth/login',limit,h(async(req,res)=>{
    const [u]=await q('select * from users where email=$1',[String(req.body.email||'').trim().toLowerCase()])
    if(!u||!await bcrypt.compare(String(req.body.password||''),u.password_hash))throw bad('Wrong email or password',401)
    await start(res,u.id);res.json({ok:true})}))

  app.use('/api',h(async(req,res)=>{
    const t=token(req)
    const [u]=t?await q(`select u.id,u.org_id,u.name,u.role,o.name org from sessions s join users u on u.id=s.user_id join organizations o on o.id=u.org_id
      where s.token_hash=$1 and s.expires_at>now()`,[hash(t)]):[]
    if(!u)throw bad('Please sign in',401); req.user=u; req.next()}))
  app.post('/api/auth/logout',h(async(req,res)=>{await q('delete from sessions where token_hash=$1',[hash(token(req))]);res.clearCookie('sid').json({ok:true})}))
  app.get('/api/me',(req,res)=>res.json(req.user))
  app.post('/api/users',h(async(req,res)=>{
    if(req.user.role!=='admin')throw bad('Only admins can add members',403)
    const [email,pw]=creds(req.body),role=['manager','sales'].includes(req.body.role)?req.body.role:'sales'
    const [u]=await q('insert into users(org_id,name,email,password_hash,role) values($1,$2,$3,$4,$5) returning id',
      [req.user.org_id,text(req.body.name,'Name',{req:true}),email,await bcrypt.hash(pw,12),role]).catch(unique)
    res.status(201).json(u)}))

  // Every lead query is limited to the caller's organisation; sales users also to their own leads.
  const scope=u=>({sql:'org_id=$1 and deleted_at is null and ($2::uuid is null or owner_id=$2)',p:[u.org_id,u.role==='sales'?u.id:null]})
  const cols='id,name,phone,email,company,source,stage,value_paise::text'
  app.get('/api/leads',h(async(req,res)=>{
    const s=scope(req.user),page=Math.min(1e6,Math.max(1,parseInt(req.query.page)||1)),like='%'+String(req.query.search||'').slice(0,100)+'%'
    const where=`${s.sql} and (name ilike $3 or coalesce(company,'') ilike $3 or coalesce(email,'') ilike $3)`
    const items=await q(`select ${cols} from leads where ${where} order by created_at desc,id limit 10 offset $4`,[...s.p,like,(page-1)*10])
    const [{n}]=await q(`select count(*)::int n from leads where ${where}`,[...s.p,like])
    res.json({items,total:n,page})}))
  app.get('/api/stats',h(async(req,res)=>{const s=scope(req.user)
    const [r]=await q(`select count(*) filter(where stage not in('Won','Lost'))::int active,
      coalesce(sum(value_paise) filter(where stage='Won'),0)::text revenue,
      coalesce(sum(value_paise) filter(where stage not in('Won','Lost')),0)::text pipeline,
      coalesce(round(100.0*count(*) filter(where stage='Won')/nullif(count(*),0),1),0)::float conversion from leads where ${s.sql}`,s.p)
    res.json(r)}))
  app.post('/api/leads',h(async(req,res)=>{
    const [r]=await q(`insert into leads(org_id,owner_id,name,phone,email,company,source,stage,value_paise) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning ${cols}`,
      [req.user.org_id,req.user.id,...lead(req.body)]);res.status(201).json(r)}))
  const one=async(req,sql,p=[])=>{const s=scope(req.user)
    if(!/^[0-9a-f-]{36}$/i.test(req.params.id))throw bad('Lead not found',404)
    const [r]=await q(`update leads set ${sql},updated_at=now() where ${s.sql} and id=$3 returning ${cols}`,[...s.p,req.params.id,...p]).catch(e=>{throw e.code==='22P02'?bad('Lead not found',404):e})
    if(!r)throw bad('Lead not found',404);return r}
  app.put('/api/leads/:id',h(async(req,res)=>res.json(await one(req,'name=$4,phone=$5,email=$6,company=$7,source=$8,stage=$9,value_paise=$10',lead(req.body)))))
  app.delete('/api/leads/:id',h(async(req,res)=>{await one(req,'deleted_at=now()');res.json({ok:true})}))

  mount(app,{q,h,bad,text})

  app.use('/api',(req,res)=>res.status(404).json({error:'Not found'}))
  app.use((e,req,res,next)=>{const s=e.status||500;if(s===500)console.error(e);res.status(s).json({error:s===500?'Something went wrong':e.message})})
  return app
}
