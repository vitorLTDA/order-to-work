import {createFileRoute} from '@tanstack/react-router';
import {ProductionPage} from '@/components/management/production';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/producao')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Produção','Organize as tarefas do ateliê.'), component:ProductionPage,errorComponent:PageError,notFoundComponent:PageError});
