import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, ShieldCheck, Hammer, ChevronRight, Check } from "lucide-react";
import { toast } from "sonner";
import ring from "@/assets/ring.asset.json";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/shared/helpers";
import { catalogProductQuery, catalogProductsQuery } from "@/services/catalog";
import { addToCart } from "@/services/demo";
import { brl } from "@/services/pricing";
import type { Purity, StoreVariant } from "@/services/types";
import { StoreShell } from "./shell";
import { ProductCard } from "./products";
function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}
function materialMetal(variant: StoreVariant | undefined) {
  return variant?.materialCode === "SILVER" ? ("Prata" as const) : ("Ouro" as const);
}
export function ProductPage({ id }: { id: string }) {
  const { data: product } = useSuspenseQuery(catalogProductQuery(id));
  const { data: productList } = useSuspenseQuery(catalogProductsQuery({ pageSize: 100 }));
  const queryClient = useQueryClient();
  const materialOptions = Array.from(
    new Map(
      product.variants
        .filter((variant) => variant.materialCode)
        .map((variant) => [
          variant.materialCode as string,
          variant.materialLabel ?? variant.materialName ?? (variant.materialCode as string),
        ]),
    ).entries(),
  ).map(([code, label]) => ({ code, label }));
  const [materialCode, setMaterialCode] = useState(materialOptions[0]?.code ?? "");
  const purityOptions = uniqueStrings(
    product.variants
      .filter((variant) => variant.materialCode === materialCode)
      .map((variant) => variant.purityCode),
  );
  const [purityCode, setPurityCode] = useState(purityOptions[0] ?? "");
  const sizeOptions = uniqueStrings(
    product.variants
      .filter(
        (variant) => variant.materialCode === materialCode && variant.purityCode === purityCode,
      )
      .flatMap((variant) => variant.sizes),
  );
  const [size, setSize] = useState(sizeOptions[0] ?? "");
  const [qty, setQty] = useState(1);
  const [engraving, setEngraving] = useState("");
  const [image, setImage] = useState("");
  const matchingVariants = product.variants.filter(
    (variant) => variant.materialCode === materialCode && variant.purityCode === purityCode,
  );
  const selectedVariant =
    matchingVariants.find((variant) => variant.sizes.includes(size)) ??
    matchingVariants[0] ??
    product.variants[0];
  const images = product.images.length > 0 ? product.images : [ring.url];
  const price = selectedVariant?.price ?? null;
  const canAdd = selectedVariant !== undefined && price !== null;
  const requestQuote = selectedVariant?.priceOnRequest ?? product.priceOnRequest;
  const related = productList.items
    .filter((item) => item.id !== product.id && item.category?.id === product.category?.id)
    .slice(0, 4);
  const suggestions =
    related.length > 0
      ? related
      : productList.items.filter((item) => item.id !== product.id).slice(0, 4);
  const add = useMutation({
    mutationFn: addToCart,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["demo"] });
      toast.success("Sua joia foi adicionada à sacola.");
    },
  });
  const pickMaterial = (code: string) => {
    const nextPurity =
      uniqueStrings(
        product.variants
          .filter((variant) => variant.materialCode === code)
          .map((variant) => variant.purityCode),
      )[0] ?? "";
    const nextSize =
      uniqueStrings(
        product.variants
          .filter((variant) => variant.materialCode === code && variant.purityCode === nextPurity)
          .flatMap((variant) => variant.sizes),
      )[0] ?? "";
    setMaterialCode(code);
    setPurityCode(nextPurity);
    setSize(nextSize);
  };
  const pickPurity = (code: string) => {
    const nextSize =
      uniqueStrings(
        product.variants
          .filter((variant) => variant.materialCode === materialCode && variant.purityCode === code)
          .flatMap((variant) => variant.sizes),
      )[0] ?? "";
    setPurityCode(code);
    setSize(nextSize);
  };
  const addToBag = () => {
    if (!selectedVariant || price === null) return;
    add.mutate({
      id: crypto.randomUUID(),
      productId: product.id,
      name: product.name,
      image: image || (images[0] ?? ring.url),
      variant: {
        material: materialMetal(selectedVariant),
        purity: (selectedVariant.purityCode ?? "18K") as Purity,
        size,
        weight: selectedVariant.weight ?? 0,
      },
      engraving,
      quantity: qty,
      price,
    });
  };
  const sizeLabel =
    product.category?.slug.includes("anel") || product.category?.name.toLowerCase().includes("anel")
      ? "Tamanho do aro"
      : "Tamanho";
  const weightLabel = selectedVariant?.weight != null ? `${selectedVariant.weight}g` : "—";
  return (
    <StoreShell>
      <div className="breadcrumbs">
        <Link to="/">Início</Link>
        <ChevronRight size={13} />
        <Link to="/joias" search={{}}>
          Joias
        </Link>
        <ChevronRight size={13} />
        <span>{product.name}</span>
      </div>
      <section className="product-detail store-section">
        <div>
          <div className="detail-photo">
            <img src={image || (images[0] ?? ring.url)} alt={product.name} />
          </div>
          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.slice(0, 4).map((url, index) => (
                <Button
                  key={url + index}
                  variant="ghost"
                  onClick={() => setImage(url)}
                  aria-label={"Ver imagem " + (index + 1)}
                >
                  <img src={url} alt={"Detalhe " + (index + 1)} />
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-info">
          {product.category && (
            <span className="eyebrow">{product.category.name.toUpperCase()}</span>
          )}
          <h1>{product.name}</h1>
          <p className="detail-description">{product.description}</p>
          <p className="detail-price">
            {price !== null ? (
              <>
                {brl(price)}
                <small>ou 6x de {brl(price / 6)} sem juros</small>
              </>
            ) : requestQuote ? (
              "Sob consulta"
            ) : (
              "Indisponível"
            )}
          </p>
          <div className="detail-fields">
            {materialOptions.length > 0 && (
              <Field label="Material">
                <div className="flex gap-2">
                  {materialOptions.map((option) => (
                    <Button
                      key={option.code}
                      variant={materialCode === option.code ? "default" : "outline"}
                      onClick={() => pickMaterial(option.code)}
                    >
                      <span
                        className={"metal-swatch " + (option.code === "SILVER" ? "silver" : "")}
                      />
                      {option.label}
                      {materialCode === option.code && <Check size={12} />}
                    </Button>
                  ))}
                </div>
              </Field>
            )}
            <div className="form-grid">
              {purityOptions.length > 0 && (
                <Field label="Pureza">
                  <select value={purityCode} onChange={(e) => pickPurity(e.target.value)}>
                    {purityOptions.map((purity) => (
                      <option key={purity}>{purity}</option>
                    ))}
                  </select>
                </Field>
              )}
              {sizeOptions.length > 0 && (
                <Field label={sizeLabel}>
                  <select
                    value={sizeOptions.includes(size) ? size : sizeOptions[0]}
                    onChange={(e) => setSize(e.target.value)}
                  >
                    {sizeOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
            <Field label="Gravação personalizada (opcional)">
              <input
                placeholder="Uma data, um nome, um significado…"
                maxLength={24}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value)}
              />
            </Field>
          </div>
          <div className="add-cart-row">
            <div className="quantity-control">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Diminuir quantidade"
                onClick={() => setQty(Math.max(1, qty - 1))}
              >
                <Minus />
              </Button>
              <span>{qty}</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Aumentar quantidade"
                onClick={() => setQty(qty + 1)}
              >
                <Plus />
              </Button>
            </div>
            {canAdd ? (
              <Button variant="luxury" disabled={add.isPending} onClick={addToBag}>
                <ShoppingBag />
                Adicionar à sacola
              </Button>
            ) : requestQuote ? (
              <Button variant="luxury" asChild>
                <Link to="/personalizada">Solicitar orçamento</Link>
              </Button>
            ) : (
              <Button variant="luxury" disabled>
                Indisponível
              </Button>
            )}
          </div>
          <div className="detail-perks">
            <span>
              <Hammer />
              Feita para você em até {product.days ?? 10} dias úteis
            </span>
            <span>
              <ShieldCheck />
              Certificado de autenticidade e garantia
            </span>
          </div>
          <details open>
            <summary>Detalhes da joia</summary>
            <p>
              {selectedVariant?.materialLabel ?? "—"} {selectedVariant?.purityCode ?? ""} · Peso
              estimado: {weightLabel}
              <br />
              Acabamento polido · Produção artesanal brasileira
              <br />O peso final pode variar levemente durante a produção.
            </p>
          </details>
          <details>
            <summary>Entrega e cuidados</summary>
            <p>
              Enviamos sua joia em uma embalagem especial. Evite produtos químicos e limpe com uma
              flanela macia.
            </p>
          </details>
        </div>
      </section>
      <section className="store-section">
        <div className="section-heading">
          <h2>Também pode ser sua história.</h2>
        </div>
        <div className="product-grid">
          {suggestions.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </StoreShell>
  );
}
