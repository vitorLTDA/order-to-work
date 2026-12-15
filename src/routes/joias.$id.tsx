import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ProductPage } from "@/components/storefront/detail";
import { ApiError } from "@/services/api";
import { catalogProductQuery, catalogProductsQuery } from "@/services/catalog";
import { meta, PageError } from "@/components/shared/helpers";
export const Route = createFileRoute("/joias/$id")({
  loader: async ({ context, params }) => {
    try {
      const [product] = await Promise.all([
        context.queryClient.ensureQueryData(catalogProductQuery(params.id)),
        context.queryClient.ensureQueryData(catalogProductsQuery({ pageSize: 100 })),
      ]);
      return product;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound();
      throw error;
    }
  },
  head: () => meta("Sua joia", "Personalize sua joia em ouro ou prata."),
  component: Page,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
function Page() {
  const { id } = Route.useParams();
  return <ProductPage key={id} id={id} />;
}
function NotFound() {
  return (
    <div className="empty-state">
      <h3>Esta joia não está disponível</h3>
      <Link to="/joias" search={{}}>
        Ver joias
      </Link>
    </div>
  );
}
