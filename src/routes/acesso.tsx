import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/management/login";
import { demoQuery } from "@/services/demo";
import { meta, PageError } from "@/components/shared/helpers";
export const Route = createFileRoute("/acesso")({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoQuery),
  head: () => meta("Entrar", "Acesse sua conta."),
  component: LoginPage,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
