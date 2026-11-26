import {createFileRoute} from '@tanstack/react-router';
import {CustomersPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/clientes')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Clientes','Consulte os clientes da joalheria.'), component:CustomersPage,errorComponent:PageError,notFoundComponent:PageError});
