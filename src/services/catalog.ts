import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "./api";
import type {
  CatalogProductType,
  StoreCategory,
  StoreProduct,
  StoreProductList,
  StoreVariant,
} from "./types";

export interface CatalogSearch {
  q?: string;
  category?: string;
  sort?: string;
  material?: string;
  purity?: string;
  max?: number;
  available?: boolean;
}

export type CatalogSort =
  "newest" | "oldest" | "name_asc" | "name_desc" | "price_asc" | "price_desc";

export interface CatalogQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categorySlug?: string;
  materialCode?: string;
  sort?: CatalogSort;
}

interface ApiPrice {
  currency: string;
  amount: string;
}

interface ApiVariant {
  id: string;
  name: string;
  material: { id: string; code: string; name: string } | null;
  purity: { id: string; code: string; name: string; factor: string } | null;
  availableSizes: string[];
  estimatedWeightGrams: string | null;
  price: ApiPrice | null;
  priceOnRequest: boolean;
  priceUnavailable: boolean;
}

interface ApiProduct {
  id: string;
  name: string;
  description: string | null;
  category: { id: string; name: string; slug: string } | null;
  productType: CatalogProductType;
  estimatedProductionDays: number | null;
  images: Array<{ id: string; url: string; altText: string | null; sortOrder: number }>;
  variants: ApiVariant[];
}

interface ApiProductList {
  items: ApiProduct[];
  pagination: StoreProductList["pagination"];
}

interface ApiProductEnvelope {
  product: ApiProduct;
}

interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

interface ApiCategoryEnvelope {
  items: ApiCategory[];
}

const MATERIAL_LABELS: Record<string, string> = {
  GOLD: "Ouro",
  SILVER: "Prata",
};

function parseDecimal(value: string | null): number | null {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toStoreCategory(category: {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}): StoreCategory {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? null,
  };
}

export function toStoreVariant(variant: ApiVariant): StoreVariant {
  const price = variant.price ? parseDecimal(variant.price.amount) : null;

  return {
    id: variant.id,
    name: variant.name,
    materialCode: variant.material?.code ?? null,
    materialName: variant.material?.name ?? null,
    materialLabel: variant.material
      ? (MATERIAL_LABELS[variant.material.code] ?? variant.material.name)
      : null,
    purityCode: variant.purity?.code ?? null,
    purityName: variant.purity?.name ?? null,
    sizes: variant.availableSizes,
    weight: parseDecimal(variant.estimatedWeightGrams),
    price,
    currency: variant.price?.currency ?? null,
    priceOnRequest: variant.priceOnRequest,
    priceUnavailable: variant.priceUnavailable,
  };
}

export function toStoreProduct(product: ApiProduct): StoreProduct {
  const variants = product.variants.map(toStoreVariant);
  const prices = variants.flatMap((variant) => (variant.price === null ? [] : [variant.price]));
  const priceFrom = prices.length > 0 ? Math.min(...prices) : null;

  return {
    id: product.id,
    name: product.name,
    description: product.description ?? "",
    category: product.category ? toStoreCategory(product.category) : null,
    productType: product.productType,
    days: product.estimatedProductionDays,
    images: [...product.images]
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map((image) => image.url),
    variants,
    priceFrom,
    priceOnRequest:
      priceFrom === null &&
      variants.length > 0 &&
      variants.every((variant) => variant.priceOnRequest),
    priceUnavailable:
      priceFrom === null &&
      variants.length > 0 &&
      variants.every((variant) => variant.priceUnavailable),
  };
}

export function catalogSortToApi(value: string | undefined): CatalogSort {
  switch (value) {
    case "price_asc":
    case "price-asc":
      return "price_asc";
    case "price_desc":
    case "price-desc":
      return "price_desc";
    case "name_asc":
    case "name":
      return "name_asc";
    case "name_desc":
      return "name_desc";
    case "oldest":
      return "oldest";
    default:
      return "newest";
  }
}

export function materialCodeFromValue(value: string | undefined): string | undefined {
  const normalized = value?.trim().toUpperCase();
  if (!normalized) return undefined;
  if (normalized === "OURO" || normalized === "GOLD") return "GOLD";
  if (normalized === "PRATA" || normalized === "SILVER") return "SILVER";
  return normalized;
}

export function normalizeCatalogQuery(query: CatalogQuery = {}): Required<CatalogQuery> {
  return {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 100,
    search: query.search?.trim() ?? "",
    categorySlug: query.categorySlug ?? "",
    materialCode: query.materialCode ?? "",
    sort: query.sort ?? "newest",
  };
}

export function catalogSearchToQuery(search: CatalogSearch): CatalogQuery {
  const query: CatalogQuery = { sort: catalogSortToApi(search.sort) };
  if (search.q !== undefined) query.search = search.q;
  if (search.category !== undefined) query.categorySlug = search.category;

  const materialCode = materialCodeFromValue(search.material);
  if (materialCode !== undefined) query.materialCode = materialCode;

  return normalizeCatalogQuery(query);
}

function queryString(query: CatalogQuery): string {
  const params = new URLSearchParams();
  const normalized = normalizeCatalogQuery(query);

  params.set("page", String(normalized.page));
  params.set("pageSize", String(normalized.pageSize));
  params.set("sort", normalized.sort);
  if (normalized.search) params.set("search", normalized.search);
  if (normalized.categorySlug) params.set("categorySlug", normalized.categorySlug);
  if (normalized.materialCode) params.set("materialCode", normalized.materialCode);

  return params.toString();
}

export async function fetchProducts(query: CatalogQuery = {}): Promise<StoreProductList> {
  const result = await apiRequest<ApiProductList>(`/store/products?${queryString(query)}`);

  return {
    items: result.items.map(toStoreProduct),
    pagination: result.pagination,
  };
}

export async function fetchProduct(id: string): Promise<StoreProduct> {
  const result = await apiRequest<ApiProductEnvelope>(`/store/products/${encodeURIComponent(id)}`);

  return toStoreProduct(result.product);
}

export async function fetchCategories(): Promise<StoreCategory[]> {
  const result = await apiRequest<ApiCategoryEnvelope>("/store/categories");

  return result.items.map(toStoreCategory);
}

export const catalogProductsQuery = (query: CatalogQuery = {}) =>
  queryOptions({
    queryKey: ["catalog", "products", normalizeCatalogQuery(query)] as const,
    queryFn: () => fetchProducts(query),
    staleTime: 60_000,
  });

export const catalogProductQuery = (id: string) =>
  queryOptions({
    queryKey: ["catalog", "product", id] as const,
    queryFn: () => fetchProduct(id),
    staleTime: 60_000,
  });

export const catalogCategoriesQuery = () =>
  queryOptions({
    queryKey: ["catalog", "categories"] as const,
    queryFn: fetchCategories,
    staleTime: 300_000,
  });

export function productMatchesPurity(product: StoreProduct, purity: string | undefined): boolean {
  if (!purity) return true;
  return product.variants.some((variant) => variant.purityCode === purity);
}

export function productMatchesMaxPrice(product: StoreProduct, max: number | undefined): boolean {
  if (!max) return true;
  return product.priceFrom !== null && product.priceFrom <= max;
}

export function productMatchesAvailability(
  product: StoreProduct,
  available: boolean | undefined,
): boolean {
  if (!available) return true;
  return product.days !== null && product.days <= 10;
}

export function filterCatalogProducts(
  products: StoreProduct[],
  search: CatalogSearch,
): StoreProduct[] {
  return products.filter(
    (product) =>
      productMatchesPurity(product, search.purity) &&
      productMatchesMaxPrice(product, search.max) &&
      productMatchesAvailability(product, search.available),
  );
}
