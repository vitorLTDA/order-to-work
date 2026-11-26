import {createFileRoute} from '@tanstack/react-router';
import {QuotationsPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/orcamentos')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Orçamentos','Gerencie solicitações de joias personalizadas.'), component:QuotationsPage,errorComponent:PageError,notFoundComponent:PageError});
