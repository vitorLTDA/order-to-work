import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/storefront/home';
import { demoQuery } from '@/services/demo';
import { meta, PageError } from '@/components/shared/helpers';
import hero from '@/assets/hero.asset.json';
export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(demoQuery),
  head: () => ({ meta: [...meta('Auré Joalheria', 'Joias autorais em ouro, feitas à mão para eternizar sua história.').meta, {property:'og:image',content:hero.url},{name:'twitter:image',content:hero.url}] }),
  component: HomePage,
  errorComponent: PageError,
  notFoundComponent: PageError,
});
