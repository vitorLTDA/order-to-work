import {createFileRoute} from '@tanstack/react-router';
import {ContactPage} from '@/components/storefront/other-pages';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/contato')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Atendimento','Fale com nosso ateliê em São Paulo.'), component:ContactPage,errorComponent:PageError,notFoundComponent:PageError});
