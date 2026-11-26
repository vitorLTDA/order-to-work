import {createFileRoute} from '@tanstack/react-router';
import {ProductsPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/produtos')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Produtos','Gerencie o catálogo de joias.'), component:ProductsPage,errorComponent:PageError,notFoundComponent:PageError});
