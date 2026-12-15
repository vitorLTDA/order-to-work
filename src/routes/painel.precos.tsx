import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/components/management/pricing";
import { demoQuery } from "@/services/demo";
import { meta, PageError } from "@/components/shared/helpers";
export const Route = createFileRoute("/painel/precos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoQuery),
  head: () => meta("Materiais e preços", "Configure metais, regras e preços de joias."),
  component: PricingPage,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
