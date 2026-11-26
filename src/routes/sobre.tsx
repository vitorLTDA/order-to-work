import {createFileRoute} from '@tanstack/react-router';
import {AboutPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/sobre')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Nossa essência','Conheça a tradição e o cuidado de nosso ateliê.'), component:AboutPage,errorComponent:PageError,notFoundComponent:PageError});
