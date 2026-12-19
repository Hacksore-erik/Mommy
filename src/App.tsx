import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, Baby, Check, ChevronDown, ChevronRight, Clock3, Droplets, Heart, Home, Image, Moon, Plus, Ruler, Settings, ShieldCheck, Sparkles, Thermometer, Users, Weight, X, ArrowRight } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import type { User } from '@supabase/supabase-js'
import AuthScreen from './AuthScreen'
import { ensureWorkspace } from './lib/cloud'

type Tab = 'Главная' | 'Уход' | 'Развитие' | 'Семья' | 'Воспоминания'
type LogKind = 'Кормление' | 'Сон' | 'Подгузник' | 'Купание' | 'Температура' | 'Лекарства' | 'Другое'
type Log = { id: string | number; kind: LogKind; time: string; detail: string }
type ChildProfile = { name: string; birthDate: string; sex: string }
type GrowthRecord = { id: string | number; date: string; height: string; weight: string; head: string; note: string }
type Milestone = { id: string | number; title: string; date: string }
const nav: { label: Tab; icon: typeof Home }[] = [{ label: 'Главная', icon: Home }, { label: 'Уход', icon: Heart }, { label: 'Развитие', icon: Activity }, { label: 'Семья', icon: Users }, { label: 'Воспоминания', icon: Image }]
const careItems = [{ title: 'Кормление', sub: 'Учёт кормлений, смеси и ГВ', icon: Droplets, tint: 'peach' }, { title: 'Сон', sub: 'Режим сна и дневные сны', icon: Moon, tint: 'lilac' }, { title: 'Подгузники', sub: 'Смена и напоминания', icon: Baby, tint: 'mint' }, { title: 'Купание', sub: 'Время, заметки и средства', icon: Droplets, tint: 'blue' }, { title: 'Температура', sub: 'Контроль и история', icon: Thermometer, tint: 'rose' }, { title: 'Лекарства', sub: 'Приём и напоминания', icon: ShieldCheck, tint: 'rose' }]
const defaultLogs: Log[] = []
const dateToday = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-') }
function readStore<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } }
function calcAge(date: string) { if (!date) return 'добавьте дату рождения'; const b = new Date(date + 'T12:00:00'); const n = new Date(); let m = (n.getFullYear()-b.getFullYear())*12+n.getMonth()-b.getMonth(); if (n.getDate()<b.getDate()) m--; if (m<0) return 'дата ещё не наступила'; const years=Math.floor(m/12), months=m%12; if(years) return months ? years+' г. '+months+' мес.' : years+' '+(years===1?'год':'года'); return months ? months+' '+(months===1?'месяц':months<5?'месяца':'месяцев') : 'меньше месяца' }
function App() {
 const [profile,setProfile]=useState<ChildProfile|null>(()=>readStore('mommy-child',null))
 const [onboarding,setOnboarding]=useState<boolean>(()=>isSupabaseConfigured||!readStore('mommy-onboarded',false)||!readStore<ChildProfile|null>('mommy-child',null))
 const [onboardingStep,setOnboardingStep]=useState<'welcome'|'profile'|'measurements'>('welcome')
 const [tab,setTab]=useState<Tab>('Главная'); const [homeBanner,setHomeBanner]=useState(0); const bannerTouchX=useRef<number|null>(null)
 const [authUser,setAuthUser]=useState<User|null>(null)
 const [authReady,setAuthReady]=useState<boolean>(!isSupabaseConfigured)
 const [familyId,setFamilyId]=useState<string|null>(null)
 const [childId,setChildId]=useState<string|null>(null)
 const [cloudBusy,setCloudBusy]=useState<boolean>(false)
 const [editingProfile,setEditingProfile]=useState(false)
 const [logs,setLogs]=useState<Log[]>(()=>readStore('mommy-logs',defaultLogs))
 const [growth,setGrowth]=useState<GrowthRecord[]>(()=>readStore('mommy-growth',[]))
 const [milestones,setMilestones]=useState<Milestone[]>(()=>readStore('mommy-milestones',[]))
 const [modal,setModal]=useState<LogKind|null>(null)
 const [note,setNote]=useState(''); const [careChoice,setCareChoice]=useState(''); const [careAmount,setCareAmount]=useState(''); const [careUnit,setCareUnit]=useState('мин')
 const [toast,setToast]=useState('')
 const [showGrowth,setShowGrowth]=useState(false)
 const [height,setHeight]=useState(''); const [weight,setWeight]=useState(''); const [head,setHead]=useState(''); const [growthNote,setGrowthNote]=useState('')
 const [milestoneTitle,setMilestoneTitle]=useState('')
 const [profileName,setProfileName]=useState(''); const [birthDate,setBirthDate]=useState(dateToday); const [initialHeight,setInitialHeight]=useState(''); const [initialWeight,setInitialWeight]=useState(''); const sex='female'
 useEffect(()=>{
  const client=supabase
  if(!client){setAuthReady(true);return}
  let alive=true
  const boot=async(user:User|null)=>{
   if(!alive)return
   setAuthUser(user)
   if(!user){setFamilyId(null);setChildId(null);setProfile(null);setOnboarding(true);setAuthReady(true);return}
   setCloudBusy(true)
   try{
    const ws=await ensureWorkspace(user);if(!alive)return
    setFamilyId(ws.familyId);setChildId(ws.childId)
    if(ws.childId){
     const [{data:child,error:ce},{data:care,error:le},{data:measure,error:ge},{data:marks,error:me}]=await Promise.all([
      client.from('children').select('id,name,birth_date,sex').eq('id',ws.childId).single(),
      client.from('care_logs').select('id,kind,started_at,ended_at,amount,unit,details,note').eq('child_id',ws.childId).order('started_at',{ascending:false}).limit(150),
      client.from('growth_records').select('id,measured_at,height_cm,weight_kg,head_circumference_cm,note').eq('child_id',ws.childId).order('measured_at',{ascending:false}).limit(100),
      client.from('milestones').select('id,title,achieved_at').eq('child_id',ws.childId).order('achieved_at',{ascending:false}).limit(100)
     ])
     if(ce)throw ce;if(le)throw le;if(ge)throw ge;if(me)throw me
     setProfile({name:child.name,birthDate:child.birth_date,sex:child.sex||'not_specified'})
     setLogs((care||[]).map((x:any)=>({id:x.id,kind:({feeding:'Кормление',sleep:'Сон',diaper:'Подгузник',bath:'Купание',temperature:'Температура',medicine:'Лекарства',other:'Другое'} as Record<string,LogKind>)[x.kind]||'Другое',time:new Date(x.started_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),detail:x.note||x.details?.label||x.kind})))
     setGrowth((measure||[]).map((x:any)=>({id:x.id,date:x.measured_at,height:x.height_cm==null?'':String(x.height_cm),weight:x.weight_kg==null?'':String(x.weight_kg),head:x.head_circumference_cm==null?'':String(x.head_circumference_cm),note:x.note||''})))
     setMilestones((marks||[]).map((x:any)=>({id:x.id,title:x.title,date:x.achieved_at||dateToday()})))
     setOnboarding(false)
    }else{setProfile(null);setLogs([]);setGrowth([]);setMilestones([]);setOnboarding(true)}
   }catch(err){console.error(err);setToast('Не удалось загрузить семейные данные. Проверьте подключение.')}
   finally{if(alive){setCloudBusy(false);setAuthReady(true)}}
  }
  client.auth.getSession().then(({data})=>boot(data.session?.user||null))
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{void boot(session?.user||null)})
  return()=>{alive=false;subscription.unsubscribe()}
 },[])
 useEffect(()=>{localStorage.setItem('mommy-child',JSON.stringify(profile))},[profile])
 useEffect(()=>{localStorage.setItem('mommy-onboarded',JSON.stringify(!onboarding))},[onboarding])
 useEffect(()=>{localStorage.setItem('mommy-logs',JSON.stringify(logs))},[logs])
 useEffect(()=>{localStorage.setItem('mommy-growth',JSON.stringify(growth))},[growth])
 useEffect(()=>{localStorage.setItem('mommy-milestones',JSON.stringify(milestones))},[milestones])
 useEffect(()=>{if(!toast)return;const t=window.setTimeout(()=>setToast(''),2400);return()=>window.clearTimeout(t)},[toast])
 useEffect(()=>{const stop=(e:Event)=>e.preventDefault();const events=['copy','cut','contextmenu','selectstart','dragstart','gesturestart','gesturechange','gestureend'];events.forEach(name=>document.addEventListener(name,stop,{passive:false}));return()=>events.forEach(name=>document.removeEventListener(name,stop))},[])
 const age=useMemo(()=>profile?calcAge(profile.birthDate):'', [profile])
 useEffect(()=>{const timer=window.setInterval(()=>setHomeBanner(v=>(v+1)%6),8000);return()=>window.clearInterval(timer)},[])
 const latest=growth[0]
 const finishOnboarding=async()=>{if(!profileName.trim()||!birthDate){setToast('Укажите имя и дату рождения малыша');return} if(new Date(birthDate)>new Date()){setToast('Дата рождения не может быть в будущем');return} if((initialHeight&&!Number.isFinite(Number(initialHeight)))||(initialWeight&&!Number.isFinite(Number(initialWeight)))||Number(initialHeight)<0||Number(initialWeight)<0){setToast('Проверьте значения роста и веса');return}if(supabase&&authUser&&familyId){setCloudBusy(true);try{if(editingProfile&&childId){const {error}=await supabase.from('children').update({name:profileName.trim(),birth_date:birthDate}).eq('id',childId).eq('family_id',familyId);if(error)throw error}else{const {data:child,error}=await supabase.from('children').insert({family_id:familyId,name:profileName.trim(),birth_date:birthDate,sex}).select('id').single();if(error)throw error;setChildId(child.id);if(initialHeight||initialWeight){const {error:gErr}=await supabase.from('growth_records').insert({child_id:child.id,family_id:familyId,created_by:authUser.id,height_cm:initialHeight?Number(initialHeight):null,weight_kg:initialWeight?Number(initialWeight):null,note:'Начальные данные при создании профиля'});if(gErr)throw gErr}}}catch(err){console.error(err);setToast('Не удалось сохранить профиль в облаке');setCloudBusy(false);return}finally{setCloudBusy(false)}}setProfile({name:profileName.trim(),birthDate,sex});setEditingProfile(false);if(!editingProfile&&(initialHeight||initialWeight))setGrowth([{id:Date.now(),date:dateToday(),height:initialHeight,weight:initialWeight,head:'',note:'Начальные данные при создании профиля'},...growth]);setOnboarding(false);setTab('Главная')}
 const addLog=async()=>{if(!modal)return;const now=new Date();const details={choice:careChoice,amount:careAmount?Number(careAmount):null,unit:careUnit,comment:note.trim()};const parts=[careChoice,careAmount?careAmount+' '+careUnit:'',note.trim()].filter(Boolean);const detail=parts.join(' · ')||modal;const kindMap:Record<LogKind,string>={'Кормление':'feeding','Сон':'sleep','Подгузник':'diaper','Купание':'bath','Температура':'temperature','Лекарства':'medicine','Другое':'other'};if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('care_logs').insert({child_id:childId,family_id:familyId,created_by:authUser.id,kind:kindMap[modal]||'other',started_at:now.toISOString(),amount:details.amount,unit:careUnit,details,note:detail}).select('id').single();if(error){console.error(error);setToast('Не удалось сохранить запись');return}setLogs(prev=>[{id:data.id,kind:modal,time:now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),detail},...prev])}else setLogs(prev=>[{id:Date.now(),kind:modal,time:now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),detail},...prev]);setNote('');setCareChoice('');setCareAmount('');setCareUnit('мин');setModal(null);setToast('Запись добавлена')}
 const saveGrowth=async()=>{if(!height&&!weight&&!head){setToast('Добавьте хотя бы одно измерение');return}if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('growth_records').insert({child_id:childId,family_id:familyId,created_by:authUser.id,height_cm:height?Number(height):null,weight_kg:weight?Number(weight):null,head_circumference_cm:head?Number(head):null,note:growthNote}).select('id').single();if(error){setToast('Не удалось сохранить измерение');return}setGrowth(prev=>[{id:data.id,date:dateToday(),height,weight,head,note:growthNote},...prev])}else setGrowth(prev=>[{id:Date.now(),date:dateToday(),height,weight,head,note:growthNote},...prev]);setHeight('');setWeight('');setHead('');setGrowthNote('');setShowGrowth(false);setToast('Измерение сохранено')}
 const addMilestone=async()=>{if(!milestoneTitle.trim())return;if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('milestones').insert({child_id:childId,family_id:familyId,created_by:authUser.id,title:milestoneTitle.trim(),achieved_at:dateToday()}).select('id').single();if(error){setToast('Не удалось сохранить достижение');return}setMilestones(prev=>[{id:data.id,title:milestoneTitle.trim(),date:dateToday()},...prev])}else setMilestones(prev=>[{id:Date.now(),title:milestoneTitle.trim(),date:dateToday()},...prev]);setMilestoneTitle('');setToast('Достижение добавлено')}
 if(isSupabaseConfigured&&!authReady)return <main className="auth-screen"><div className="auth-card"><div className="auth-brand"><span><Heart fill="currentColor"/></span><b>mommy</b></div><p>Подключаем ваше семейное пространство…</p></div></main>
 if(isSupabaseConfigured&&!authUser)return <AuthScreen onSignedIn={()=>{}}/>
 if (onboarding) {
  if (onboardingStep === 'profile' || onboardingStep === 'measurements') {
   return <main className="mommy-register" aria-label="Создание профиля малыша">
    <header className="mr-header"><button className="mr-back" type="button" onClick={() => setOnboardingStep(onboardingStep === 'measurements' ? 'profile' : 'welcome')}>← <span>Назад</span></button><div className="mr-brand"><Heart size={17} fill="currentColor"/> mommy</div><span className="mr-step">ШАГ {onboardingStep === 'profile' ? '1' : '2'} ИЗ 2</span></header>
    <div className="mr-progress"><span className={onboardingStep === 'profile' ? 'step-one' : 'step-two'}/></div>
    {onboardingStep === 'profile' ? <>
    <section className="mr-intro">
     <div className="mr-illustration mr-illustration-profile" aria-hidden="true"><img src="/Mommy/onboarding-profile.svg" alt="" /></div>
     <span className="mr-eyebrow">ДАВАЙТЕ ПОЗНАКОМИМСЯ</span><h1>Как зовут<br/>ваше <em>счастье?</em></h1>
     <p>Создадим для малыша уютное пространство, где будут собираться важные моменты и маленькие победы.</p>
    </section>
    <form className="mr-form mr-form-identity" onSubmit={e => { e.preventDefault(); if(!profileName.trim()||!birthDate){setToast('Укажите имя и дату рождения малыша');return} if(new Date(birthDate)>new Date()){setToast('Дата рождения не может быть в будущем');return} if(editingProfile){void finishOnboarding()}else setOnboardingStep('measurements') }}>
     <label className="mr-field"><span>Имя малыша</span><input required value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Например, Миша" autoComplete="off" maxLength={40}/></label>
     <label className="mr-field"><span>Дата рождения</span><input required type="date" value={birthDate} max={dateToday()} onChange={e => setBirthDate(e.target.value)}/></label>
     <button className="mr-submit" type="submit">{editingProfile?'Сохранить профиль':'Продолжить'} <ArrowRight size={19}/></button>
     <p className="mr-hint"><Heart size={13}/> Эти данные можно изменить позже</p>
    </form>
    </> : <>
    <section className="mr-intro mr-intro-measure">
     <div className="mr-illustration mr-illustration-measure" aria-hidden="true"><img src="/Mommy/onboarding-measurements.svg" alt="" /></div>
     <span className="mr-eyebrow">НЕБОЛЬШОЙ ШАГ ДЛЯ БОЛЬШОЙ ИСТОРИИ</span><h1>Первые <em>измерения</em></h1>
     <p>Добавьте рост и вес малыша, чтобы начать историю его развития. Это необязательно — данные можно внести позже.</p>
    </section>
    <form className="mr-form mr-form-measure" onSubmit={e => { e.preventDefault(); finishOnboarding() }}>
     <div className="mr-measure-title"><span>Параметры малыша</span><small>Необязательно</small></div>
     <div className="mr-measure-grid"><label className="mr-field"><span>Рост, см</span><input type="number" inputMode="decimal" min="0" max="200" step="0.1" value={initialHeight} onChange={e=>setInitialHeight(e.target.value)} placeholder="Например, 52"/></label><label className="mr-field"><span>Вес, кг</span><input type="number" inputMode="decimal" min="0" max="50" step="0.01" value={initialWeight} onChange={e=>setInitialWeight(e.target.value)} placeholder="Например, 3,5"/></label></div>
     <button className="mr-submit" type="submit">Создать профиль <ArrowRight size={19}/></button>
     <button className="mr-skip" type="button" onClick={finishOnboarding}>Заполнить позже</button>
     <p className="mr-hint"><Heart size={13}/> Можно добавить измерения в любой момент</p>
    </form>
    </>}
    <div className="mr-home-indicator"/>
   </main>
  }
  return <main className="mommy-welcome" aria-label="Добро пожаловать в Mommy">
   <header className="mw-header"><div className="mw-brand"><span className="mw-brand-mark"><Heart size={20} fill="currentColor"/></span><span>mommy</span></div><span className="mw-pill"><Sparkles size={13}/> пространство заботы</span></header>
   <section className="mw-message"><span className="mw-overline">ДЛЯ САМОГО ДОРОГОГО</span><h1>Рядом с вами<br/>в каждом <em>мгновении</em></h1><p>Всё о малыше - от первых дней до больших открытий.</p></section>
   <section className="mw-art" aria-label="Абстрактная композиция"><div className="mw-orbit mw-orbit-one"></div><div className="mw-orbit mw-orbit-two"></div><img className="mw-welcome-image" src="/Mommy/onboarding-welcome-v2.svg" alt="" /><span className="mw-floating-dot mw-dot-one"/><span className="mw-floating-dot mw-dot-two"/></section>
   <footer className="mw-footer"><div className="mw-promise"><span><Heart size={15}/></span><p><b>Маленькие моменты — большая история</b><small>Сохраняйте то, что хочется помнить</small></p></div><button type="button" className="mw-cta" onClick={() => setOnboardingStep('profile')}>Начать <ArrowRight size={19}/></button><div className="mw-home-indicator"></div></footer>
  </main>
 }
 const pageTitle=tab==='Главная'?'Привет, мама!':tab
 return <div className="app-shell"><aside className="desktop-rail"><div className="brand"><div className="brand-mark"><Baby size={28}/></div><span>mommy</span></div><div className="rail-child"><div className="avatar">👶</div><div><b>{profile?.name||'Малыш'}</b><small>{age}</small></div><ChevronDown size={16}/></div><nav>{nav.map(item=><button key={item.label} className={tab===item.label?'nav-item active':'nav-item'} onClick={()=>setTab(item.label)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav><div className="rail-bottom"><div className="tip-card"><Sparkles size={18}/><b>Маленькие шаги — большие открытия</b><small>Сохраняйте самые важные моменты детства.</small></div><button className="nav-item" onClick={()=>{setProfileName(profile?.name||'');setBirthDate(profile?.birthDate||dateToday());setEditingProfile(true);setOnboardingStep('profile');setOnboarding(true)}}><Settings size={19}/> Профиль ребёнка</button><button className="nav-item" onClick={async()=>{await supabase?.auth.signOut()}}><ShieldCheck size={19}/> Выйти из аккаунта</button></div></aside>
 <main className="main-area"><header className="topbar"><div className="mobile-brand"><div className="brand-mark"><Baby size={23}/></div><b>mommy</b></div><div className="crumb"><span>Моя семья</span><ChevronRight size={14}/><b>{pageTitle}</b></div><button className="icon-btn notification" aria-label="Выйти из аккаунта" onClick={async()=>{await supabase?.auth.signOut();setToast('Вы вышли из аккаунта')}}><Settings size={20}/></button></header><div className="content"><div className="welcome-row"><div><p className="eyebrow">{new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()}</p><h1>{pageTitle} <span>♡</span></h1><p className="muted">{profile?profile.name+' · '+age:'Каждый день рядом с вашим малышом — особенный.'}</p></div><div className="welcome-sticker">🌼</div></div>
 {tab==='Главная'&&<><section className={"home-hero-slide banner-"+homeBanner} onTouchStart={e=>{bannerTouchX.current=e.touches[0]?.clientX??null}} onTouchEnd={e=>{if(bannerTouchX.current===null)return;const delta=e.changedTouches[0].clientX-bannerTouchX.current;bannerTouchX.current=null;if(Math.abs(delta)>45)setHomeBanner(v=>(v+(delta<0?1:5))%6)}} aria-label="Подборка карточек. Свайпните, чтобы переключить.">
<div className="home-banner-copy">
<span className="home-banner-kicker">{['ВАЖНО ЗНАТЬ','ВАШЕ САМОЕ ВАЖНОЕ','РАЗВИТИЕ МАЛЫША','МАЛЕНЬКИЕ ПОБЕДЫ','ИСТОРИЯ ВАШЕЙ СЕМЬИ','ПОЛЕЗНО МАМЕ'][homeBanner]}</span>
<h2>{['Что важно в возрасте '+(age||'малыша'),'Растём вместе, день за днём','Каждый новый навык — открытие','Следим за ростом бережно','Сохраняйте важные моменты','Небольшая забота каждый день'][homeBanner]}</h2>
<p>{['Подборка тем и советов, на которые стоит обратить внимание на этом этапе.','Все маленькие победы и забота о малыше — в одном месте.','Отмечайте новые умения и наблюдайте за изменениями.','Записывайте измерения и смотрите динамику роста и веса.','Первые улыбки, открытия и семейные мгновения — в вашей истории.','Подсказки и идеи, которые помогают сделать день спокойнее.'][homeBanner]}</p>
<button className="home-banner-action" onClick={()=>homeBanner===2||homeBanner===3?setTab('Развитие'):homeBanner===4?setTab('Воспоминания'):setTab('Уход')}>{['Открыть подборку','К дневнику ухода','Смотреть достижения','Открыть графики','К воспоминаниям','Перейти к уходу'][homeBanner]} <ChevronRight size={16}/></button>
</div><div className={"home-banner-art "+(homeBanner===0?"has-photo":"")} aria-hidden="true">{homeBanner===0?<img className="home-banner-photo" src="/Mommy/banners/2A5F76E0-7C30-467F-93D1-0FF79048286D.png" alt="" />:<><span className="banner-orb"/><span className="banner-orb small"/><span className="banner-symbol">{['✦','♡','✧','⌁','❀','☼'][homeBanner]}</span><span className="banner-caption">{['по возрасту','день за днём','новые умения','рост и вес','наша история','маме на заметку'][homeBanner]}</span></>}</div>
<div className="home-banner-dots">{Array.from({length:6},(_,n)=><button type="button" aria-label={'Баннер '+(n+1)} className={homeBanner===n?'active':''} onClick={()=>setHomeBanner(n)} key={n}/>)}</div></section>
<div className="section-heading home-section-heading"><div><h2>Быстрые действия</h2><p>Самое нужное — в одно касание</p></div><button className="text-link" onClick={()=>setTab('Уход')}>Все <ChevronRight size={15}/></button></div>
<section className="home-actions-grid">
<button className="home-action-tile action-feed" onClick={()=>setModal('Кормление')}><span><Droplets/></span><b>Кормление</b><small>Добавить запись</small></button>
<button className="home-action-tile action-sleep" onClick={()=>setModal('Сон')}><span><Moon/></span><b>Сон</b><small>Начать или записать</small></button>
<button className="home-action-tile action-diaper" onClick={()=>setModal('Подгузник')}><span><Baby/></span><b>Подгузник</b><small>Отметить смену</small></button>
<button className="home-action-tile action-temp" onClick={()=>setModal('Температура')}><span><Thermometer/></span><b>Температура</b><small>Записать значение</small></button>
<button className="home-action-tile action-growth" onClick={()=>setShowGrowth(true)}><span><Ruler/></span><b>Рост и вес</b><small>Добавить измерение</small></button>
<button className="home-action-tile action-bath" onClick={()=>setModal('Купание')}><span><Droplets/></span><b>Купание</b><small>Добавить событие</small></button>
</section>
<div className="section-heading home-section-heading"><div><h2>Сегодня</h2><p>Коротко о записях за день</p></div><button className="text-link" onClick={()=>setTab('Уход')}>Дневник <ChevronRight size={15}/></button></div>
<section className="home-today-strip">
<div><Moon/><span><b>{logs.filter(l=>l.kind==='Сон').length}</b><small>сон</small></span></div>
<div><Droplets/><span><b>{logs.filter(l=>l.kind==='Кормление').length}</b><small>кормлений</small></span></div>
<div><Baby/><span><b>{logs.filter(l=>l.kind==='Подгузник').length}</b><small>подгузника</small></span></div>
<div><Weight/><span><b>{latest?.weight?latest.weight+' кг':'—'}</b><small>последний вес</small></span></div>
</section>
<div className="section-heading home-section-heading"><div><h2>Последние события</h2><p>Недавние записи о малыше</p></div></div>
<section className="activity-card home-activity-card">{logs.length?logs.slice(0,3).map(log=><div className="activity-row" key={log.id}><div className="activity-icon peach"><Clock3/></div><div className="activity-text"><b>{log.kind}</b><small>{log.detail}</small></div><time>{log.time}</time></div>):<div className="home-empty-activity"><span><Heart/></span><b>Здесь появятся записи о малыше</b><small>Добавьте первое кормление, сон или другое событие.</small></div>}</section></>}
 {tab==='Уход'&&<><div className="section-heading"><div><h2>Забота каждый день</h2><p>Ведите историю ухода за малышом</p></div></div><div className="care-list">{careItems.map(item=><button className="care-row" key={item.title} onClick={()=>setModal(item.title==='Подгузники'?'Подгузник':item.title as LogKind)}><div className={`care-icon ${item.tint}`}><item.icon/></div><div><b>{item.title}</b><small>{item.sub}</small></div><ChevronRight size={18}/></button>)}</div><div className="section-heading"><div><h2>История сегодня</h2><p>Записи по времени</p></div></div><section className="activity-card">{logs.map(log=><div className="activity-row" key={log.id}><div className="activity-icon peach"><Clock3/></div><div className="activity-text"><b>{log.kind}</b><small>{log.detail}</small></div><time>{log.time}</time></div>)}</section></>}
 {tab==='Развитие'&&<><section className="growth-card"><div><span className="soft-label">ПРОФИЛЬ РАЗВИТИЯ</span><h2>{profile?.name||'Малыш'} растёт каждый день</h2><p className="muted">Возраст: {age||'укажите дату рождения'}</p></div><div className="growth-numbers"><div><Ruler/><b>{latest?.height?latest.height+' см':'—'}</b><small>Рост</small></div><div><Weight/><b>{latest?.weight?latest.weight+' кг':'—'}</b><small>Вес</small></div><div><Activity/><b>{latest?.head?latest.head+' см':'—'}</b><small>Окружность головы</small></div></div><button className="primary-btn growth-add" onClick={()=>setShowGrowth(!showGrowth)}><Plus size={16}/> Добавить измерение</button></section>{showGrowth&&<section className="form-card"><div className="form-head"><div><b>Новое измерение</b><small>Заполните только те поля, которые измеряли</small></div><button className="icon-btn" onClick={()=>setShowGrowth(false)}><X/></button></div><div className="measurement-grid"><label>Рост, см<input type="number" inputMode="decimal" value={height} onChange={e=>setHeight(e.target.value)} placeholder="Например, 62"/></label><label>Вес, кг<input type="number" inputMode="decimal" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="Например, 6,4"/></label><label>Окружность головы, см<input type="number" inputMode="decimal" value={head} onChange={e=>setHead(e.target.value)} placeholder="Например, 40"/></label></div><label className="wide-label">Заметка<input value={growthNote} onChange={e=>setGrowthNote(e.target.value)} placeholder="Например, измерили утром"/></label><button className="primary-btn full" onClick={saveGrowth}>Сохранить измерение <Check size={16}/></button></section>}<div className="section-heading"><div><h2>История измерений</h2><p>Динамика роста и веса по датам</p></div></div>{growth.length?<div className="growth-history">{growth.map(g=><div className="growth-history-row" key={g.id}><div className="growth-date">{new Date(g.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})}</div><div className="growth-values">{g.height&&<span><Ruler size={14}/>{g.height} см</span>}{g.weight&&<span><Weight size={14}/>{g.weight} кг</span>}{g.head&&<span>Голова {g.head} см</span>}</div>{g.note&&<small>{g.note}</small>}</div>)}</div>:<div className="empty-card"><Activity/><b>Пока нет измерений</b><small>Добавьте первые значения роста и веса, чтобы начать историю.</small><button className="secondary-btn" onClick={()=>setShowGrowth(true)}>Добавить измерение <Plus size={15}/></button></div>}<div className="section-heading"><div><h2>Новые достижения</h2><p>Записывайте важные моменты взросления</p></div></div><section className="form-card milestone-form"><label>Что нового умеет малыш?<input value={milestoneTitle} onChange={e=>setMilestoneTitle(e.target.value)} placeholder="Например, перевернулся на живот"/></label><button className="primary-btn" onClick={addMilestone}>Добавить достижение <Plus size={16}/></button></section>{milestones.length?<div className="milestone-list">{milestones.map(m=><div className="milestone" key={m.id}><div className="milestone-icon"><Sparkles/></div><div><b>{m.title}</b><small>{new Date(m.date+'T12:00:00').toLocaleDateString('ru-RU')}</small></div><span className="done"><Check size={15}/></span></div>)}</div>:<div className="empty-card compact"><Sparkles/><b>Здесь появятся первые победы</b><small>Добавьте первое достижение малыша.</small></div>}</>}
 {tab==='Семья'&&<><section className="family-banner"><div className="family-avatars"><span>👩🏻</span><span>👨🏻</span><span>👶🏻</span></div><h2>Всё самое важное — вместе</h2><p>Делитесь заботой, записями и маленькими победами малыша.</p><button className="primary-btn" onClick={()=>setToast('Семейный доступ подключим следующим этапом')}>Пригласить близких <Plus size={16}/></button></section></>}
 {tab==='Воспоминания'&&<><div className="memory-banner"><span>♡</span><h2>Маленькие моменты<br/>на всю жизнь</h2><p>Сохраняйте улыбки, первые слова и важные события.</p></div><div className="empty-card compact"><Image/><b>Здесь будет ваша семейная история</b><small>Добавление фото подключим следующим этапом.</small></div></>}
 <footer className="footer-note">С любовью к самым маленьким <span>♡</span><small>{isSupabaseConfigured&&supabase?(cloudBusy?'Синхронизируем семейные данные…':'Облачная синхронизация активна'):'Локальное сохранение на этом устройстве'}</small></footer></div></main><nav className="mobile-nav">{nav.map(item=><button key={item.label} className={tab===item.label?'mobile-nav-item active':'mobile-nav-item'} onClick={()=>setTab(item.label)}><item.icon size={20}/><span>{item.label==='Воспоминания'?'Фото':item.label}</span></button>)}</nav>
 {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><div className="modal care-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">ДНЕВНИК ЗАБОТЫ</span><h2>{modal==='Подгузник'?'Смена подгузника':modal==='Кормление'?'Кормление':modal==='Сон'?'Сон':modal}</h2><p className="care-modal-sub">Выберите подходящее — подробности можно добавить позже</p></div><button className="icon-btn" onClick={()=>setModal(null)}><X/></button></div>
{modal==='Кормление'&&<><div className="care-section-title">Как кормили?</div><div className="care-choice-grid">{['Грудь левая','Грудь правая','Обе груди','Смесь','Сцеженное молоко','Прикорм'].map(v=><button type="button" className={careChoice===v?'care-choice selected':'care-choice'} onClick={()=>setCareChoice(v)}>{v}</button>)}</div><div className="care-section-title">Длительность / объём</div><div className="care-amount-row"><input type="number" inputMode="decimal" min="0" value={careAmount} onChange={e=>setCareAmount(e.target.value)} placeholder="Например, 15"/><select value={careUnit} onChange={e=>setCareUnit(e.target.value)}><option>мин</option><option>мл</option></select></div></>}
{modal==='Сон'&&<><div className="care-section-title">Как спал малыш?</div><div className="care-choice-grid">{['Дневной сон','Ночной сон','Короткий сон','Проснулся'].map(v=><button type="button" className={careChoice===v?'care-choice selected':'care-choice'} onClick={()=>setCareChoice(v)}>{v}</button>)}</div><div className="care-section-title">Продолжительность, минут</div><input className="care-wide-input" type="number" min="0" inputMode="numeric" value={careAmount} onChange={e=>setCareAmount(e.target.value)} placeholder="Например, 45"/></>}
{modal==='Подгузник'&&<><div className="care-section-title">Что было?</div><div className="care-choice-grid">{['Мокрый','Грязный','Мокрый и грязный','Сухой'].map(v=><button type="button" className={careChoice===v?'care-choice selected':'care-choice'} onClick={()=>setCareChoice(v)}>{v}</button>)}</div></>}
{modal==='Температура'&&<><div className="care-section-title">Температура тела, °C</div><input className="care-wide-input" type="number" inputMode="decimal" min="30" max="45" step="0.1" value={careAmount} onChange={e=>setCareAmount(e.target.value)} placeholder="36,6"/></>}
{modal==='Купание'&&<><div className="care-section-title">Как прошло купание?</div><div className="care-choice-grid">{['Спокойно','С удовольствием','Капризничал'].map(v=><button type="button" className={careChoice===v?'care-choice selected':'care-choice'} onClick={()=>setCareChoice(v)}>{v}</button>)}</div><div className="care-section-title">Длительность, минут</div><input className="care-wide-input" type="number" min="0" value={careAmount} onChange={e=>setCareAmount(e.target.value)} placeholder="Например, 10"/></>}
{modal==='Лекарства'&&<><div className="care-section-title">Что дали?</div><input className="care-wide-input" value={careChoice} onChange={e=>setCareChoice(e.target.value)} placeholder="Название препарата"/><div className="care-section-title">Дозировка</div><input className="care-wide-input" value={careAmount} onChange={e=>setCareAmount(e.target.value)} placeholder="Например, 2,5 мл"/></>}
{modal==='Другое'&&<><div className="care-section-title">Название события</div><input className="care-wide-input" value={careChoice} onChange={e=>setCareChoice(e.target.value)} placeholder="Что произошло?"/></>}
<label className="care-comment-label">Комментарий <span>необязательно</span><textarea id="log-note" value={note} onChange={e=>setNote(e.target.value)} placeholder="Можно ничего не писать" rows={2}/></label>
<button className="primary-btn full care-save" onClick={addLog}>Сохранить событие <Check size={17}/></button></div></div>}{toast&&<div className="toast"><Check size={16}/>{toast}</div>}</div>
}
export default App
