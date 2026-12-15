import { Link } from "@tanstack/react-router";
import { Heart, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import ring from "@/assets/ring.asset.json";
import { Button } from "@/components/ui/button";
import { brl } from "@/services/pricing";
import type { StoreProduct } from "@/services/types";
export function ProductCard({ product }: { product: StoreProduct }) {
  const [liked, setLiked] = useState(false);
  const image = product.images[0] ?? ring.url;
  const priced = product.variants.find((v) => v.price !== null) ?? product.variants[0];
  const meta = [product.category?.name, priced?.materialLabel, priced?.purityCode]
    .filter(Boolean)
    .join(" · ");
  return (
    <article className="product-card">
      <div className="product-photo">
        <Link to="/joias/$id" params={{ id: product.id }}>
          <img src={image} alt={product.name} loading="lazy" />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="favorite"
          aria-label={liked ? "Remover dos favoritos" : "Salvar " + product.name}
          onClick={() => setLiked(!liked)}
        >
          <Heart size={18} fill={liked ? "currentColor" : "none"} strokeWidth={1.3} />
        </Button>
        <Link to="/joias/$id" params={{ id: product.id }} className="product-discover">
          Descobrir joia <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="product-meta">
        {meta && <span>{meta}</span>}
        <Link to="/joias/$id" params={{ id: product.id }}>
          <h3>{product.name}</h3>
        </Link>
        {product.priceFrom !== null ? (
          <p>
            {brl(product.priceFrom)}
            <small>ou 6x de {brl(product.priceFrom / 6)}</small>
          </p>
        ) : (
          <p>{product.priceOnRequest ? "Sob consulta" : "Indisponível"}</p>
        )}
      </div>
    </article>
  );
}
