import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, BookOpen, Baby, Check, ChevronDown, ChevronRight, Clock3, Droplets, Heart, Home, Image, Moon, Plus, Ruler, Settings, ShieldCheck, Sparkles, Thermometer, Users, Weight, X, ArrowRight, Send } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import type { User } from '@supabase/supabase-js'
import AuthScreen from './AuthScreen'
import { ensureWorkspace } from './lib/cloud'
import { newbornArticles } from './data/newbornArticles'
import { readStore, writeStore } from './lib/storage'
import { initTelegramMiniApp } from './lib/telegram'

type Tab = 'Главная' | 'Уход' | 'Развитие' | 'Семья' | 'Воспоминания' | 'Статьи'
type LogKind = 'Кормление' | 'Сон' | 'Подгузник' | 'Купание' | 'Температура' | 'Лекарства' | 'Другое'
type Log = { id: string | number; kind: LogKind; time: string; detail: string }
type ChildProfile = { name: string; birthDate: string; sex: string }
type GrowthRecord = { id: string | number; date: string; height: string; weight: string; head: string; note: string }
type Milestone = { id: string | number; title: string; date: string }
const nav: { label: Tab | 'Ещё'; icon: typeof Home }[] = [{ label: 'Главная', icon: Home }, { label: 'Уход', icon: Heart }, { label: 'Развитие', icon: Activity }, { label: 'Статьи', icon: BookOpen }, { label: 'Ещё', icon: Sparkles }]
const careItems = [{ title: 'Кормление', sub: 'Учёт кормлений, смеси и ГВ', icon: Droplets, tint: 'peach' }, { title: 'Сон', sub: 'Режим сна и дневные сны', icon: Moon, tint: 'lilac' }, { title: 'Подгузники', sub: 'Смена и напоминания', icon: Baby, tint: 'mint' }, { title: 'Купание', sub: 'Время, заметки и средства', icon: Droplets, tint: 'blue' }, { title: 'Температура', sub: 'Контроль и история', icon: Thermometer, tint: 'rose' }, { title: 'Лекарства', sub: 'Приём и напоминания', icon: ShieldCheck, tint: 'rose' }]

const defaultLogs: Log[] = []
const dateToday = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-') }
function chartData(records: GrowthRecord[], key: 'height' | 'weight' | 'head') {
 const values = [...records].filter(item => item[key] !== '' && Number.isFinite(Number(item[key]))).sort((a,b)=>a.date.localeCompare(b.date)).slice(-8)
 if (!values.length) return []
 const nums = values.map(item=>Number(item[key]))
 const min = Math.min(...nums), max = Math.max(...nums), range = max-min || Math.max(max*0.08,1)
 return values.map((item,index)=>({x: values.length===1?50:8+index*84/(values.length-1),y:78-((Number(item[key])-min)/range)*58,value:item[key],date:new Date(item.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}))
}
function calcAge(date: string) { if (!date) return 'добавьте дату рождения'; const b = new Date(date + 'T12:00:00'); const n = new Date(); let m = (n.getFullYear()-b.getFullYear())*12+n.getMonth()-b.getMonth(); if (n.getDate()<b.getDate()) m--; if (m<0) return 'дата ещё не наступила'; const years=Math.floor(m/12), months=m%12; if(years) return months ? years+' г. '+months+' мес.' : years+' '+(years===1?'год':'года'); return months ? months+' '+(months===1?'месяц':months<5?'месяца':'месяцев') : 'меньше месяца' }
function App() {
 useEffect(() => { initTelegramMiniApp() }, [])
 const [profile,setProfile]=useState<ChildProfile|null>(()=>readStore('mommy-child',null))
 const [onboarding,setOnboarding]=useState<boolean>(()=>isSupabaseConfigured||!readStore('mommy-onboarded',false)||!readStore<ChildProfile|null>('mommy-child',null))
 const [onboardingStep,setOnboardingStep]=useState<'welcome'|'profile'|'measurements'>('welcome')
 const [tab,setTab]=useState<Tab>('Главная'); const [moreOpen,setMoreOpen]=useState(false); const [selectedArticle,setSelectedArticle]=useState<string|null>(null); const [homeBanner,setHomeBanner]=useState(0); const bannerTouchX=useRef<number|null>(null)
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
 const [adminOpen,setAdminOpen]=useState(false); const [adminAccounts,setAdminAccounts]=useState<any[]>([]); const [adminHistory,setAdminHistory]=useState<any[]>([]); const [adminTarget,setAdminTarget]=useState(''); const [adminMessage,setAdminMessage]=useState(''); const [adminBusy,setAdminBusy]=useState(false); const [adminBroadcastConfirm,setAdminBroadcastConfirm]=useState(false)
 const [showGrowth,setShowGrowth]=useState(false)
 const [height,setHeight]=useState(''); const [weight,setWeight]=useState(''); const [head,setHead]=useState(''); const [growthNote,setGrowthNote]=useState('')
 const [milestoneTitle,setMilestoneTitle]=useState('')
 const [profileName,setProfileName]=useState(''); const [birthDate,setBirthDate]=useState(dateToday); const [initialHeight,setInitialHeight]=useState(''); const [initialWeight,setInitialWeight]=useState(''); const sex='not_specified'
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
 useEffect(()=>{writeStore('mommy-child',profile)},[profile])
 useEffect(()=>{writeStore('mommy-onboarded',!onboarding)},[onboarding])
 useEffect(()=>{writeStore('mommy-logs',logs)},[logs])
 useEffect(()=>{writeStore('mommy-growth',growth)},[growth])
 useEffect(()=>{writeStore('mommy-milestones',milestones)},[milestones])
 useEffect(()=>{if(!toast)return;const t=window.setTimeout(()=>setToast(''),2400);return()=>window.clearTimeout(t)},[toast])
 useEffect(()=>{const stop=(e:Event)=>e.preventDefault();const events=['copy','cut','contextmenu','selectstart','dragstart','gesturestart','gesturechange','gestureend'];events.forEach(name=>document.addEventListener(name,stop,{passive:false}));return()=>events.forEach(name=>document.removeEventListener(name,stop))},[])
 const age=useMemo(()=>profile?calcAge(profile.birthDate):'', [profile])
 useEffect(()=>{const timer=window.setInterval(()=>setHomeBanner(v=>(v+1)%6),8000);return()=>window.clearInterval(timer)},[])
 const latest=growth[0]
 const finishOnboarding=async()=>{if(!profileName.trim()||!birthDate){setToast('Укажите имя и дату рождения малыша');return} if(new Date(birthDate)>new Date()){setToast('Дата рождения не может быть в будущем');return} if((initialHeight&&!Number.isFinite(Number(initialHeight)))||(initialWeight&&!Number.isFinite(Number(initialWeight)))||Number(initialHeight)<0||Number(initialWeight)<0){setToast('Проверьте значения роста и веса');return}if(supabase&&authUser&&familyId){setCloudBusy(true);try{if(editingProfile&&childId){const {error}=await supabase.from('children').update({name:profileName.trim(),birth_date:birthDate}).eq('id',childId).eq('family_id',familyId);if(error)throw error}else{const {data:child,error}=await supabase.from('children').insert({family_id:familyId,name:profileName.trim(),birth_date:birthDate,sex}).select('id').single();if(error)throw error;setChildId(child.id);if(initialHeight||initialWeight){const {error:gErr}=await supabase.from('growth_records').insert({child_id:child.id,family_id:familyId,created_by:authUser.id,height_cm:initialHeight?Number(initialHeight):null,weight_kg:initialWeight?Number(initialWeight):null,note:'Начальные данные при создании профиля'});if(gErr)throw gErr}}}catch(err){console.error(err);setToast('Не удалось сохранить профиль в облаке');setCloudBusy(false);return}finally{setCloudBusy(false)}}setProfile({name:profileName.trim(),birthDate,sex});setEditingProfile(false);if(!editingProfile&&(initialHeight||initialWeight))setGrowth([{id:Date.now(),date:dateToday(),height:initialHeight,weight:initialWeight,head:'',note:'Начальные данные при создании профиля'},...growth]);setOnboarding(false);setTab('Главная')}
 const addLog=async()=>{if(!modal)return;const now=new Date();const numericAmount=careAmount.trim()&&modal!=='Лекарства'&&modal!=='Другое'?Number(careAmount.replace(',','.')):null;if(numericAmount!==null&&!Number.isFinite(numericAmount)){setToast('Проверьте числовое значение');return}const details={choice:careChoice,amount:numericAmount,unit:careUnit,comment:note.trim(),amountText:careAmount.trim()||null};const parts=[careChoice,careAmount?careAmount+(modal==='Лекарства'?'': ' '+careUnit):'',note.trim()].filter(Boolean);const detail=parts.join(' · ')||modal;const kindMap:Record<LogKind,string>={'Кормление':'feeding','Сон':'sleep','Подгузник':'diaper','Купание':'bath','Температура':'temperature','Лекарства':'medicine','Другое':'other'};if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('care_logs').insert({child_id:childId,family_id:familyId,created_by:authUser.id,kind:kindMap[modal]||'other',started_at:now.toISOString(),amount:numericAmount,unit:numericAmount===null?null:careUnit,details,note:detail}).select('id').single();if(error){console.error(error);setToast('Не удалось сохранить запись');return}setLogs(prev=>[{id:data.id,kind:modal,time:now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),detail},...prev])}else setLogs(prev=>[{id:Date.now(),kind:modal,time:now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),detail},...prev]);setNote('');setCareChoice('');setCareAmount('');setCareUnit('мин');setModal(null);setToast('Запись добавлена')}
 const saveGrowth=async()=>{if(!height&&!weight&&!head){setToast('Добавьте хотя бы одно измерение');return}if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('growth_records').insert({child_id:childId,family_id:familyId,created_by:authUser.id,height_cm:height?Number(height):null,weight_kg:weight?Number(weight):null,head_circumference_cm:head?Number(head):null,note:growthNote}).select('id').single();if(error){setToast('Не удалось сохранить измерение');return}setGrowth(prev=>[{id:data.id,date:dateToday(),height,weight,head,note:growthNote},...prev])}else setGrowth(prev=>[{id:Date.now(),date:dateToday(),height,weight,head,note:growthNote},...prev]);setHeight('');setWeight('');setHead('');setGrowthNote('');setShowGrowth(false);setToast('Измерение сохранено')}
 const addMilestone=async()=>{if(!milestoneTitle.trim())return;if(supabase&&authUser&&familyId&&childId){const {data,error}=await supabase.from('milestones').insert({child_id:childId,family_id:familyId,created_by:authUser.id,title:milestoneTitle.trim(),achieved_at:dateToday()}).select('id').single();if(error){setToast('Не удалось сохранить достижение');return}setMilestones(prev=>[{id:data.id,title:milestoneTitle.trim(),date:dateToday()},...prev])}else setMilestones(prev=>[{id:Date.now(),title:milestoneTitle.trim(),date:dateToday()},...prev]);setMilestoneTitle('');setToast('Достижение добавлено')}
 const loadAdminNotifications=async()=>{
  if(!supabase)return
  setAdminBusy(true)
  try{const {data,error}=await supabase.functions.invoke('mommy-admin-telegram',{body:{action:'list'}});if(error)throw error;if(!data?.ok)throw new Error(data?.error||'Нет доступа');setAdminAccounts(data.accounts||[]);setAdminHistory(data.history||[]);if(!adminTarget&&data.accounts?.length)setAdminTarget(data.accounts[0].telegram_user_id)}
  catch(e){setToast(e instanceof Error?e.message:'Не удалось загрузить админ-панель')}
  finally{setAdminBusy(false)}
 }
 const sendAdminTelegram=async()=>{
  if(!supabase||!adminTarget||!adminMessage.trim())return
  setAdminBusy(true)
  try{const {data,error}=await supabase.functions.invoke('mommy-admin-telegram',{body:{action:'send',telegram_user_id:adminTarget,message:adminMessage.trim()}});if(error)throw error;if(!data?.ok)throw new Error(data?.error||'Не удалось отправить');setAdminMessage('');setToast('Уведомление отправлено');await loadAdminNotifications()}
  catch(e){setToast(e instanceof Error?e.message:'Ошибка отправки')}
  finally{setAdminBusy(false)}
 }
 const sendAdminBroadcast=async()=>{
  if(!supabase||!adminMessage.trim()||!adminAccounts.length)return
  setAdminBusy(true)
  try{
   const {data,error}=await supabase.functions.invoke('mommy-admin-telegram',{body:{action:'send_all',message:adminMessage.trim()}})
   if(error)throw error
   if(!data?.ok)throw new Error(data?.error||'Не удалось выполнить рассылку')
   setAdminBroadcastConfirm(false)
   setToast(`Рассылка завершена: отправлено ${data.sent}, ошибок ${data.failed}`)
   await loadAdminNotifications()
  }catch(e){setToast(e instanceof Error?e.message:'Ошибка рассылки')}
  finally{setAdminBusy(false)}
 }
 const linkTelegramAccount=async()=>{
  const initData=window.Telegram?.WebApp?.initData
  if(!supabase||!initData){setToast('Откройте Mommy через Telegram, чтобы привязать аккаунт');return}
  setCloudBusy(true)
  try{
   const {data,error}=await supabase.functions.invoke('telegram-link',{body:{initData}})
   if(error)throw error
   if(!data?.ok)throw new Error(data?.error||'Не удалось привязать Telegram')
   setToast(data.alreadyLinked?'Telegram уже привязан к этому аккаунту':'Telegram успешно привязан')
  }catch(err){
   console.error('Telegram linking failed',err)
   let message=err instanceof Error?err.message:'Не удалось привязать Telegram'
   if(err&&typeof err==='object'&&'context' in err){
    const context=(err as {context?:unknown}).context
    if(context instanceof Response){
     try{const payload=await context.clone().json() as {error?:string;message?:string};message=payload.error||payload.message||message}catch{}
    }
   }
   setToast(message)
  }finally{setCloudBusy(false)}
 }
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
 const pageTitle=tab==='Главная'?'Привет, мама!':tab==='Статьи'?'Первые 30 дней':tab
 return <div className="app-shell"><aside className="desktop-rail"><div className="brand"><div className="brand-mark"><Baby size={28}/></div><span>mommy</span></div><div className="rail-child"><div className="avatar">👶</div><div><b>{profile?.name||'Малыш'}</b><small>{age}</small></div><ChevronDown size={16}/></div><nav>{nav.map(item=><button key={item.label} className={(item.label==='Ещё'?moreOpen:tab===item.label)?'nav-item active':'nav-item'} onClick={()=>item.label==='Ещё'?setMoreOpen(v=>!v):(setMoreOpen(false),setTab(item.label as Tab))}><item.icon size={19}/><span>{item.label}</span>{item.label==='Ещё'&&<ChevronDown className={moreOpen?'more-chevron open':'more-chevron'} size={14}/>}</button>)}</nav>{moreOpen&&<div className="more-menu"><button onClick={()=>{setTab('Семья');setMoreOpen(false)}}><Users size={17}/> Семья</button><button onClick={()=>{setTab('Воспоминания');setMoreOpen(false)}}><Image size={17}/> Воспоминания</button><button onClick={()=>{setProfileName(profile?.name||'');setBirthDate(profile?.birthDate||dateToday());setEditingProfile(true);setOnboardingStep('profile');setOnboarding(true);setMoreOpen(false)}}><Settings size={17}/> Профиль малыша</button><button onClick={async()=>{await supabase?.auth.signOut();setMoreOpen(false)}}><ShieldCheck size={17}/> Выйти</button></div>}<div className="rail-bottom"><div className="tip-card"><Sparkles size={18}/><b>Маленькие шаги — большие открытия</b><small>Сохраняйте самые важные моменты детства.</small></div><button className="nav-item" onClick={()=>{setProfileName(profile?.name||'');setBirthDate(profile?.birthDate||dateToday());setEditingProfile(true);setOnboardingStep('profile');setOnboarding(true)}}><Settings size={19}/> Профиль ребёнка</button><button className="nav-item" onClick={async()=>{await supabase?.auth.signOut()}}><ShieldCheck size={19}/> Выйти из аккаунта</button></div></aside>
 <main className="main-area"><header className="topbar">
<div className="topbar-brand"><div className="brand-mark"><Baby size={22}/></div><span><b>mommy</b><small>СЕМЕЙНОЕ ПРОСТРАНСТВО</small></span></div>
<div className="topbar-context"><small>ВАШ СЕГОДНЯШНИЙ МИР</small><b>{pageTitle}</b></div>
<button className="topbar-child-pill" type="button" onClick={()=>{setProfileName(profile?.name||'');setBirthDate(profile?.birthDate||dateToday());setEditingProfile(true);setOnboardingStep('profile');setOnboarding(true)}}><span className="topbar-child-avatar"><Heart size={16} fill="currentColor"/></span><span><small>ПРОФИЛЬ МАЛЫША</small><b>{profile?.name||'Добавить малыша'}</b></span><ChevronDown size={15}/></button>{window.Telegram?.WebApp?.initData&&<button className="telegram-link-btn" type="button" onClick={linkTelegramAccount} disabled={cloudBusy}><Send size={16}/><span>{cloudBusy?'Подождите…':'Привязать Telegram'}</span></button>}
</header><div className="content" key={tab+(tab==='Статьи'?(selectedArticle||'list'):'')}><div className="welcome-row"><div><p className="eyebrow">{new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()}</p><h1>{pageTitle} <span>♡</span></h1><p className="muted">{profile?profile.name+' · '+age:'Каждый день рядом с вашим малышом — особенный.'}</p></div><div className="welcome-sticker">🌼</div></div>
 {tab==='Главная'&&<><section className={"home-hero-slide banner-"+homeBanner} onTouchStart={e=>{bannerTouchX.current=e.touches[0]?.clientX??null}} onTouchEnd={e=>{if(bannerTouchX.current===null)return;const delta=e.changedTouches[0].clientX-bannerTouchX.current;bannerTouchX.current=null;if(Math.abs(delta)>45)setHomeBanner(v=>(v+(delta<0?1:5))%6)}} aria-label="Подборка карточек. Свайпните, чтобы переключить.">
<div className="home-banner-copy">
<span className="home-banner-kicker">{['ВАЖНО ЗНАТЬ','ВАШЕ САМОЕ ВАЖНОЕ','РАЗВИТИЕ МАЛЫША','МАЛЕНЬКИЕ ПОБЕДЫ','ИСТОРИЯ ВАШЕЙ СЕМЬИ','ПОЛЕЗНО МАМЕ'][homeBanner]}</span>
<h2>{['Что важно в возрасте '+(age||'малыша'),'Растём вместе, день за днём','Каждый новый навык — открытие','Следим за ростом бережно','Сохраняйте важные моменты','Небольшая забота каждый день'][homeBanner]}</h2>
<p>{['Подборка тем и советов, на которые стоит обратить внимание на этом этапе.','Все маленькие победы и забота о малыше — в одном месте.','Отмечайте новые умения и наблюдайте за изменениями.','Записывайте измерения и смотрите динамику роста и веса.','Первые улыбки, открытия и семейные мгновения — в вашей истории.','Подсказки и идеи, которые помогают сделать день спокойнее.'][homeBanner]}</p>
<button className="home-banner-action" onClick={()=>homeBanner===0? (setSelectedArticle(null),setTab('Статьи')):homeBanner===2||homeBanner===3?setTab('Развитие'):homeBanner===4?setTab('Воспоминания'):setTab('Уход')}>{['Открыть подборку','К дневнику ухода','Смотреть достижения','Открыть графики','К воспоминаниям','Перейти к уходу'][homeBanner]} <ChevronRight size={16}/></button>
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
 {tab==='Статьи'&&<><section className="articles-intro"><span className="soft-label">ВОЗРАСТ 0–1 МЕСЯЦ</span><h2>Первые недели — шаг за шагом</h2><p>Бережные подсказки о заботе, развитии и безопасности новорождённого.</p><div className="articles-count"><BookOpen size={16}/> 8 материалов · подборка для родителей</div></section>{selectedArticle ? (()=>{const a=newbornArticles.find(x=>x.id===selectedArticle);return a?<article className="article-reader"><button className="article-back" onClick={()=>setSelectedArticle(null)}><ChevronRight size={16}/> Все статьи</button><span className="article-category">{a.category} · 0–1 МЕСЯЦ</span><h2>{a.title}</h2><p className="article-lead">{a.lead}</p><span className="article-read-time"><Clock3 size={14}/> {a.read} чтения</span>{a.body.map((p,i)=><p className="article-paragraph" key={i}>{p}</p>)}<aside className="article-tip"><Sparkles size={17}/><div><b>Маленькая подсказка</b><p>{a.tip}</p></div></aside><div className="article-source">Материал подготовлен по рекомендациям: <a href={a.url} target="_blank" rel="noreferrer">{a.source} ↗</a></div><button className="primary-btn article-next" onClick={()=>{const i=newbornArticles.findIndex(x=>x.id===a.id);setSelectedArticle(newbornArticles[(i+1)%newbornArticles.length].id)}}>Следующая статья <ChevronRight size={16}/></button></article>:null})() : <div className="articles-grid">{newbornArticles.map((a,i)=><button className="article-card" key={a.id} onClick={()=>setSelectedArticle(a.id)}><span className="article-card-number">0{i+1}</span><span className="article-category">{a.category}</span><b>{a.title}</b><p>{a.lead}</p><span className="article-card-bottom">{a.read} чтения <ChevronRight size={16}/></span></button>)}</div>}</>}
 {tab==='Уход'&&<><div className="section-heading"><div><h2>Забота каждый день</h2><p>Ведите историю ухода за малышом</p></div></div><div className="care-list">{careItems.map(item=><button className="care-row" key={item.title} onClick={()=>setModal(item.title==='Подгузники'?'Подгузник':item.title as LogKind)}><div className={`care-icon ${item.tint}`}><item.icon/></div><div><b>{item.title}</b><small>{item.sub}</small></div><ChevronRight size={18}/></button>)}</div><div className="section-heading"><div><h2>История сегодня</h2><p>Записи по времени</p></div></div><section className="activity-card">{logs.map(log=><div className="activity-row" key={log.id}><div className="activity-icon peach"><Clock3/></div><div className="activity-text"><b>{log.kind}</b><small>{log.detail}</small></div><time>{log.time}</time></div>)}</section></>}
 {tab==='Развитие'&&<div className="development-page">
 <section className="dev-hero">
  <div className="dev-hero-copy"><span className="dev-eyebrow"><Sparkles size={13}/> ИСТОРИЯ РОСТА</span><h2>Каждый день —<br/><em>новое открытие</em></h2><p>Бережно собирайте изменения, первые умения и маленькие победы {profile?.name||'малыша'}.</p><div className="dev-age-pill"><span className="dev-age-dot"/>{age||'Добавьте дату рождения'}</div></div>
  <div className="dev-hero-art" aria-hidden="true"><div className="dev-art-halo"/><div className="dev-art-orbit orbit-a"/><div className="dev-art-orbit orbit-b"/><span className="dev-art-star star-a">✦</span><span className="dev-art-star star-b">✧</span><div className="dev-art-center"><Heart size={36} fill="currentColor"/></div><span className="dev-art-caption">МАЛЕНЬКОЕ ЧУДО</span></div>
 </section>
 <div className="dev-section-head"><div><span className="dev-overline">РАСТЁМ ВМЕСТЕ</span><h2>Показатели малыша</h2><p>Последние сохранённые измерения</p></div><button className="dev-add-button" onClick={()=>setShowGrowth(!showGrowth)}><Plus size={17}/><span>Измерить</span></button></div>
 <section className="dev-metric-grid">
  <article className="dev-metric-card metric-height"><div className="dev-metric-top"><span className="dev-metric-icon"><Ruler size={18}/></span><span className="dev-metric-label">РОСТ</span></div><strong>{latest?.height?latest.height:'—'}<small>{latest?.height?'см':''}</small></strong><span className="dev-metric-foot">{latest?.date?new Date(latest.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'Пока нет измерений'}</span><div className="dev-metric-decoration height-decoration"/></article>
  <article className="dev-metric-card metric-weight"><div className="dev-metric-top"><span className="dev-metric-icon"><Weight size={18}/></span><span className="dev-metric-label">ВЕС</span></div><strong>{latest?.weight?latest.weight:'—'}<small>{latest?.weight?'кг':''}</small></strong><span className="dev-metric-foot">{latest?.date?new Date(latest.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'Пока нет измерений'}</span><div className="dev-metric-decoration weight-decoration"/></article>
  <article className="dev-metric-card metric-head"><div className="dev-metric-top"><span className="dev-metric-icon"><Activity size={18}/></span><span className="dev-metric-label">ОКРУЖНОСТЬ ГОЛОВЫ</span></div><strong>{latest?.head?latest.head:'—'}<small>{latest?.head?'см':''}</small></strong><span className="dev-metric-foot">{latest?.date?new Date(latest.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'Пока нет измерений'}</span><div className="dev-metric-decoration head-decoration"/></article>
 </section>
 {showGrowth&&<section className="dev-entry-card"><div className="dev-entry-heading"><div><span className="dev-overline">НОВАЯ ЗАПИСЬ</span><h3>Добавим измерения?</h3><p>Можно заполнить только известные значения.</p></div><button className="icon-btn" onClick={()=>setShowGrowth(false)} aria-label="Закрыть"><X/></button></div><div className="dev-entry-fields"><label><span>Рост, см</span><input type="number" inputMode="decimal" min="0" max="200" step="0.1" value={height} onChange={e=>setHeight(e.target.value)} placeholder="52"/></label><label><span>Вес, кг</span><input type="number" inputMode="decimal" min="0" max="50" step="0.01" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="3,5"/></label><label><span>Окружность головы, см</span><input type="number" inputMode="decimal" min="0" max="80" step="0.1" value={head} onChange={e=>setHead(e.target.value)} placeholder="35"/></label></div><label className="dev-entry-note"><span>Заметка</span><input value={growthNote} onChange={e=>setGrowthNote(e.target.value)} placeholder="Например, измерили в поликлинике"/></label><button className="primary-btn dev-save" onClick={saveGrowth}>Сохранить измерение <Check size={16}/></button></section>}
 <div className="dev-section-head chart-section-head"><div><span className="dev-overline">ИЗМЕНЕНИЯ СО ВРЕМЕНЕМ</span><h2>Графики роста</h2><p>Только ваши записи — без усреднённых значений</p></div></div>
 <section className="dev-charts-grid">
  {([{key:'height',title:'Рост',unit:'см',tone:'chart-lilac',icon:Ruler},{key:'weight',title:'Вес',unit:'кг',tone:'chart-peach',icon:Weight},{key:'head',title:'Окружность головы',unit:'см',tone:'chart-mint',icon:Activity}] as const).map(metric=>{const points=chartData(growth,metric.key);const Icon=metric.icon;return <article className={'dev-chart-card '+metric.tone} key={metric.key}><div className="dev-chart-heading"><span className="dev-chart-icon"><Icon size={17}/></span><div><h3>{metric.title}</h3><small>{points.length?points.length+' '+(points.length===1?'измерение':points.length<5?'измерения':'измерений'):'Нет данных'}</small></div><b>{points.length?points[points.length-1].value+' '+metric.unit:'—'}</b></div>{points.length>=2?<><svg className="dev-chart-svg" viewBox="0 0 100 88" preserveAspectRatio="none" role="img" aria-label={'График '+metric.title}><defs><linearGradient id={'fill-'+metric.key} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".22"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>{[20,49,78].map(y=><line key={y} x1="4" x2="96" y1={y} y2={y} className="dev-chart-gridline"/>)}<polygon points={'4,84 '+points.map(p=>p.x+','+p.y).join(' ')+' 96,84'} fill={'url(#fill-'+metric.key+')'}/><polyline points={points.map(p=>p.x+','+p.y).join(' ')} className="dev-chart-line"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="2.3" className="dev-chart-point"/>)}</svg><div className="dev-chart-dates"><span>{points[0].date}</span><span>{points[points.length-1].date}</span></div></>:<div className="dev-chart-empty"><div className="dev-chart-empty-art"><Icon size={22}/><span>✦</span></div><b>{points.length===1?'Добавьте ещё одно измерение':'Здесь появится динамика'}</b><small>{points.length===1?'Для графика нужна хотя бы пара записей.':'Сохраните первые данные, чтобы увидеть изменения.'}</small></div>}</article>})}
 </section>
 <section className="dev-note"><span className="dev-note-icon"><Heart size={17}/></span><p><b>Каждый малыш развивается в своём темпе</b><small>Графики показывают только сохранённые вами измерения и не являются медицинской оценкой развития.</small></p></section>
 <div className="dev-section-head dev-milestone-head"><div><span className="dev-overline">ВАЖНЫЕ МОМЕНТЫ</span><h2>Маленькие победы</h2><p>Сохраняйте то, что хочется помнить</p></div><span className="dev-count-bubble">{milestones.length}</span></div>
 <section className="dev-milestone-compose"><div className="dev-compose-art"><Sparkles size={22}/></div><div className="dev-compose-fields"><b>Что нового умеет {profile?.name||'малыш'}?</b><input value={milestoneTitle} onChange={e=>setMilestoneTitle(e.target.value)} placeholder="Например, впервые улыбнулся"/></div><button className="dev-compose-add" onClick={addMilestone} disabled={!milestoneTitle.trim()} aria-label="Добавить достижение"><Plus size={20}/></button></section>
 {milestones.length?<section className="dev-timeline">{milestones.map(m=><article className="dev-timeline-item" key={m.id}><span className="dev-timeline-node"><Check size={13}/></span><div className="dev-timeline-card"><span>{new Date(m.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</span><b>{m.title}</b></div></article>)}</section>:<div className="dev-empty-milestones"><Sparkles size={22}/><b>Первая победа ещё впереди</b><span>Добавьте сюда улыбку, новый звук или любое важное открытие.</span></div>}
 <div className="dev-section-head dev-history-head"><div><span className="dev-overline">ДНЕВНИК ИЗМЕРЕНИЙ</span><h2>История наблюдений</h2></div></div>
 {growth.length?<section className="dev-history-list">{[...growth].sort((a,b)=>b.date.localeCompare(a.date)).map(g=><article className="dev-history-row" key={g.id}><div className="dev-history-date"><span>{new Date(g.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'2-digit'})}</span><small>{new Date(g.date+'T12:00:00').toLocaleDateString('ru-RU',{month:'short',year:'numeric'})}</small></div><div className="dev-history-data">{g.height&&<span><Ruler size={14}/>{g.height} см</span>}{g.weight&&<span><Weight size={14}/>{g.weight} кг</span>}{g.head&&<span><Activity size={14}/>{g.head} см</span>}{g.note&&<small>{g.note}</small>}</div><span className="dev-history-check"><Check size={14}/></span></article>)}</section>:<div className="dev-empty-history"><Activity size={22}/><b>История начнётся с первого измерения</b><span>Рост, вес и окружность головы можно добавлять отдельно.</span><button className="secondary-btn" onClick={()=>setShowGrowth(true)}>Добавить измерение <Plus size={15}/></button></div>}
 </div>}
 {tab==='Семья'&&<><section className="family-banner"><div className="family-avatars"><span>👩🏻</span><span>👨🏻</span><span>👶🏻</span></div><h2>Всё самое важное — вместе</h2><p>Делитесь заботой, записями и маленькими победами малыша.</p><button className="primary-btn" onClick={()=>setToast('Семейный доступ подключим следующим этапом')}>Пригласить близких <Plus size={16}/></button></section></>}
 {tab==='Воспоминания'&&<><div className="memory-banner"><span>♡</span><h2>Маленькие моменты<br/>на всю жизнь</h2><p>Сохраняйте улыбки, первые слова и важные события.</p></div><div className="empty-card compact"><Image/><b>Здесь будет ваша семейная история</b><small>Добавление фото подключим следующим этапом.</small></div></>}
 {adminOpen&&<div className="modal-backdrop" onClick={()=>setAdminOpen(false)}><div className="modal" style={{maxWidth:560,maxHeight:'88vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">ЦЕНТР УПРАВЛЕНИЯ</span><h2>Администрирование</h2><p>Аудитория, состояние Telegram и история уведомлений</p></div><button className="icon-btn" onClick={()=>setAdminOpen(false)}><X/></button></div>
<div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,margin:'12px 0 18px'}}>
 <div style={{padding:12,borderRadius:14,background:'var(--surface-soft,#f7f3fb)'}}><small>Привязано</small><b style={{display:'block',fontSize:24}}>{adminAccounts.length}</b><small>аккаунтов</small></div>
 <div style={{padding:12,borderRadius:14,background:'var(--surface-soft,#f7f3fb)'}}><small>Успешно</small><b style={{display:'block',fontSize:24}}>{adminHistory.filter(h=>h.status==='sent').length}</b><small>из последних 50</small></div>
 <div style={{padding:12,borderRadius:14,background:'var(--surface-soft,#f7f3fb)'}}><small>Ошибки</small><b style={{display:'block',fontSize:24}}>{adminHistory.filter(h=>h.status!=='sent').length}</b><small>из последних 50</small></div>
</div>
<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:10}}><b>Подключённые аккаунты</b><button className="secondary-btn" disabled={adminBusy} onClick={()=>void loadAdminNotifications()}>{adminBusy?'Обновляем…':'Обновить данные'}</button></div>
{adminAccounts.length?adminAccounts.map(a=><article key={a.telegram_user_id} className="dev-history-row" style={{marginBottom:8,alignItems:'center'}}><div className="dev-history-data"><b>{a.first_name||'Пользователь'} {a.username?'@'+a.username:''}</b><small>Telegram ID: {a.telegram_user_id}</small><small>Mommy user: {a.user_id}</small><small>Привязан: {a.linked_at?new Date(a.linked_at).toLocaleString('ru-RU'):'дата неизвестна'}</small></div><button type="button" className="secondary-btn" onClick={()=>setAdminTarget(a.telegram_user_id)}>Выбрать</button></article>):<div className="empty-card compact">Пока нет успешно привязанных аккаунтов. Попытки привязки сами по себе в этот список не попадают.</div>}<label className="care-comment-label">Telegram ID получателя<input className="care-wide-input" inputMode="numeric" value={adminTarget} onChange={e=>setAdminTarget(e.target.value.replace(/[^0-9]/g,''))} placeholder="Например, 123456789"/></label>{adminAccounts.length>0&&<div className="care-choice-grid">{adminAccounts.map(a=><button type="button" className={adminTarget===a.telegram_user_id?'care-choice selected':'care-choice'} key={a.telegram_user_id} onClick={()=>setAdminTarget(a.telegram_user_id)}>{a.first_name||'Пользователь'} {a.username?'@'+a.username:''} · {a.telegram_user_id}</button>)}</div>}<small>Важно: привязка Mommy и разрешение Telegram на сообщения — разные вещи. Получатель должен открыть @Maby_app и нажать Start; если бот заблокирован, Telegram отклонит отправку.</small><label className="care-comment-label">Текст сообщения<textarea rows={4} maxLength={4000} value={adminMessage} onChange={e=>setAdminMessage(e.target.value)} placeholder="Напишите уведомление…"/></label><small>{adminMessage.length}/4000 символов</small><button className="primary-btn full care-save" disabled={adminBusy||!adminTarget||!adminMessage.trim()} onClick={sendAdminTelegram}>{adminBusy?'Отправляем…':'Отправить уведомление'} <Send size={16}/></button><div style={{marginTop:10,padding:12,borderRadius:16,background:'var(--surface-soft,#f7f3fb)'}}><small>Рассылка всем привязанным аккаунтам: {adminAccounts.length}. Telegram может отклонить сообщения пользователям, которые не запускали бота или заблокировали его.</small>{!adminBroadcastConfirm?<button className="secondary-btn" style={{width:'100%',marginTop:10}} disabled={adminBusy||!adminAccounts.length||!adminMessage.trim()} onClick={()=>setAdminBroadcastConfirm(true)}>Отправить всем <Send size={16}/></button>:<><b style={{display:'block',marginTop:10}}>Подтвердите отправку сообщения всем {adminAccounts.length} пользователям.</b><div style={{display:'flex',gap:8,marginTop:10}}><button className="primary-btn" style={{flex:1}} disabled={adminBusy} onClick={sendAdminBroadcast}>{adminBusy?'Выполняется…':'Подтвердить рассылку'}</button><button className="secondary-btn" disabled={adminBusy} onClick={()=>setAdminBroadcastConfirm(false)}>Отмена</button></div></>}</div><div className="dev-section-head" style={{marginTop:22}}><div><span className="dev-overline">ИСТОРИЯ</span><h2>Последние отправки</h2></div><button className="secondary-btn" onClick={()=>void loadAdminNotifications()}>Обновить</button></div>{adminHistory.length?adminHistory.map(h=><article key={h.id} className="dev-history-row" style={{marginBottom:8}}><div className="dev-history-data"><b>{h.status==='sent'?'Отправлено':'Ошибка отправки'} · {h.telegram_user_id}</b><small>Получатель: {h.telegram_user_id} · Mommy: {h.target_user_id||'не сопоставлен'}</small><small style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{h.message}</small>{h.error&&<small style={{color:'#c45b68'}}>Причина: {h.error}</small>}<small>{new Date(h.created_at).toLocaleString('ru-RU')}</small></div><span className="dev-history-check">{h.status==='sent'?<Check size={14}/>:<X size={14}/>}</span></article>):<div className="empty-card compact">Пока отправок нет</div>}</div></div>} <footer className="footer-note">С любовью к самым маленьким <span>♡</span><small>{isSupabaseConfigured&&supabase?(cloudBusy?'Синхронизируем семейные данные…':'Облачная синхронизация активна'):'Локальное сохранение на этом устройстве'}</small></footer></div></main><nav className="mobile-nav" aria-label="Основная навигация">{nav.map(item=><button key={item.label} className={(item.label==='Ещё'?moreOpen:tab===item.label)?'mobile-nav-item active':'mobile-nav-item'} onClick={()=>item.label==='Ещё'?setMoreOpen(v=>!v):(setMoreOpen(false),setTab(item.label as Tab))}><item.icon size={20}/><span>{item.label}</span>{item.label==='Ещё'&&<i className="more-dot"/>}</button>)}</nav>{moreOpen&&<><button className="more-scrim" aria-label="Закрыть меню" onClick={()=>setMoreOpen(false)}/><div className="more-sheet"><div className="more-sheet-grip"/><div className="more-sheet-title">Ещё в Mommy <small>Всё важное — рядом</small></div><button onClick={()=>{setTab('Семья');setMoreOpen(false)}}><span className="more-sheet-icon lilac"><Users/></span><span><b>Семья</b><small>Близкие и совместная забота</small></span><ChevronRight/></button><button onClick={()=>{setTab('Воспоминания');setMoreOpen(false)}}><span className="more-sheet-icon peach"><Image/></span><span><b>Воспоминания</b><small>История маленьких моментов</small></span><ChevronRight/></button><button onClick={()=>{setProfileName(profile?.name||'');setBirthDate(profile?.birthDate||dateToday());setEditingProfile(true);setOnboardingStep('profile');setOnboarding(true);setMoreOpen(false)}}><span className="more-sheet-icon mint"><Settings/></span><span><b>Профиль малыша</b><small>Имя и дата рождения</small></span><ChevronRight/></button><button onClick={()=>{setAdminOpen(true);setMoreOpen(false);void loadAdminNotifications()}}><span className="more-sheet-icon lilac"><ShieldCheck/></span><span><b>Администрирование</b><small>Telegram-уведомления и журнал</small></span><ChevronRight/></button><button className="more-logout" onClick={async()=>{await supabase?.auth.signOut();setMoreOpen(false)}}><ShieldCheck/> Выйти из аккаунта</button></div></>}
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
