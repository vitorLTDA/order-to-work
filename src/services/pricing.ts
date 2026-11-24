import type { PricingRule, Product, ProductVariant } from './types';
export const brl = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
export function calculatePrice(variant: ProductVariant, pricing: PricingRule, labor = pricing.labor, additional = pricing.additional, margin = pricing.margin, adjustment = pricing.adjustment) {
  const metal = variant.weight * (variant.material === 'Ouro' ? pricing.gold : pricing.silver) * pricing.factors[variant.purity] * (1 + pricing.loss / 100);
  const base = metal + labor + additional;
  return { metal, base, final: Math.max(0, Math.round((base * (1 + margin / 100) + adjustment) * 100) / 100) };
}
export function productPrice(product: Product, pricing: PricingRule, variant?: ProductVariant) {
  return product.type === 'fixed' ? product.fixedPrice : calculatePrice(variant ?? { material: 'Ouro', purity: '18K', size: '16', weight: product.weight }, pricing, product.labor, product.additional, product.margin, product.adjustment).final;
}
export const orderStatuses = ['Recebido', 'Em produção', 'Controle de qualidade', 'Pronto para entrega', 'Entregue', 'Cancelado'] as const;
export const taskStatuses = ['Aguardando', 'Atribuído', 'Em andamento', 'Qualidade', 'Concluído', 'Bloqueado'] as const;
