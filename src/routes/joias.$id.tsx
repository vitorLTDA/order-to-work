import {createFileRoute} from '@tanstack/react-router';
import {ProductPage} from '@/components/storefront/detail';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/joias/$id')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Sua joia','Personalize sua joia em ouro ou prata.'), component:Page,errorComponent:PageError,notFoundComponent:PageError});
function Page(){return <ProductPage id={Route.useParams().id}/>;}
