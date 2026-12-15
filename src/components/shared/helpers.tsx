import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { logout } from '@/services/auth';
import { demoQuery, demoService } from '@/services/demo';
import type { DemoState } from '@/services/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { ReactNode } from 'react';
export function useDemo(){const {data}=useSuspenseQuery(demoQuery);const qc=useQueryClient();const mutation=useMutation({mutationFn:(fn:(d:DemoState)=>void)=>demoService.update(fn),onSuccess:()=>qc.invalidateQueries({queryKey:['demo']}),onError:()=>toast.error('Não foi possível salvar. Tente novamente.')});return {data,update:mutation.mutateAsync,pending:mutation.isPending,refresh:()=>qc.invalidateQueries({queryKey:['demo']})};}
export function useSignOut(){const {update}=useDemo();const navigate=useNavigate();return async()=>{await logout();await update(d=>{d.session=null;});void navigate({to:'/acesso'});};}
export function Modal({title,open,onClose,children}:{title:string;open:boolean;onClose:()=>void;children:ReactNode}) {return <Dialog open={open} onOpenChange={v=>{if(!v)onClose();}}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>{title}</DialogTitle><DialogDescription className="sr-only">{title}</DialogDescription>{children}</DialogContent></Dialog>;}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}
export function Empty({title='Nenhum resultado encontrado',children}:{title?:string;children?:ReactNode}){return <div className="empty-state"><h3>{title}</h3>{children}</div>;}
export function Status({value}:{value:string}) {return <span className={'status '+(['Pago','Concluído','Entregue','Pronto para entrega','Aceito'].includes(value)?'status-success':['Pendente','Recebido','Aguardando','Solicitado'].includes(value)?'status-pending':value==='Bloqueado'||value==='Cancelado'?'status-danger':'status-active')}>{value}</span>;}
export function PageError(){return <div className="empty-state"><h2>Não foi possível carregar esta página.</h2><Button onClick={()=>window.location.reload()}>Tentar novamente</Button></div>;}
export function meta(title:string,description:string){return {meta:[{title:title+' | Auré'},{name:'description',content:description},{property:'og:title',content:title+' | Auré'},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
export async function filePreviews(files:FileList|null){if(!files)return [];return Promise.all(Array.from(files).filter(f=>f.type.startsWith('image/')&&f.size<=5_000_000).map(file=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file);})));}
