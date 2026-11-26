import {createFileRoute} from '@tanstack/react-router';
import {AccountPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/conta')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Minha conta','Acompanhe seus pedidos e joias personalizadas.'), component:AccountPage,errorComponent:PageError,notFoundComponent:PageError});
