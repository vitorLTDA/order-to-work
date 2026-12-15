export type Role = "customer" | "manager" | "employee";
export type Metal = "Ouro" | "Prata";
export type Purity = "18K" | "14K" | "24K" | "925";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}
export interface Material {
  id: string;
  name: Metal;
  purities: Purity[];
}
export interface MetalRate {
  material: Metal;
  value: number;
  date: string;
  source: string;
}
export interface PricingRule {
  gold: number;
  silver: number;
  labor: number;
  additional: number;
  margin: number;
  loss: number;
  adjustment: number;
  factors: Record<string, number>;
}
export interface ProductVariant {
  material: Metal;
  purity: Purity;
  size: string;
  weight: number;
}
export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  image: string;
  weight: number;
  labor: number;
  additional: number;
  margin: number;
  adjustment: number;
  days: number;
  visible: boolean;
  sizes: string[];
  type: "material" | "fixed" | "custom";
  fixedPrice: number;
  variants: ProductVariant[];
  badge: string;
}
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}
export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  variant: ProductVariant;
  engraving: string;
  quantity: number;
  price: number;
}
export interface Payment {
  method: "PIX" | "Cartão de crédito" | "Na retirada";
  status: "Pendente" | "Pago";
  amount: number;
}
export type OrderStatus =
  | "Recebido"
  | "Em produção"
  | "Controle de qualidade"
  | "Pronto para entrega"
  | "Entregue"
  | "Cancelado";
export interface Order {
  id: string;
  customer: Customer;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  payment: Payment;
  date: string;
  due: string;
  delivery: string;
  history: { date: string; text: string }[];
}
export type TaskStatus =
  "Aguardando" | "Atribuído" | "Em andamento" | "Qualidade" | "Concluído" | "Bloqueado";
export interface ProductionTask {
  id: string;
  orderId: string;
  item: OrderItem;
  employeeId: string;
  status: TaskStatus;
  progress: number;
  due: string;
  priority: string;
  notes: string[];
  images: string[];
}
export interface Quotation {
  id: string;
  customer: Customer;
  category: string;
  material: Metal;
  purity: Purity;
  weight: number;
  size: string;
  description: string;
  images: string[];
  price: number;
  due: string;
  notes: string;
  status: "Solicitado" | "Enviado" | "Aceito" | "Rejeitado" | "Expirado";
  orderId: string;
}
export interface Notification {
  id: string;
  text: string;
  date: string;
  read: boolean;
}
export interface ShopSettings {
  name: string;
  email: string;
  phone: string;
  address: string;
  currency: string;
  days: number;
  pickup: boolean;
  delivery: boolean;
  pix: boolean;
  card: boolean;
  onPickup: boolean;
  logo: string;
  appearance: string;
}
export type CatalogProductType = "FIXED_PRICE" | "MATERIAL_BASED" | "CUSTOM_ORDER";
export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}
export interface StoreVariant {
  id: string;
  name: string;
  materialCode: string | null;
  materialName: string | null;
  materialLabel: string | null;
  purityCode: string | null;
  purityName: string | null;
  sizes: string[];
  weight: number | null;
  price: number | null;
  currency: string | null;
  priceOnRequest: boolean;
  priceUnavailable: boolean;
}
export interface StoreProduct {
  id: string;
  name: string;
  description: string;
  category: StoreCategory | null;
  productType: CatalogProductType;
  days: number | null;
  images: string[];
  variants: StoreVariant[];
  priceFrom: number | null;
  priceOnRequest: boolean;
  priceUnavailable: boolean;
}
export interface StorePagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
export interface StoreProductList {
  items: StoreProduct[];
  pagination: StorePagination;
}
export interface DemoState {
  products: Product[];
  orders: Order[];
  cart: OrderItem[];
  quotations: Quotation[];
  tasks: ProductionTask[];
  users: User[];
  customers: Customer[];
  rates: MetalRate[];
  pricing: PricingRule;
  notifications: Notification[];
  settings: ShopSettings;
  session: User | null;
}
