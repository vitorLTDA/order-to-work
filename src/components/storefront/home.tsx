import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import hero from "@/assets/hero.asset.json";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/components/shared/helpers";
import { catalogCategoriesQuery, catalogProductsQuery } from "@/services/catalog";
import { StoreShell } from "./shell";
import { ProductCard } from "./products";
export function HomePage() {
  const { data } = useDemo();
  const { data: productList } = useSuspenseQuery(
    catalogProductsQuery({ pageSize: 8, sort: "newest" }),
  );
  const { data: categories } = useSuspenseQuery(catalogCategoriesQuery());
  const products = productList.items;
  const featured = products.slice(0, 4);
  const latest = products.slice(4, 8);
  const collections = categories.slice(0, 3).map((category) => ({
    category,
    image: products.find((product) => product.category?.id === category.id)?.images[0] ?? hero.url,
  }));
  return (
    <StoreShell>
      <section className="home-hero">
        <img
          className="hero-image"
          src={hero.url}
          alt="Joias autorais em ouro sobre seda e pedra natural"
        />
        <div className="hero-copy">
          <span className="eyebrow">O EXTRAORDINÁRIO ESTÁ NOS DETALHES</span>
          <h1>
            {data.settings.name}
            <span>
              Joias para a<br />
              sua história.
            </span>
          </h1>
          <p>
            O brilho dos encontros. A beleza dos recomeços.
            <br />
            Peças feitas à mão para eternizar o que importa.
          </p>
          <Button variant="luxury" asChild>
            <Link to="/joias" search={{}}>
              Explore nossas joias <ArrowRight />
            </Link>
          </Button>
          <span className="hero-footnote">AUTORAL. ATEMPORAL. ESSENCIALMENTE VOCÊS.</span>
        </div>
        <div className="hero-caption">
          <span>COLEÇÃO FORMA</span>
          <span>Ouro que ganha novas formas.</span>
        </div>
        <div className="hero-pagination">
          <span className="selected" />
          <span />
          <span />
        </div>
      </section>
      <section className="store-section featured">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ESCOLHAS QUE ENCANTAM</span>
            <h2>Pequenos tesouros. Grandes histórias.</h2>
          </div>
          <Link to="/joias" search={{}} className="text-link">
            Ver todas as joias <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="product-grid">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
      {collections.length > 0 && (
        <section className="store-section collections-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">UM UNIVERSO DE POSSIBILIDADES</span>
              <h2>Encontre a sua essência.</h2>
            </div>
            <Link to="/colecoes" className="text-link">
              Nossas coleções <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="collection-grid">
            {collections.map(({ category, image }) => (
              <Link
                key={category.id}
                to="/joias"
                search={{ category: category.slug }}
                className="collection-tile"
              >
                <img src={image} alt={category.name} />
                <div>
                  <span>COLEÇÃO</span>
                  <h3>{category.name}</h3>
                  <ArrowUpRight />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="custom-band">
        <Sparkles strokeWidth={1} />
        <span className="eyebrow">TÃO ÚNICA QUANTO VOCÊS</span>
        <h2>
          Algumas histórias merecem
          <br />
          uma joia só delas.
        </h2>
        <p>Transformamos suas ideias em peças com significado.</p>
        <Button variant="editorial" asChild>
          <Link to="/personalizada">
            Crie sua joia <ArrowRight />
          </Link>
        </Button>
      </section>
      <section className="store-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NOVOS CAPÍTULOS</span>
            <h2>Acabaram de chegar.</h2>
          </div>
        </div>
        <div className="product-grid">
          {latest.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </StoreShell>
  );
}
