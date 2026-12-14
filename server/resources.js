// Generic, tenant-scoped CRUD for companies, contacts, deals and tasks, plus notes and an overview.
const DEAL_STAGES=['Prospect','Qualified','Proposal','Negotiation','Won','Lost']
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const SPEC={
  companies:{cols:[{n:'name',k:'req'},{n:'website'},{n:'industry'},{n:'phone'},{n:'city'}],search:['name','industry','city'],out:'id,name,website,industry,phone,city'},
  contacts:{cols:[{n:'name',k:'req'},{n:'email'},{n:'phone'},{n:'title'},{n:'company_id',k:'ref'}],search:['name','email','title'],filters:{company_id:'ref'},out:'id,name,email,phone,title,company_id'},
  deals:{cols:[{n:'title',k:'req'},{n:'contact_id',k:'ref'},{n:'company_id',k:'ref'},{n:'stage',k:'enum',list:DEAL_STAGES,def:'Prospect'},{n:'value',db:'value_paise',k:'money'},{n:'expected_close',k:'date'}],
    search:['title'],filters:{stage:'enum'},out:'id,title,contact_id,company_id,stage,value_paise::text value_paise,expected_close::text expected_close'},
  tasks:{cols:[{n:'title',k:'req'},{n:'due_date',k:'date'},{n:'done',k:'bool'},{n:'deal_id',k:'ref'}],search:['title'],filters:{done:'bool',deal_id:'ref'},out:'id,title,due_date::text due_date,done,deal_id'},
}
export function mount(app,{q,h,bad,text}){
  const scope=u=>({sql:'org_id=$1 and deleted_at is null and ($2::uuid is null or owner_id=$2)',p:[u.org_id,u.role==='sales'?u.id:null]})
  const parse=(c,v,label)=>{
    switch(c.k){
      case 'req':return text(v,label,{req:true})
      case 'ref':if(v===''||v==null)return null;if(typeof v!=='string'||!UUID.test(v))throw bad(label+' is invalid');return v
      case 'date':if(v===''||v==null)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||isNaN(Date.parse(v)))throw bad(label+' must be a date');return v
      case 'bool':return v===true||v==='true'
      case 'enum':{const s=v||c.def;if(!c.list.includes(s))throw bad('Invalid '+label);return s}
      case 'money':{const m=/^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(String(v||'0'));if(!m)throw bad(label+' must be a positive amount')
        return (BigInt(m[1])*100n+BigInt((m[2]||'').padEnd(2,'0'))).toString()}
      default:return text(v,label)
    }}
  const linkErr=e=>{throw e.code==='23503'?bad('Linked record not found'):e}
  const idOk=id=>{if(!UUID.test(id))throw bad('Not found',404)}

  app.get('/api/overview',h(async(req,res)=>{const s=scope(req.user)
    const [d]=await q(`select count(*) filter(where stage not in('Won','Lost'))::int open_deals,
      coalesce(sum(value_paise) filter(where stage not in('Won','Lost')),0)::text open_value,
      coalesce(sum(value_paise) filter(where stage='Won'),0)::text won_value from deals where ${s.sql}`,s.p)
    const [t]=await q(`select count(*) filter(where not done and due_date<=current_date)::int tasks_due from tasks where ${s.sql}`,s.p)
    res.json({...d,...t})}))

  // Notes and stage history
  const ENT=['deals','contacts','companies']
  const visible=async(req,entity,id)=>{if(!ENT.includes(entity))throw bad('Invalid record type');idOk(id);const s=scope(req.user)
    if(!(await q(`select 1 from ${entity} where ${s.sql} and id=$3`,[...s.p,id])).length)throw bad('Not found',404)}
  app.get('/api/activities',h(async(req,res)=>{const {entity,id}=req.query;await visible(req,entity,id)
    res.json(await q(`select a.id,a.kind,a.body,a.created_at,u.name author from activities a join users u on u.id=a.user_id
      where a.org_id=$1 and a.entity=$2 and a.entity_id=$3 order by a.created_at desc limit 100`,[req.user.org_id,entity,id]))}))
  app.post('/api/activities',h(async(req,res)=>{const {entity,entity_id}=req.body;await visible(req,entity,entity_id)
    const [r]=await q(`insert into activities(org_id,user_id,entity,entity_id,kind,body) values($1,$2,$3,$4,'note',$5) returning id,kind,body,created_at`,
      [req.user.org_id,req.user.id,entity,entity_id,text(req.body.body,'Note',{req:true,max:2000})]);res.status(201).json(r)}))

  for(const [table,sp] of Object.entries(SPEC)){
    const base='/api/'+table
    const fields=body=>{const o={};for(const c of sp.cols){if(c.n in body||c.k==='enum'&&!body.__partial)o[c.db||c.n]=parse(c,body[c.n],c.n.replace(/_/g,' '))}return o}
    app.get(base,h(async(req,res)=>{const s=scope(req.user),p=[...s.p],w=[s.sql]
      const page=Math.min(1e6,Math.max(1,parseInt(req.query.page)||1)),lim=Math.min(200,Math.max(1,parseInt(req.query.limit)||10))
      if(req.query.search){p.push('%'+String(req.query.search).slice(0,100)+'%');w.push('('+sp.search.map(c=>`coalesce(${c},'') ilike $${p.length}`).join(' or ')+')')}
      for(const [f,k] of Object.entries(sp.filters||{}))if(req.query[f]!==undefined&&req.query[f]!==''){
        const v=parse(sp.cols.find(c=>c.n===f),req.query[f],f);if(v===null)continue;p.push(v);w.push(`${f}=$${p.length}`)}
      const where=w.join(' and ')
      const items=await q(`select ${sp.out} from ${table} where ${where} order by created_at desc,id limit ${lim} offset ${(page-1)*lim}`,p)
      const [{n}]=await q(`select count(*)::int n from ${table} where ${where}`,p)
      res.json({items,total:n,page,limit:lim})}))
    app.post(base,h(async(req,res)=>{const o=fields(req.body),keys=Object.keys(o)
      const [r]=await q(`insert into ${table}(org_id,owner_id,${keys.join(',')}) values($1,$2,${keys.map((_,i)=>'$'+(i+3)).join(',')}) returning ${sp.out}`,
        [req.user.org_id,req.user.id,...keys.map(k=>o[k])]).catch(linkErr)
      res.status(201).json(r)}))
    app.put(base+'/:id',h(async(req,res)=>{idOk(req.params.id);const s=scope(req.user),o=fields({...req.body,__partial:true}),keys=Object.keys(o)
      if(!keys.length)throw bad('Nothing to update')
      const [old]=table==='deals'?await q(`select stage from deals where ${s.sql} and id=$3`,[...s.p,req.params.id]):[]
      const [r]=await q(`update ${table} set ${keys.map((k,i)=>`${k}=$${i+4}`).join(',')},updated_at=now() where ${s.sql} and id=$3 returning ${sp.out}`,
        [...s.p,req.params.id,...keys.map(k=>o[k])]).catch(linkErr)
      if(!r)throw bad('Not found',404)
      if(old&&o.stage&&old.stage!==o.stage)await q(`insert into activities(org_id,user_id,entity,entity_id,kind,body) values($1,$2,'deals',$3,'stage',$4)`,
        [req.user.org_id,req.user.id,req.params.id,`Moved from ${old.stage} to ${o.stage}`])
      res.json(r)}))
    app.delete(base+'/:id',h(async(req,res)=>{idOk(req.params.id);const s=scope(req.user)
      const r=await q(`update ${table} set deleted_at=now() where ${s.sql} and id=$3 returning id`,[...s.p,req.params.id])
      if(!r.length)throw bad('Not found',404);res.json({ok:true})}))
  }
}
