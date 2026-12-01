'use client';
import { useEffect, useState, type ReactNode } from 'react';

// Do not mount upstream document editors until the existing Secret J session
// is verified. Account switches discard local UI state, not server records.
export function SecretJBoundary({children}:{children:ReactNode}) {
  const [ready,setReady]=useState(process.env.NEXT_PUBLIC_SECRETJ_DUCK !== 'true');
  useEffect(()=>{
    if(process.env.NEXT_PUBLIC_SECRETJ_DUCK !== 'true') return;
    let active=true;
    let account:string|null=null;
    const leave=()=>{if(!active)return;setReady(false);sessionStorage.removeItem('secretj_duck_handoff');sessionStorage.removeItem('secretj_duck_active_owner');location.replace('/duck.html');};
    const check=async()=>{
      try{
        const r=await fetch('/api/secretj-auth?action=session',{credentials:'same-origin',cache:'no-store'});
        const data=await r.json();
        if(!active)return;
        if(!r.ok||!data.user?.id||data.user.role!=='admin'||(account&&account!==data.user.id)){leave();return;}
        account=data.user.id;
        sessionStorage.setItem('secretj_duck_active_owner',account!);
        setReady(true);
      }catch{leave();}
    };
    const storage=(e:StorageEvent)=>{if(e.key==='sj-account-change')leave();};
    const visibility=()=>{if(!document.hidden)void check();};
    const pageshow=(e:PageTransitionEvent)=>{if(e.persisted)leave();};
    window.addEventListener('storage',storage);
    window.addEventListener('pageshow',pageshow);
    document.addEventListener('visibilitychange',visibility);
    void check();
    return()=>{active=false;window.removeEventListener('storage',storage);window.removeEventListener('pageshow',pageshow);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  return ready?children:<div role="status" className="p-8">Checking your Secret J session…</div>;
}
