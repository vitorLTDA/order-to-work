import {createFileRoute} from '@tanstack/react-router';
import {SettingsPage} from '@/components/management/pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/painel/configuracoes')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Configurações','Configure a loja e suas preferências.'), component:SettingsPage,errorComponent:PageError,notFoundComponent:PageError});
