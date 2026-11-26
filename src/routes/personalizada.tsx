import {createFileRoute} from '@tanstack/react-router';
import {CustomPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/personalizada')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Joia personalizada','Uma criação feita para a sua história.'), component:CustomPage,errorComponent:PageError,notFoundComponent:PageError});
