import {createFileRoute} from '@tanstack/react-router';
import {AboutPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
import hero from '@/assets/hero.asset.json';
export const Route=createFileRoute('/sobre')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>({meta:[...meta('Nossa essência','Conheça a tradição e o cuidado de nosso ateliê.').meta,{property:'og:image',content:hero.url},{name:'twitter:image',content:hero.url}]}), component:AboutPage,errorComponent:PageError,notFoundComponent:PageError});
