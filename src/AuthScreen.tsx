import { useState, type FormEvent } from 'react'
import { Heart, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { supabase } from './lib/supabase'

type Props={onSignedIn:()=>void}
export default function AuthScreen({onSignedIn}:Props){
 const [mode,setMode]=useState<'login'|'signup'|'reset'>('login')
 const [email,setEmail]=useState('')
 const [password,setPassword]=useState('')
 const [name,setName]=useState('')
 const [showPassword,setShowPassword]=useState(false)
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const [error,setError]=useState('')
 const submit=async(e:FormEvent)=>{
  e.preventDefault();setBusy(true);setError('');setMessage('')
  if(!supabase){setError('Облачное подключение пока не настроено. Обновите приложение чуть позже.');setBusy(false);return}
  try{
   if(mode==='signup'){
    if(password.length<8){setError('Пароль должен содержать не менее 8 символов');return}
    const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{display_name:name.trim()},emailRedirectTo:window.location.origin+'/Mommy/'}})
    if(error)throw error
    if(data.session)onSignedIn();else setMessage('Проверьте почту и подтвердите регистрацию. Затем вернитесь сюда и войдите.')
   }else if(mode==='login'){
    const {error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password})
    if(error)throw error
    onSignedIn()
   }else{
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:window.location.origin+'/Mommy/'})
    if(error)throw error
    setMessage('Если аккаунт с таким адресом существует, письмо для восстановления уже отправлено.')
   }
  }catch(err){setError(err instanceof Error?err.message:'Не удалось выполнить запрос. Попробуйте ещё раз.')}
  finally{setBusy(false)}
 }
 return <main className="auth-screen"><div className="auth-card"><div className="auth-brand"><span><Heart fill="currentColor"/></span><b>mommy</b></div><div className="auth-heading"><span className="soft-label">ВАША СЕМЕЙНАЯ ИСТОРИЯ</span><h1>{mode==='login'?'С возвращением':mode==='signup'?'Создаём ваш аккаунт':'Восстановление пароля'}</h1><p>{mode==='login'?'Войдите, чтобы продолжить заботиться о самом важном.':mode==='signup'?'Создайте аккаунт, чтобы сохранять записи и делиться ими с близкими.':'Укажите почту — отправим ссылку для восстановления доступа.'}</p></div><form onSubmit={submit}>
 {mode==='signup'&&<label className="auth-field">Ваше имя<input value={name} onChange={e=>setName(e.target.value)} placeholder="Как к вам обращаться" maxLength={60} required/></label>}
 <label className="auth-field"><span>Электронная почта</span><span className="auth-input"><Mail size={18}/><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" required/></span></label>
 {mode!=='reset'&&<label className="auth-field"><span>Пароль</span><span className="auth-input"><Lock size={18}/><input type={showPassword?'text':'password'} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Не менее 8 символов" minLength={8} required/><button type="button" className="auth-eye" onClick={()=>setShowPassword(!showPassword)} aria-label="Показать пароль">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>}
 {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
 <button className="mr-submit auth-submit" disabled={busy} type="submit">{busy?'Подождите…':mode==='login'?'Войти':mode==='signup'?'Создать аккаунт':'Отправить ссылку'} <ArrowRight size={18}/></button>
 </form><div className="auth-links">{mode==='login'&&<button onClick={()=>setMode('reset')}>Забыли пароль?</button>}<button onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('');setMessage('')}}>{mode==='signup'?'Уже есть аккаунт? Войти':mode==='login'?'Создать аккаунт':'Вернуться ко входу'}</button></div><small className="auth-privacy">Ваши семейные данные доступны только участникам вашей семьи.</small></div></main>
}
