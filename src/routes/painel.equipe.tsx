import {createFileRoute} from '@tanstack/react-router';
import {TeamPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/equipe')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Equipe','Gerencie a equipe e suas tarefas.'), component:TeamPage,errorComponent:PageError,notFoundComponent:PageError});
