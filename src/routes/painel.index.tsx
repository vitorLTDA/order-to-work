import {createFileRoute} from '@tanstack/react-router';
import {Overview} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Visão geral','Acompanhe pedidos, vendas e produção da joalheria.'), component:Overview,errorComponent:PageError,notFoundComponent:PageError});
