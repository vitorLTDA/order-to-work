import {createFileRoute} from '@tanstack/react-router';
import {OrdersPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/pedidos')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Pedidos','Gerencie pedidos e pagamentos demonstrativos.'), component:OrdersPage,errorComponent:PageError,notFoundComponent:PageError});
