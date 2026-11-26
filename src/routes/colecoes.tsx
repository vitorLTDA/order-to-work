import {createFileRoute} from '@tanstack/react-router';
import {CollectionsPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/colecoes')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Coleções','Essência, Forma e Eternos: descubra nossas coleções.'), component:CollectionsPage,errorComponent:PageError,notFoundComponent:PageError});
