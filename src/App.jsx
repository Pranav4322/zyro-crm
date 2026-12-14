import {useEffect,useRef,useState} from 'react'
import {Link,Routes,Route,useParams,useLocation} from 'react-router-dom'

const CRMS=[
{slug:'universal',n:'01',t:'Universal CRM',d:'For every kind of business.',img:'universal'},
{slug:'real-estate',n:'02',t:'Real Estate',d:'For property and development.',img:'realestate'},
{slug:'agency',n:'03',t:'Agency & Services',d:'For creative and service teams.',img:'agency'},
{slug:'retail',n:'04',t:'Retail & Sales',d:'For stores and sales operations.',img:'retail'}]
const FEATS=[
['Lead Management','Capture and manage potential customers.','M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
['Sales Pipeline','Track opportunities and business progress.','M4 20V10h5v10M9 20V4h6v16M15 20v-8h5v8M3 20h18'],
['Task Automation','Simplify repetitive work.','M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 12l3 3 5-6'],
['Advanced Analytics','Understand your business performance.','M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z'],
['Team Collaboration','Keep your team connected.','M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
['Custom Workflows','Build processes around your business.','M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 9a9 9 0 0 1-9 9']]

const Ico=({d,s=22})=><svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>
const Arrow=()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
const Star=({s=26})=><svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.6 6.6 4.8 11.4 12 12-7.2.6-11.4 5.4-12 12-.6-6.6-4.8-11.4-12-12C7.200 11.400 11.400 6.600 12 0z" fill="#111"/></svg>
const Logo=()=><Link to="/" className="logo" aria-label="ZYRO CRM home"><svg width="32" height="26" viewBox="0 0 32 26" aria-hidden="true"><path d="M2 2h24L9 14h9l-4 4h18v6H6L23 12h-9l4-4H2z" fill="#111" transform="scale(.97)"/></svg><span>ZYRO CRM</span></Link>

function Reveal({children,delay=0,as:T='div',className=''}){
  const r=useRef(null)
  useEffect(()=>{const el=r.current;const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){el.classList.add('in');io.disconnect()}},{threshold:.15});io.observe(el);return()=>io.disconnect()},[])
  return <T ref={r} className={'rv '+className} style={{transitionDelay:delay+'ms'}}>{children}</T>
}

function Navbar(){
  const [open,setOpen]=useState(false),[solid,setSolid]=useState(false)
  useEffect(()=>{const f=()=>setSolid(scrollY>20);f();addEventListener('scroll',f);return()=>removeEventListener('scroll',f)},[])
  const L=[['Platform','#crms'],['About','#about'],['Features','#features']]
  return <header className={'nav'+(solid?' solid':'')}><div className="wrap nav-in">
    <Logo/>
    <nav className={'links'+(open?' open':'')} aria-label="Primary">
      {L.map(([a,h])=><a key={a} href={'/'+h} onClick={()=>setOpen(false)}>{a}</a>)}
      <Link to="/login" className="btn dark sm" onClick={()=>setOpen(false)}>Login <Arrow/></Link>
    </nav>
    <button className="burger" aria-label="Menu" aria-expanded={open} onClick={()=>setOpen(!open)}><i/><i/></button>
  </div></header>
}

function Hero(){return <section id="about" className="hero"><div className="wrap hero-in">
  <div className="hero-txt">
    <span className="pill hv" style={{'--d':'0ms'}}>Modern CRM for Modern Business</span>
    <h1><span className="hv" style={{'--d':'80ms'}}>One platform.</span><em className="hv" style={{'--d':'180ms'}}>Every business.</em></h1>
    <p className="hv" style={{'--d':'280ms'}}>Manage customers, streamline operations and grow your business with ZYRO CRM.</p>
    <div className="row hv" style={{'--d':'380ms'}}>
      <Link to="/signup" className="btn dark">Get Started Free <Arrow/></Link>
      <a href="#crms" className="demo"><span><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 1l9 5-9 5z" fill="#111"/></svg></span>Watch Demo</a>
    </div></div>
  <div className="hero-img hv" style={{'--d':'200ms'}}><img src="/images/hero.jpg" alt="Modern concrete and glass architecture" fetchpriority="high"/></div>
</div></section>}

function CRMSelection(){return <section id="crms" className="sec"><div className="wrap">
  <Reveal><div className="label">Find your CRM<i/></div>
  <h2 className="serif">Choose the perfect<br/>workspace for your <em>business.</em></h2></Reveal>
  <div className="cards">{CRMS.map((c,i)=><Reveal key={c.slug} delay={i*90}>
    <Link to={'/crm/'+c.slug} className="card"><div className="card-top"><span>{c.n}</span><svg className="ne" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg></div>
    <h3>{c.t}</h3><p>{c.d}</p><div className="card-img"><img src={`/images/${c.img}.jpg`} alt={c.t+' workspace'} loading="lazy"/></div></Link></Reveal>)}</div>
</div></section>}

function Features(){return <section id="features" className="sec feats"><div className="wrap feats-in">
  <Reveal className="feats-l"><div className="label">Powerful features<i/></div>
    <h2 className="serif">Everything you<br/>need to <em>grow.</em></h2>
    <p className="muted">Powerful tools. Beautiful experience.<br/>Built for modern businesses.</p>
    <Link to="/signup" className="btn dark sm">Explore Features <Arrow/></Link></Reveal>
  <Reveal delay={120} className="grid">{FEATS.map(([t,d,p])=><div key={t} className="cell"><Ico d={p}/><h4>{t}</h4><p>{d}</p></div>)}</Reveal>
  <svg className="swirl" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff"/><stop offset="1" stopColor="#CFCAC2"/></linearGradient></defs>
    <path d="M400 20C250 30 120 120 100 260c-10 70 40 120 120 140H400z" fill="url(#g)" opacity=".9"/><path d="M400 90C290 100 200 170 190 270c-5 60 30 100 90 130H400z" fill="#EEEAE4"/><path d="M400 20C250 30 120 120 100 260" fill="none" stroke="#DEDAD4"/></svg>
</div></section>}

function CTA(){return <section className="wrap"><Reveal className="cta"><Star/><div><h3 className="serif">Ready to start your journey?</h3><p>Join businesses using ZYRO CRM to work smarter and grow faster.</p></div>
  <Link to="/signup" className="btn dark">Create Your Account <Arrow/></Link></Reveal></section>}

const SOC=[['LinkedIn','M6 9v11M6 4v1M10 20v-7a3 3 0 0 1 6 0v7M10 9v11'],['Instagram','M4 4h16v16H4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 7v.01'],['YouTube','M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z']]
function Footer(){return <footer className="foot"><div className="wrap foot-in">
  <div><Logo/><p className="muted sm">© 2026 ZYRO CRM. All rights reserved.</p></div>
  <nav aria-label="Footer">{[['Platform','/#crms'],['About','/#about'],['Features','/#features'],['Privacy','/privacy'],['Terms','/terms']].map(([a,h])=><a key={a} href={h}>{a}</a>)}</nav>
  <div className="soc"><a href="mailto:hello@zyro.example">Contact</a>{SOC.map(([n,d])=><a key={n} href="#" aria-label={n}><Ico d={d} s={18}/></a>)}</div>
</div></footer>}

const Home=()=><><Hero/><CRMSelection/><Features/><CTA/></>

function Placeholder({title,children}){return <main className="wrap ph"><h1 className="serif">{title}</h1>{children}<Link to="/" className="btn dark sm">Back to home</Link></main>}
function CRMPage(){const {slug}=useParams();const c=CRMS.find(x=>x.slug===slug)
  if(!c)return <Placeholder title="Page not found"><p className="muted">This workspace does not exist.</p></Placeholder>
  return <Placeholder title={c.t}><p className="muted">{c.d} The {c.t} introduction and onboarding page is being built.</p><p className="muted">Sign-in is not available yet.</p></Placeholder>}

export default function App(){
  const {pathname,hash}=useLocation()
  useEffect(()=>{if(hash){setTimeout(()=>document.querySelector(hash)?.scrollIntoView({behavior:'smooth'}),60)}else scrollTo(0,0)},[pathname,hash])
  return <><Navbar/><Routes>
    <Route path="/" element={<Home/>}/><Route path="/crm/:slug" element={<CRMPage/>}/>
    <Route path="/login" element={<Placeholder title="Login"><p className="muted">Authentication is not implemented yet. This page is a placeholder.</p></Placeholder>}/>
    <Route path="/signup" element={<Placeholder title="Create your account"><p className="muted">Account creation is not implemented yet. This page is a placeholder.</p></Placeholder>}/>
    <Route path="*" element={<Placeholder title="Coming soon"><p className="muted">This page has not been built yet.</p></Placeholder>}/>
  </Routes><Footer/></>}
