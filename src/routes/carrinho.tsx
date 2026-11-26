import {createFileRoute} from '@tanstack/react-router';
import {CartPage} from '@/components/storefront/cart-checkout';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/carrinho')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Minha sacola','Suas escolhas especiais em um só lugar.'), component:CartPage,errorComponent:PageError,notFoundComponent:PageError});
