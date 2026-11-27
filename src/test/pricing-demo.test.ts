import { beforeEach, describe, expect, it } from 'vitest';
import { seed } from '@/services/seed';
import { calculatePrice } from '@/services/pricing';
import { demoService, hydrateDemo } from '@/services/demo';
import type { OrderItem } from '@/services/types';
const variant = { material: 'Ouro' as const, purity: '18K' as const, size: '16', weight: 5 };
describe('Jewelry rules', () => {
  beforeEach(() => { localStorage.setItem('aure-demo-v1', JSON.stringify(seed)); hydrateDemo(); });
  it('calculates 5g of 18K gold at R$600/g with R$150 labor, R$50 additional and 20% margin as R$2940', () => {
    const result = calculatePrice(variant, seed.pricing, 150, 50, 20);
    expect(result.metal).toBe(2250);
    expect(result.base).toBe(2450);
    expect(result.final).toBe(2940);
  });
  it('keeps confirmed prices unchanged after updating the reference price', async () => {
    const before = await demoService.read();
    await demoService.update(d => { d.pricing.gold = 700; });
    const after = await demoService.read();
    expect(after.orders[0]?.total).toBe(before.orders[0]?.total);
    expect(calculatePrice(variant, after.pricing).final).toBe(3390);
  });
  it('generates one production task per ordered item and clears the cart', async () => {
    const source = seed.orders[0]?.items[0];
    if (!source) throw new Error('Missing fixture');
    const second: OrderItem = {...source, id:'second',name:'Second jewelry'};
    await demoService.update(d => {d.cart=[source,second];});
    const order = await demoService.checkout({customer:seed.customers[0] ?? {id:'c',name:'Customer',email:'test@example.com',phone:'',address:''},items:[source,second],total:2940,status:'Recebido',payment:{method:'PIX',status:'Pendente',amount:2940},date:'2026-11-24',due:'2026-12-04',delivery:'Retirada na loja'});
    const after = await demoService.read();
    expect(after.tasks.filter(t=>t.orderId===order.id)).toHaveLength(2);
    expect(after.cart).toHaveLength(0);
    expect(after.orders.some(o=>o.id===order.id)).toBe(true);
  });
  it('updates customer order tracking when all production tasks finish', async () => {
    const task=seed.tasks[0];
    if(!task)throw new Error('Missing fixture');
    await demoService.updateTask(task.id,{status:'Concluído',progress:100});
    expect((await demoService.read()).orders.find(o=>o.id===task.orderId)?.status).toBe('Pronto para entrega');
  });
});