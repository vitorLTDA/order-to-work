import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/storefront/catalog";
import { catalogProductsQuery, catalogSearchToQuery, type CatalogSearch } from "@/services/catalog";
import { meta, PageError } from "@/components/shared/helpers";
export const Route = createFileRoute("/joias/")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
    ...(typeof search["sort"] === "string" ? { sort: search["sort"] } : {}),
    ...(typeof search["material"] === "string" ? { material: search["material"] } : {}),
    ...(typeof search["purity"] === "string" ? { purity: search["purity"] } : {}),
    ...(Number(search["max"]) ? { max: Number(search["max"]) } : {}),
    ...(search["available"] === true || search["available"] === "true" ? { available: true } : {}),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(catalogProductsQuery(catalogSearchToQuery(deps))),
  head: () => meta("Joias", "Descubra anéis, colares, brincos e pulseiras autorais."),
  component: Page,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
function Page() {
  return <CatalogPage search={Route.useSearch()} />;
}
