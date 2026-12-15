import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/shared/helpers";
import {
  catalogCategoriesQuery,
  catalogProductsQuery,
  catalogSearchToQuery,
  filterCatalogProducts,
  type CatalogSearch,
} from "@/services/catalog";
import { StoreShell } from "./shell";
import { ProductCard } from "./products";
export function CatalogPage({ search }: { search: CatalogSearch }) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(false);
  const productsQuery = useSuspenseQuery(catalogProductsQuery(catalogSearchToQuery(search)));
  const categoriesQuery = useSuspenseQuery(catalogCategoriesQuery());
  const categories = categoriesQuery.data;
  const products = filterCatalogProducts(productsQuery.data.items, search);
  const activeCategory = categories.find((category) => category.slug === search.category);
  const change = (patch: Partial<CatalogSearch>) =>
    void navigate({ to: "/joias", search: { ...search, ...patch } });
  return (
    <StoreShell>
      <section className="catalog-intro">
        <span className="eyebrow">FEITAS PARA ACOMPANHAR VOCÊ</span>
        <h1>{activeCategory?.name ?? "Nossas joias"}</h1>
        <p>Descubra a beleza de levar um significado em cada detalhe.</p>
      </section>
      <section className="store-section catalog">
        <div className="catalog-toolbar">
          <div className="category-tabs">
            {
              <Button
                variant="ghost"
                className={!search.category ? "active-category" : ""}
                onClick={() => change({ category: "" })}
              >
                Todas
              </Button>
            }
            {categories.map((category) => (
              <Button
                key={category.id}
                variant="ghost"
                className={search.category === category.slug ? "active-category" : ""}
                onClick={() => change({ category: category.slug })}
              >
                {category.name}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => setFilters(!filters)}>
              <SlidersHorizontal />
              Filtros
            </Button>
            <select
              aria-label="Ordenar joias"
              value={search.sort ?? ""}
              onChange={(e) => change({ sort: e.target.value })}
            >
              <option value="">Mais relevantes</option>
              <option value="price-asc">Menor preço</option>
              <option value="price-desc">Maior preço</option>
              <option value="name">Nome</option>
            </select>
          </div>
        </div>
        {filters && (
          <div className="filter-panel">
            <input
              aria-label="Buscar produtos"
              placeholder="Buscar joia"
              value={search.q ?? ""}
              onChange={(e) => change({ q: e.target.value })}
            />
            <select
              aria-label="Material"
              value={search.material ?? ""}
              onChange={(e) => change({ material: e.target.value, purity: "" })}
            >
              <option value="">Todos os materiais</option>
              <option>Ouro</option>
              <option>Prata</option>
            </select>
            <select
              aria-label="Pureza"
              value={search.purity ?? ""}
              onChange={(e) => change({ purity: e.target.value })}
            >
              <option value="">Todas as purezas</option>
              {["18K", "14K", "24K", "925"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Preço máximo (R$)"
              aria-label="Preço máximo"
              value={search.max ?? ""}
              onChange={(e) => change({ max: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={search.available ?? false}
                onChange={(e) => change({ available: e.target.checked })}
              />
              Até 10 dias
            </label>
            <Button variant="ghost" onClick={() => void navigate({ to: "/joias", search: {} })}>
              <X />
              Limpar
            </Button>
          </div>
        )}
        <p className="result-count">
          {products.length} joias {search.q && "para “" + search.q + "”"}
        </p>
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {products.length === 0 && (
          <Empty>
            <Button onClick={() => void navigate({ to: "/joias", search: {} })}>
              Limpar filtros
            </Button>
          </Empty>
        )}
      </section>
    </StoreShell>
  );
}
