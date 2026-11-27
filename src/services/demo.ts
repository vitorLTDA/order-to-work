import { queryOptions } from '@tanstack/react-query';
import { seed } from './seed';
import type { DemoState, Order, OrderItem, OrderStatus, ProductionTask, Quotation, User } from './types';
let state: DemoState = structuredClone(seed);
const key = 'aure-demo-v1';
export interface DemoService { read(): Promise<DemoState>; update(change: (draft: DemoState) => void): Promise<DemoState>; checkout(order: Omit<Order, 'id' | 'history'>): Promise<Order>; setOrderStatus(id:string,status:OrderStatus):Promise<void>; updateTask(id:string,patch:Partial<ProductionTask>):Promise<void> }
function save() { if(typeof window !== 'undefined') { try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* In-memory demo remains usable when storage is full. */ } } }
const notify = (draft:DemoState,text:string)=>draft.notifications.unshift({id:crypto.randomUUID(),text,date:new Date().toISOString(),read:false});
function isDemoState(value: unknown): value is DemoState {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return ['products','orders','cart','quotations','tasks','users','customers','rates','notifications'].every(k => Array.isArray(record[k])) && typeof record['pricing'] === 'object' && record['pricing'] !== null && typeof record['settings'] === 'object' && record['settings'] !== null;
}
export function hydrateDemo() { try { const raw=localStorage.getItem(key); if(raw) { const parsed:unknown=JSON.parse(raw); if(isDemoState(parsed)) state=parsed; } } catch { state=structuredClone(seed); } }
export const apiBaseUrl = import.meta.env['VITE_API_URL'] ?? 'http://localhost:3000/api/v1';
export const demoService:DemoService = {
  async read(){ return structuredClone(state); },
  async update(change){ const next=structuredClone(state); change(next); state=next; save(); return structuredClone(state); },
  async checkout(input){ const order:Order={...structuredClone(input),id:'AU-'+Date.now().toString().slice(-6),history:[{date:new Date().toISOString(),text:'Pedido recebido'}]}; await this.update(d=>{d.orders.unshift(order);d.cart=[];if(!d.customers.some(c=>c.email===order.customer.email))d.customers.push(order.customer);d.tasks.push(...order.items.map((item,i)=>({id:'PR-'+Date.now()+'-'+i,orderId:order.id,item,employeeId:'',status:'Aguardando' as const,progress:0,due:order.due,priority:'Normal',notes:[],images:[]})));notify(d,'Novo pedido '+order.id+' recebido.');}); return order; },
  async setOrderStatus(id,status){await this.update(d=>{const o=d.orders.find(x=>x.id===id);if(o){o.status=status;o.history.push({date:new Date().toISOString(),text:status});notify(d,'Pedido '+id+': '+status);}});},
  async updateTask(id,patch){await this.update(d=>{const t=d.tasks.find(x=>x.id===id);if(!t)return;Object.assign(t,patch);const o=d.orders.find(x=>x.id===t.orderId);if(!o)return;const siblings=d.tasks.filter(x=>x.orderId===o.id);const status:OrderStatus=siblings.every(x=>x.status==='Concluído')?'Pronto para entrega':siblings.every(x=>x.status==='Qualidade'||x.status==='Concluído')?'Controle de qualidade':siblings.some(x=>x.status==='Em andamento')?'Em produção':o.status;if(status!==o.status){o.status=status;o.history.push({date:new Date().toISOString(),text:status});notify(d,'Pedido '+o.id+': '+status);}});}
};
export const demoQuery = queryOptions({queryKey:['demo'],queryFn:()=>demoService.read(),staleTime:Infinity});
export async function addToCart(item:OrderItem) {return demoService.update(d=>{const existing=d.cart.find(x=>x.productId===item.productId&&JSON.stringify(x.variant)===JSON.stringify(item.variant)&&x.engraving===item.engraving);if(existing)existing.quantity+=item.quantity;else d.cart.push(item);});}
export async function acceptQuotation(q:Quotation) {if(q.orderId)return;const item:OrderItem={id:crypto.randomUUID(),productId:'custom',name:'Joia personalizada · '+q.category,image:q.images[0]??seed.products[0]?.image??'',variant:{material:q.material,purity:q.purity,size:q.size,weight:q.weight},engraving:q.description,quantity:1,price:q.price};const order=await demoService.checkout({customer:q.customer,items:[item],total:q.price,status:'Recebido',payment:{method:'PIX',status:'Pendente',amount:q.price},date:new Date().toISOString(),due:q.due,delivery:'Retirada na loja'});await demoService.update(d=>{const quotation=d.quotations.find(x=>x.id===q.id);if(quotation){quotation.status='Aceito';quotation.orderId=order.id;}});}
export async function signIn(user:User){return demoService.update(d=>{d.session=user;});}
