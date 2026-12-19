import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
export type Workspace={familyId:string;childId:string|null}
export async function ensureWorkspace(user:User):Promise<Workspace>{
 if(!supabase)throw new Error('Облачное подключение не настроено')
 const displayName=(user.user_metadata?.display_name as string|undefined)||user.email?.split('@')[0]||'Пользователь'
 const p=await supabase.from('profiles').upsert({id:user.id,display_name:displayName},{onConflict:'id'});if(p.error)throw p.error
 let {data:membership,error:mErr}=await supabase.from('family_members').select('family_id,role').eq('user_id',user.id).limit(1).maybeSingle()
 if(mErr)throw mErr
 let familyId=membership?.family_id as string|undefined
 if(!familyId){
  const f=await supabase.from('families').insert({created_by:user.id,name:'Моя семья'}).select('id').single();if(f.error)throw f.error
  familyId=f.data.id
  const m=await supabase.from('family_members').insert({family_id:familyId,user_id:user.id,role:'parent'});if(m.error)throw m.error
 }
 const {data:children,error:cErr}=await supabase.from('children').select('id').eq('family_id',familyId).order('created_at',{ascending:true}).limit(1)
 if(cErr)throw cErr
 if(!familyId)throw new Error('Не удалось создать семейное пространство')\n return {familyId,childId:children?.[0]?.id||null}
}
