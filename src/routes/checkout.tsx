import {createFileRoute} from '@tanstack/react-router';
import {CheckoutPage} from '@/components/storefront/cart-checkout';
import {demoQuery} from '@/services/demo';
import {meta,PageError} from '@/components/shared/helpers';
export const Route=createFileRoute('/checkout')({ loader:({context})=>context.queryClient.ensureQueryData(demoQuery), head:()=>meta('Finalizar pedido','Confirme seu pedido de joias.'), component:CheckoutPage,errorComponent:PageError,notFoundComponent:PageError});
