import React,{useEffect,useState} from 'react';
import {supabase} from './backend.js';

export default function ModerationPanel({onClose}){
  const [items,setItems]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(''),[notes,setNotes]=useState({});
  async function load(){
    setError('');
    try{const {data}=await supabase.auth.getSession();const response=await fetch('/api/moderation?all=1',{headers:{Authorization:`Bearer ${data.session?.access_token||''}`}});const result=await response.json();if(!response.ok)throw new Error(result.error||'Elanlar yüklənmədi.');setItems(result.items||[])}
    catch(loadError){setError(loadError.message||'Elanlar yüklənmədi.')}
  }
  useEffect(()=>{load()},[]);
  async function remove(item){if(!confirm('Elanı moderator kimi silmək istəyirsiniz?'))return;setBusy(item.id);setError('');try{const {data}=await supabase.auth.getSession();const response=await fetch('/api/moderation',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:`Bearer ${data.session?.access_token||''}`},body:JSON.stringify({id:item.id})});const result=await response.json();if(!response.ok)throw Error(result.error||'Elan silinmədi.');setItems(current=>current.filter(row=>row.id!==item.id))}catch(error){setError(error.message||'Elan silinmədi.')}finally{setBusy('')}}
  async function decide(item,status){
    if(status==='rejected'&&!notes[item.id]?.trim()){setError('Rədd edəndə düzəldilməli hissəni yazın.');return}
    setBusy(item.id);setError('');
    try{const {data}=await supabase.auth.getSession();const response=await fetch('/api/moderation',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${data.session?.access_token||''}`},body:JSON.stringify({id:item.id,status,note:notes[item.id]||''})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Qərar saxlanmadı.');setItems(current=>current.map(row=>row.id===item.id?{...row,status,review_note:status==='rejected'?notes[item.id]:null}:row))}
    catch(actionError){setError(actionError.message||'Qərar saxlanmadı.')}
    finally{setBusy('')}
  }
  return <div className="overlay top-overlay" onClick={onClose}><article className="dialog studio" role="dialog" aria-modal="true" aria-labelledby="moderation-title" onClick={event=>event.stopPropagation()}><button className="close" onClick={onClose} aria-label="Bağla">×</button><h2 id="moderation-title">Elan moderasiyası</h2><p className="muted">Gözləyən elanları yoxlayın. Təsdiqdən sonra elan dərhal ümumi kataloqda görünür.</p>{error&&<p className="auth-error" role="alert">{error}</p>}{!error&&!items.length&&<p>Hazırda yoxlama gözləyən elan yoxdur.</p>}{items.map(item=><section className="review" key={item.id}><b>{item.title}</b><p>{item.status==='pending'?'Yoxlama gözləyir':item.status==='approved'?'Təsdiqlənib':'Rədd edilib'}</p><p>{item.region} · {item.type} · {item.basePrice} ₼ / gecə · {item.guests} qonaq</p><p>{item.description}</p><p className="muted">Göndərilib {new Date(item.created_at).toLocaleString('az-AZ')} · Sahib ID {item.owner_id}</p>{item.images?.[0]&&<img src={item.images[0]} alt={`${item.title} üçün əsas foto`} style={{width:'min(100%,360px)',borderRadius:12,aspectRatio:'16/10',objectFit:'cover'}}/>}<div className="form-row">{item.status==='pending'&&<><button type="button" className="primary" disabled={busy===item.id} onClick={()=>decide(item,'approved')}>Təsdiqlə</button><button type="button" className="secondary" disabled={busy===item.id} onClick={()=>decide(item,'rejected')}>Düzəliş üçün qaytar</button></>}<button type="button" className="danger-button" disabled={busy===item.id} onClick={()=>remove(item)}>Elanı sil</button></div><label>Rədd səbəbi<textarea maxLength={1000} value={notes[item.id]||''} onChange={event=>setNotes(current=>({...current,[item.id]:event.target.value}))} placeholder="Düzəldilməli hissəni qısa yazın"/></label></section>)}</article></div>;
}
