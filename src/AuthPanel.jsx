import React,{useState} from 'react';
import {newId} from './demoStore.js';
import {profileFromUser,supabase} from './backend.js';

export default function ProfilePanel({profiles,onChoose,onClose,onExit,backendEnabled}){
  const [mode,setMode]=useState('register'),[role,setRole]=useState('guest'),[name,setName]=useState(''),[phone,setPhone]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[chosen,setChosen]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[needsConfirmation,setNeedsConfirmation]=useState(false);
  async function submit(event){
    event.preventDefault();setError('');
    if(backendEnabled){
      setBusy(true);
      try{
        if(mode==='register'){
          if(!name.trim()||!email.trim()||password.length<8||(role==='host'&&phone.replace(/\D/g,'').length<9)){setError('Adı, e-poçtu, ən az 8 simvolluq şifrəni və ev sahibi üçün telefonu yoxlayın.');return}
          const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim(),phone:phone.trim(),role},emailRedirectTo:window.location.origin}});
          if(authError)throw authError;
          if(!data.session){setNeedsConfirmation(true);setMode('login');setError('Hesab yaradıldı. Elan vermək üçün e-poçtdakı təsdiq linkini açın, sonra daxil olun.');return}
          onChoose({...profileFromUser(data.user),backend:true},true);
        }else{
          const {data,error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
          if(authError)throw authError;
          onChoose({...profileFromUser(data.user),backend:true},true);
        }
      }catch(authError){
        const message=authError.message||'Hesaba daxil olmaq alınmadı.';
        if(/email not confirmed|email.*confirm|not verified/i.test(message)){setNeedsConfirmation(true);setError('E-poçt təsdiqlənməyib. Məktubdakı linki açın və ya yenisini göndərin.')}
        else setError(message);
      }finally{setBusy(false)}
      return;
    }
    if(mode==='choose'){const profile=profiles.find(item=>item.id===chosen);if(profile)onChoose(profile);return}
    if(!name.trim()||phone.replace(/\D/g,'').length<9){setError('Adınızı və telefon nömrənizi yoxlayın.');return}
    onChoose({id:newId(),name:name.trim(),phone:phone.trim(),role},true);
  }
  async function resend(){
    setBusy(true);setError('');
    try{const {error:authError}=await supabase.auth.resend({type:'signup',email:email.trim(),options:{emailRedirectTo:window.location.origin}});if(authError)throw authError;setError('Təsdiq məktubu yenidən göndərildi. Gəlməsə, spam qovluğunu yoxlayın.')}
    catch(authError){setError(authError.message||'Təsdiq məktubu göndərilmədi.')}
    finally{setBusy(false)}
  }
  return <div className="overlay top-overlay" onClick={onClose}><article className="dialog auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={event=>event.stopPropagation()}>
    <button className="close" onClick={onClose} aria-label="Bağla">×</button><div className="auth-brand"><span className="logo">Q</span><span>QonaqOl<span className="green">.az</span></span></div>
    <div className="auth-heading"><span className="eyebrow">QonaqOl hesabı</span><h2 id="auth-title">{mode==='register'?'Hesab yaradın':mode==='choose'?'Profilinizi seçin':'Hesaba daxil olun'}</h2><p>{mode==='register'?'Qonaq və ya ev sahibi olaraq qeydiyyatdan keçin.':mode==='choose'?'Bu brauzerdə yaratdığınız profili seçin.':'E-poçt və şifrənizlə davam edin.'}</p></div>
    <div className="auth-tabs" role="tablist" aria-label="Hesab əməliyyatı"><button type="button" role="tab" aria-selected={mode==='register'} className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('')}}>Qeydiyyat</button><button type="button" role="tab" aria-selected={mode===(backendEnabled?'login':'choose')} className={mode===(backendEnabled?'login':'choose')?'active':''} onClick={()=>{setMode(backendEnabled?'login':'choose');setError('')}}>{backendEnabled?'Giriş':'Profil seç'}</button></div>
    <form className="studio-form auth-form" onSubmit={submit}>
      {mode==='register'&&<><fieldset className="role-picker"><legend>Hesab növü</legend><button type="button" className={role==='guest'?'role-choice selected':''} aria-pressed={role==='guest'} onClick={()=>setRole('guest')}><span className="role-icon">⌂</span><span><b>Qonaq</b><small>İstirahət evi tapın</small></span></button><button type="button" className={role==='host'?'role-choice selected':''} aria-pressed={role==='host'} onClick={()=>setRole('host')}><span className="role-icon">⌂</span><span><b>Ev sahibi</b><small>Evinizi elan edin</small></span></button></fieldset><label>Ad və soyad<input required autoComplete="name" value={name} onChange={event=>setName(event.target.value)} placeholder="Adınızı daxil edin"/></label>{role==='host'&&<label>Telefon nömrəsi<input required type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+994 50 123 45 67"/></label>}</>}
      {mode!=='choose'&&<><label>E-poçt<input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="ad@example.com"/></label><label>Şifrə<input required type="password" minLength={8} autoComplete={mode==='register'?'new-password':'current-password'} value={password} onChange={event=>setPassword(event.target.value)} placeholder="Ən az 8 simvol"/></label></>}
      {mode==='choose'&&<label>Bu cihazdakı profil<select required value={chosen} onChange={event=>setChosen(event.target.value)}><option value="">Profil seçin</option>{profiles.map(profile=><option key={profile.id} value={profile.id}>{profile.name} · {profile.role==='host'?'Ev sahibi':'Qonaq'}</option>)}</select></label>}
      {error&&<p className="auth-error" role="status">{error}</p>}
      <button disabled={busy} className="primary auth-submit">{busy?'Gözləyin…':mode==='register'?'Hesab yarat':mode==='choose'?'Profilə keç':'Daxil ol'}</button>
      {backendEnabled&&needsConfirmation&&mode==='login'&&<button type="button" disabled={busy||!email.trim()} className="secondary auth-submit" onClick={resend}>Təsdiq linkini yenidən göndər</button>}
    </form>
    <p className="auth-demo-note">{backendEnabled?'Elan göndərmək üçün təsdiqlənmiş e-poçtla giriş tələb olunur.':"Nümayiş rejimi aktivdir. Real hesablar üçün Supabase inteqrasiyası konfiqurasiya edilməlidir."}</p>{onExit&&<button className="auth-exit" onClick={onExit}>Hesabdan çıx</button>}
  </article></div>;
}
