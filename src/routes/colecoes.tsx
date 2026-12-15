import { createFileRoute } from "@tanstack/react-router";
import { CollectionsPage } from "@/components/storefront/other-pages";
import { catalogCategoriesQuery, catalogProductsQuery } from "@/services/catalog";
import { meta, PageError } from "@/components/shared/helpers";
export const Route = createFileRoute("/colecoes")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(catalogCategoriesQuery()),
      context.queryClient.ensureQueryData(catalogProductsQuery({ pageSize: 100 })),
    ]),
  head: () => meta("Coleções", "Descubra nossas coleções em ouro e prata."),
  component: CollectionsPage,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
