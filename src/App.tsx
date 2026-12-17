import { useMemo, useState } from 'react'
import {
  Activity, Baby, Bell, CalendarDays, Check, ChevronDown, ChevronRight, CirclePlus,
  Clock3, Droplets, Heart, Home, Image, Menu, Moon, Plus, Ruler, Settings,
  ShieldCheck, Smile, Sparkles, Thermometer, Users, Weight, X
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type Tab = 'Главная' | 'Уход' | 'Развитие' | 'Семья' | 'Воспоминания'
type LogKind = 'Кормление' | 'Сон' | 'Подгузник' | 'Температура'
type Log = { id: number; kind: LogKind; time: string; detail: string }

const initialLogs: Log[] = [
  { id: 1, kind: 'Кормление', time: '12:30', detail: 'Грудное вскармливание · 15 мин' },
  { id: 2, kind: 'Подгузник', time: '11:45', detail: 'Смена подгузника' },
  { id: 3, kind: 'Сон', time: '10:20', detail: 'Дневной сон · 1 ч 20 мин' },
]
const nav: { label: Tab; icon: typeof Home }[] = [
  { label: 'Главная', icon: Home }, { label: 'Уход', icon: Heart },
  { label: 'Развитие', icon: Activity }, { label: 'Семья', icon: Users },
  { label: 'Воспоминания', icon: Image },
]
const careItems = [
  { title: 'Кормление', sub: 'Учёт кормлений, смеси и ГВ', icon: Droplets, tint: 'peach' },
  { title: 'Сон', sub: 'Режим сна и дневные сны', icon: Moon, tint: 'lilac' },
  { title: 'Подгузники', sub: 'Смена и напоминания', icon: Baby, tint: 'mint' },
  { title: 'Купание', sub: 'Время, заметки и средства', icon: Droplets, tint: 'blue' },
  { title: 'Температура', sub: 'Контроль и история', icon: Thermometer, tint: 'rose' },
  { title: 'Лекарства', sub: 'Приём и напоминания', icon: ShieldCheck, tint: 'rose' },
]
const milestones = [
  { title: 'Первая улыбка', age: '1 месяц', done: true, icon: Smile },
  { title: 'Первый зуб', age: '6 месяцев', done: true, icon: Baby },
  { title: 'Первое слово', age: 'Ожидаем', done: false, icon: Sparkles },
  { title: 'Первые шаги', age: 'Ожидаем', done: false, icon: Activity },
]

function App() {
  const [tab, setTab] = useState<Tab>('Главная')
  const [logs, setLogs] = useState<Log[]>(initialLogs)
  const [modal, setModal] = useState<LogKind | null>(null)
  const [note, setNote] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [toast, setToast] = useState('')
  const age = useMemo(() => {
    const birth = new Date('2026-04-17T00:00:00')
    const now = new Date()
    const months = Math.max(0, (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth())
    return months === 0 ? 'меньше месяца' : `${months} ${months === 1 ? 'месяц' : months < 5 ? 'месяца' : 'месяцев'}`
  }, [])

  const addLog = () => {
    if (!modal) return
    const now = new Date()
    const time = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    setLogs([{ id: Date.now(), kind: modal, time, detail: note.trim() || modal }, ...logs])
    setNote('')
    setModal(null)
    setToast('Запись добавлена')
    window.setTimeout(() => setToast(''), 2200)
  }

  const pageTitle = tab === 'Главная' ? 'Привет, мама!' : tab
  return (
    <div className="app-shell">
      <aside className="desktop-rail">
        <div className="brand"><div className="brand-mark"><Baby size={28}/></div><span>mommy</span></div>
        <div className="rail-child"><div className="avatar">👶</div><div><b>Малыш</b><small>{age}</small></div><ChevronDown size={16}/></div>
        <nav>{nav.map(item => <button key={item.label} className={tab === item.label ? 'nav-item active' : 'nav-item'} onClick={() => setTab(item.label)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>
        <div className="rail-bottom"><div className="tip-card"><Sparkles size={18}/><b>Маленькие шаги — большие открытия</b><small>Сохраняйте самые важные моменты детства.</small></div><button className="nav-item"><Settings size={19}/> Настройки</button></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark"><Baby size={23}/></div><b>mommy</b></div><div className="crumb"><span>Моя семья</span><ChevronRight size={14}/><b>{pageTitle}</b></div><button className="icon-btn notification" aria-label="Уведомления"><Bell size={20}/><i/></button></header>
        <div className="content">
          <div className="welcome-row"><div><p className="eyebrow">ЧЕТВЕРГ, 17 ДЕКАБРЯ</p><h1>{pageTitle} <span>♡</span></h1><p className="muted">Каждый день рядом с вашим малышом — особенный.</p></div><div className="welcome-sticker">🌼</div></div>

          {tab === 'Главная' && <>
            <section className="hero-card"><div className="hero-copy"><span className="soft-label">ВАШЕ САМОЕ ВАЖНОЕ</span><h2>Растём вместе,<br/>день за днём</h2><p>Все маленькие победы и забота о малыше — в одном месте.</p><button className="primary-btn" onClick={() => setTab('Уход')}>К дневнику ухода <ChevronRight size={16}/></button></div><div className="hero-art"><div className="sun"/><div className="baby-emoji">👶🏻</div><span className="sparkle s1">✦</span><span className="sparkle s2">♡</span></div></section>
            <div className="section-heading"><div><h2>Сегодня у малыша</h2><p>Самое важное за день</p></div><button className="text-link" onClick={() => setTab('Уход')}>Весь дневник <ChevronRight size={15}/></button></div>
            <section className="stats-grid">
              <button className="stat-card lilac" onClick={() => setModal('Сон')}><span className="stat-icon"><Moon/></span><small>Сон сегодня</small><strong>11 ч 20 мин</strong><em>2 дневных сна</em></button>
              <button className="stat-card peach" onClick={() => setModal('Кормление')}><span className="stat-icon"><Droplets/></span><small>Кормление</small><strong>5 раз</strong><em>Последнее в 12:30</em></button>
              <button className="stat-card mint" onClick={() => setModal('Подгузник')}><span className="stat-icon"><Baby/></span><small>Подгузники</small><strong>4 раза</strong><em>Сегодня</em></button>
              <button className="stat-card blue" onClick={() => setTab('Развитие')}><span className="stat-icon"><Weight/></span><small>Рост и вес</small><strong>72 см · 8,9 кг</strong><em>+0,6 кг за месяц</em></button>
            </section>
            <div className="section-heading"><div><h2>Последние события</h2><p>История заботы о малыше</p></div><button className="text-link" onClick={() => setShowAll(!showAll)}>{showAll ? 'Свернуть' : 'Все записи'} <ChevronRight size={15}/></button></div>
            <section className="activity-card">{(showAll ? logs : logs.slice(0, 3)).map(log => <div className="activity-row" key={log.id}><div className={`activity-icon ${log.kind === 'Сон' ? 'lilac' : log.kind === 'Кормление' ? 'peach' : 'mint'}`}>{log.kind === 'Сон' ? <Moon/> : log.kind === 'Кормление' ? <Droplets/> : <Baby/>}</div><div className="activity-text"><b>{log.kind}</b><small>{log.detail}</small></div><time>{log.time}</time></div>)}</section>
            <div className="quick-actions"><button onClick={() => setModal('Кормление')}><Plus size={17}/> Добавить кормление</button><button onClick={() => setModal('Сон')}><Plus size={17}/> Записать сон</button><button onClick={() => setModal('Подгузник')}><Plus size={17}/> Смена подгузника</button></div>
          </>}

          {tab === 'Уход' && <><div className="section-heading"><div><h2>Забота каждый день</h2><p>Ведите историю ухода за малышом</p></div></div><div className="care-list">{careItems.map((item, i) => <button className="care-row" key={item.title} onClick={() => item.title !== 'Купание' && item.title !== 'Лекарства' && item.title !== 'Температура' ? setModal(item.title as LogKind) : setToast('Раздел скоро появится')}><div className={`care-icon ${item.tint}`}><item.icon/></div><div><b>{item.title}</b><small>{item.sub}</small></div><ChevronRight size={18}/></button>)}</div><div className="section-heading"><div><h2>История сегодня</h2><p>Записи по времени</p></div></div><section className="activity-card">{logs.map(log => <div className="activity-row" key={log.id}><div className="activity-icon peach"><Clock3/></div><div className="activity-text"><b>{log.kind}</b><small>{log.detail}</small></div><time>{log.time}</time></div>)}</section></>}

          {tab === 'Развитие' && <><section className="growth-card"><div><span className="soft-label">ПОСЛЕДНИЕ ИЗМЕРЕНИЯ</span><h2>Растём каждый день</h2><p className="muted">Следите за изменениями и сохраняйте историю.</p></div><div className="growth-numbers"><div><Ruler/><b>72 см</b><small>Рост</small></div><div><Weight/><b>8,9 кг</b><small>Вес</small></div></div><div className="chart"><svg viewBox="0 0 520 110" role="img" aria-label="График роста"><path d="M5 88 C80 70 95 78 150 56 S240 62 285 38 S380 42 430 17 S480 20 515 5" fill="none" stroke="#a77fc2" strokeWidth="3" strokeLinecap="round"/><path d="M5 88 C80 70 95 78 150 56 S240 62 285 38 S380 42 430 17 S480 20 515 5 L515 110 L5 110Z" fill="#eadcf2" opacity=".45"/></svg></div></section><div className="section-heading"><div><h2>Важные достижения</h2><p>Каждый новый навык — маленькое чудо</p></div></div><div className="milestone-list">{milestones.map(m => <div className="milestone" key={m.title}><div className="milestone-icon"><m.icon/></div><div><b>{m.title}</b><small>{m.age}</small></div><span className={m.done ? 'done' : 'pending'}>{m.done ? <Check size={15}/> : '○'}</span></div>)}</div></>}

          {tab === 'Семья' && <><section className="family-banner"><div className="family-avatars"><span>👩🏻</span><span>👨🏻</span><span>👶🏻</span></div><h2>Всё самое важное — вместе</h2><p>Делитесь заботой, записями и маленькими победами малыша.</p><button className="primary-btn" onClick={() => setToast('Приглашения в семью скоро появятся')}>Пригласить близких <Plus size={16}/></button></section><div className="section-heading"><div><h2>Наша семья</h2><p>Участники семейного пространства</p></div></div><div className="family-list"><div className="family-member"><span>👩🏻</span><div><b>Мама</b><small>Администратор</small></div><span className="member-status">Вы</span></div><div className="family-member"><span>👨🏻</span><div><b>Папа</b><small>Семейный доступ</small></div><span className="member-status">Активен</span></div></div><div className="section-heading"><div><h2>Общие дела</h2><p>Задачи для всей семьи</p></div></div><div className="empty-card"><CalendarDays/><b>Пока нет общих задач</b><small>Добавляйте напоминания, чтобы ничего не забыть.</small><button className="secondary-btn" onClick={() => setToast('Задачи скоро появятся')}>Добавить задачу <Plus size={15}/></button></div></>}

          {tab === 'Воспоминания' && <><div className="memory-banner"><span>♡</span><h2>Маленькие моменты<br/>на всю жизнь</h2><p>Сохраняйте улыбки, первые слова и важные события.</p></div><div className="section-heading"><div><h2>Ваша история</h2><p>Особенные моменты взросления</p></div><button className="round-add" onClick={() => setToast('Добавление фото подключим следующим этапом')}><Plus/></button></div><div className="memory-list"><div className="memory-item"><div className="memory-photo photo-one">🌼</div><div><b>Первый семейный день</b><small>Сегодня · Самое начало нашей истории</small></div></div><div className="memory-item"><div className="memory-photo photo-two">🧸</div><div><b>Любимая игрушка</b><small>Недавно · Маленькая радость</small></div></div></div><div className="empty-card compact"><Image/><b>Здесь будет ваша семейная история</b><small>Добавляйте фотографии и заметки, чтобы сохранить моменты.</small></div></>}
          <footer className="footer-note">С любовью к самым маленьким <span>♡</span> <small>{isSupabaseConfigured && supabase ? 'Подключение к облаку настроено' : 'Демонстрационный режим'}</small></footer>
        </div>
      </main>

      <nav className="mobile-nav">{nav.map(item => <button key={item.label} className={tab === item.label ? 'mobile-nav-item active' : 'mobile-nav-item'} onClick={() => setTab(item.label)}><item.icon size={20}/><span>{item.label === 'Воспоминания' ? 'Фото' : item.label}</span></button>)}</nav>

      {modal && <div className="modal-backdrop" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">ДНЕВНИК МАЛЫША</span><h2>Добавить: {modal.toLowerCase()}</h2></div><button className="icon-btn" onClick={() => setModal(null)}><X/></button></div><label htmlFor="log-note">Заметка</label><textarea id="log-note" value={note} onChange={e => setNote(e.target.value)} placeholder="Например, 15 минут..." rows={3}/><button className="primary-btn full" onClick={addLog}>Сохранить запись <Check size={17}/></button></div></div>}
      {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    </div>
  )
}
export default App
