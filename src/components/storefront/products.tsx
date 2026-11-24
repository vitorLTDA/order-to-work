import { Link } from '@tanstack/react-router';
import { Heart, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { brl, productPrice } from '@/services/pricing';
import type { Product, PricingRule } from '@/services/types';
export function ProductCard({product,pricing}:{product:Product;pricing:PricingRule}){const [liked,setLiked]=useState(false);return <article className="product-card"><div className="product-photo"><Link to="/joias/$id" params={{id:product.id}}><img src={product.image} alt={product.name} loading="lazy"/></Link>{product.badge&&<span className="product-badge">{product.badge}</span>}<Button variant="ghost" size="icon" className="favorite" aria-label={liked?'Remover dos favoritos':'Salvar '+product.name} onClick={()=>setLiked(!liked)}><Heart size={18} fill={liked?'currentColor':'none'} strokeWidth={1.3}/></Button><Link to="/joias/$id" params={{id:product.id}} className="product-discover">Descobrir joia <ArrowUpRight size={15}/></Link></div><div className="product-meta"><span>{product.category} · Ouro 18K</span><Link to="/joias/$id" params={{id:product.id}}><h3>{product.name}</h3></Link><p>{brl(productPrice(product,pricing))}<small>ou 6x de {brl(productPrice(product,pricing)/6)}</small></p></div></article>;}
