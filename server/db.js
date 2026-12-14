import {readdirSync,readFileSync} from 'node:fs'
export async function connect(url=process.env.DATABASE_URL, dir='./.data'){
  let q, exec
  if(url){const {default:pg}=await import('pg');const pool=new pg.Pool({connectionString:url})
    q=async(s,p)=>(await pool.query(s,p)).rows; exec=s=>pool.query(s)}
  else{const {PGlite}=await import('@electric-sql/pglite');const db=new PGlite(dir)
    q=async(s,p)=>(await db.query(s,p)).rows; exec=s=>db.exec(s)}
  await exec('create table if not exists migrations(name text primary key)')
  const base=new URL('./migrations/',import.meta.url)
  for(const f of readdirSync(base).sort()){
    if((await q('select 1 from migrations where name=$1',[f])).length)continue
    await exec(`begin;${readFileSync(new URL(f,base),'utf8')};insert into migrations values('${f}');commit`)
  }
  return q
}
