import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { demoService, hydrateDemo } from '@/services/demo';
export function DemoProvider({children}:{children:ReactNode}) {
  const qc=useQueryClient();
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    let active=true;
    hydrateDemo();
    void demoService.read().then(data=>{if(active){qc.setQueryData(['demo'],data);setReady(true);}});
    return ()=>{active=false;};
  },[qc]);
  if(!ready)return <div className="demo-loading" role="status" aria-label="Carregando loja"><span/></div>;
  return children;
}
