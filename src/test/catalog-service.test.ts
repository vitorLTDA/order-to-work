import { afterEach, describe, expect, it, vi } from "vitest";
import {
  catalogSearchToQuery,
  catalogSortToApi,
  fetchCategories,
  fetchProduct,
  fetchProducts,
  filterCatalogProducts,
  materialCodeFromValue,
  toStoreProduct,
} from "@/services/catalog";
import type { StoreProduct } from "@/services/types";

type ApiProductFixture = Parameters<typeof toStoreProduct>[0];
type ApiVariantFixture = ApiProductFixture["variants"][number];

function apiVariant(overrides: Partial<ApiVariantFixture> = {}): ApiVariantFixture {
  return {
    id: "variant-1",
    name: "Ouro 18k",
    material: { id: "material-1", code: "GOLD", name: "Ouro" },
    purity: { id: "purity-1", code: "18K", name: "18K", factor: "0.75" },
    availableSizes: ["16", "18"],
    estimatedWeightGrams: "4.5",
    price: { currency: "BRL", amount: "1999.90" },
    priceOnRequest: false,
    priceUnavailable: false,
    ...overrides,
  };
}

function apiProduct(overrides: Partial<ApiProductFixture> = {}): ApiProductFixture {
  return {
    id: "product-1",
    name: "Anel Solitário",
    description: null,
    category: { id: "category-1", name: "Anéis", slug: "aneis" },
    productType: "MATERIAL_BASED",
    estimatedProductionDays: 7,
    images: [
      { id: "image-2", url: "https://cdn.example.com/2.jpg", altText: null, sortOrder: 2 },
      { id: "image-1", url: "https://cdn.example.com/1.jpg", altText: null, sortOrder: 1 },
    ],
    variants: [apiVariant()],
    ...overrides,
  };
}

function fakeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

function success(body: unknown, status = 200): Response {
  return fakeResponse({ success: true, data: body, message: "ok" }, status);
}

function mockFetch() {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function firstRequest(fetchMock: ReturnType<typeof mockFetch>) {
  const call = fetchMock.mock.calls[0];
  if (!call) throw new Error("Expected a fetch call");

  return {
    url: call[0] as string,
    init: call[1] as RequestInit,
  };
}

function storeProduct(overrides: Partial<StoreProduct> = {}): StoreProduct {
  return {
    ...toStoreProduct(apiProduct()),
    ...overrides,
  };
}

describe("catalog service", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps storefront search params to backend query params", () => {
    expect(
      catalogSearchToQuery({
        q: " anel ",
        category: "aneis",
        material: "Ouro",
        sort: "price-asc",
      }),
    ).toEqual({
      page: 1,
      pageSize: 100,
      search: "anel",
      categorySlug: "aneis",
      materialCode: "GOLD",
      sort: "price_asc",
    });

    expect(catalogSearchToQuery({})).toEqual({
      page: 1,
      pageSize: 100,
      search: "",
      categorySlug: "",
      materialCode: "",
      sort: "newest",
    });
  });

  it("normalizes sort and material values", () => {
    expect(catalogSortToApi(undefined)).toBe("newest");
    expect(catalogSortToApi("price_desc")).toBe("price_desc");
    expect(catalogSortToApi("price-desc")).toBe("price_desc");
    expect(catalogSortToApi("name")).toBe("name_asc");
    expect(catalogSortToApi("oldest")).toBe("oldest");
    expect(catalogSortToApi("unknown")).toBe("newest");

    expect(materialCodeFromValue("Ouro")).toBe("GOLD");
    expect(materialCodeFromValue(" prata ")).toBe("SILVER");
    expect(materialCodeFromValue("gold")).toBe("GOLD");
    expect(materialCodeFromValue("titanium")).toBe("TITANIUM");
    expect(materialCodeFromValue(undefined)).toBeUndefined();
  });

  it("maps API products to storefront products", () => {
    const silver = apiVariant({
      id: "variant-2",
      material: { id: "material-2", code: "SILVER", name: "Prata" },
      purity: null,
      estimatedWeightGrams: null,
      price: { currency: "BRL", amount: "899.50" },
    });
    const product = toStoreProduct(apiProduct({ variants: [apiVariant(), silver] }));

    expect(product.category?.slug).toBe("aneis");
    expect(product.description).toBe("");
    expect(product.images).toEqual([
      "https://cdn.example.com/1.jpg",
      "https://cdn.example.com/2.jpg",
    ]);
    expect(product.priceFrom).toBe(899.5);
    expect(product.variants[0]).toMatchObject({
      materialCode: "GOLD",
      materialLabel: "Ouro",
      purityCode: "18K",
      sizes: ["16", "18"],
      weight: 4.5,
      price: 1999.9,
      currency: "BRL",
    });
    expect(product.variants[1]).toMatchObject({
      materialLabel: "Prata",
      purityCode: null,
      weight: null,
      price: 899.5,
    });
  });

  it("flags products that are price-on-request or unavailable", () => {
    const onRequest = toStoreProduct(
      apiProduct({ variants: [apiVariant({ price: null, priceOnRequest: true })] }),
    );
    const unavailable = toStoreProduct(
      apiProduct({ variants: [apiVariant({ price: null, priceUnavailable: true })] }),
    );

    expect(onRequest.priceFrom).toBeNull();
    expect(onRequest.priceOnRequest).toBe(true);
    expect(onRequest.priceUnavailable).toBe(false);

    expect(unavailable.priceFrom).toBeNull();
    expect(unavailable.priceOnRequest).toBe(false);
    expect(unavailable.priceUnavailable).toBe(true);
  });

  it("requests products with backend query params", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(
      success({
        items: [apiProduct()],
        pagination: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
      }),
    );

    const result = await fetchProducts({
      search: "anel",
      categorySlug: "aneis",
      materialCode: "GOLD",
      sort: "price_asc",
    });
    const request = firstRequest(fetchMock);
    const url = new URL(request.url);

    expect(url.pathname).toBe("/api/v1/store/products");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      page: "1",
      pageSize: "100",
      sort: "price_asc",
      search: "anel",
      categorySlug: "aneis",
      materialCode: "GOLD",
    });
    expect(result.items[0]?.priceFrom).toBe(1999.9);
    expect(result.pagination.total).toBe(1);
  });

  it("requests product details from the store endpoint", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(success({ product: apiProduct() }));

    const product = await fetchProduct("product-1");
    const request = firstRequest(fetchMock);

    expect(request.url).toBe("http://localhost:3000/api/v1/store/products/product-1");
    expect(product.id).toBe("product-1");
  });

  it("maps the categories envelope to store categories", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValue(
      success({
        items: [{ id: "category-1", name: "Anéis", slug: "aneis", description: "Alianças" }],
      }),
    );

    const categories = await fetchCategories();
    const request = firstRequest(fetchMock);

    expect(request.url).toBe("http://localhost:3000/api/v1/store/categories");
    expect(categories).toEqual([
      { id: "category-1", name: "Anéis", slug: "aneis", description: "Alianças" },
    ]);
  });

  it("filters products by purity, maximum price and availability", () => {
    const gold = storeProduct({
      id: "gold",
      priceFrom: 1000,
      days: 5,
      variants: [
        {
          ...toStoreProduct(apiProduct()).variants[0]!,
          purityCode: "18K",
        },
      ],
    });
    const silver = storeProduct({
      id: "silver",
      priceFrom: 2000,
      days: 20,
      variants: [
        {
          ...toStoreProduct(apiProduct()).variants[0]!,
          purityCode: "950",
        },
      ],
    });
    const onRequest = storeProduct({
      id: "on-request",
      priceFrom: null,
      days: 3,
      variants: [
        {
          ...toStoreProduct(apiProduct()).variants[0]!,
          purityCode: null,
        },
      ],
    });
    const products = [gold, silver, onRequest];

    expect(filterCatalogProducts(products, {})).toEqual(products);
    expect(filterCatalogProducts(products, { purity: "18K" })).toEqual([gold]);
    expect(filterCatalogProducts(products, { max: 1500 })).toEqual([gold]);
    expect(filterCatalogProducts(products, { available: true })).toEqual([gold, onRequest]);
  });
});
