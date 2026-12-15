import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  fetchPricingSettings,
  savePricingSettings,
  toPricingSettings,
  pricingErrorMessage,
  type ApiMaterial,
  type ApiMetalRate,
  type ApiPricingRule,
} from "@/services/pricing";

const globalRule: ApiPricingRule = {
  id: "rule-global",
  name: "Global Pricing",
  materialLossAllowance: "0.0500",
  laborCost: "150.0000",
  additionalCosts: "50.0000",
  marginPercentage: "0.2000",
  manualAdjustment: "10.0000",
  version: 2,
  isActive: true,
  productId: null,
  categoryId: null,
  scope: "GLOBAL",
  createdAt: "2026-11-27T00:00:00.000Z",
  updatedAt: "2026-11-27T00:00:00.000Z",
};

const productRule: ApiPricingRule = {
  ...globalRule,
  id: "rule-product",
  name: "Ring rule",
  scope: "PRODUCT",
  productId: "product-1",
};

const apiRates: ApiMetalRate[] = [
  {
    id: "rate-gold-1",
    materialId: "material-gold",
    material: { id: "material-gold", code: "GOLD", name: "Gold" },
    pricePerGram: "580.0000",
    currency: "BRL",
    source: "manual",
    recordedAt: "2026-11-20T10:00:00.000Z",
    isManual: true,
    createdAt: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "rate-gold-2",
    materialId: "material-gold",
    material: { id: "material-gold", code: "GOLD", name: "Gold" },
    pricePerGram: "612.5000",
    currency: "BRL",
    source: "manual",
    recordedAt: "2026-12-01T10:00:00.000Z",
    isManual: true,
    createdAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "rate-silver-1",
    materialId: "material-silver",
    material: { id: "material-silver", code: "SILVER", name: "Silver" },
    pricePerGram: "7.5000",
    currency: "BRL",
    source: "mock",
    recordedAt: "2026-12-01T10:00:00.000Z",
    isManual: false,
    createdAt: "2026-12-01T10:00:00.000Z",
  },
];

const apiMaterials: ApiMaterial[] = [
  {
    id: "material-gold",
    code: "GOLD",
    name: "Gold",
    isActive: true,
    purities: [
      { id: "purity-24k", code: "24K", name: "24 Karat Gold", factor: "1.0000", isActive: true },
      { id: "purity-18k", code: "18K", name: "18 Karat Gold", factor: "0.7500", isActive: true },
      { id: "purity-old", code: "10K", name: "10 Karat Gold", factor: "0.4167", isActive: false },
    ],
  },
  {
    id: "material-silver",
    code: "SILVER",
    name: "Silver",
    isActive: true,
    purities: [
      { id: "purity-999", code: "999", name: "Fine Silver", factor: "0.9990", isActive: true },
      { id: "purity-925", code: "925", name: "Sterling Silver", factor: "0.9250", isActive: true },
    ],
  },
];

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

function request(call: unknown[]) {
  const init = call[1] as RequestInit;
  return {
    url: call[0] as string,
    init,
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
}

describe("pricing service", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("auth_token", "manager-token");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("maps backend rules, rates and materials into the pricing form shape", () => {
    const settings = toPricingSettings([productRule, globalRule], apiRates, apiMaterials);

    expect(settings.hasGlobalRule).toBe(true);
    expect(settings.ruleId).toBe("rule-global");
    expect(settings.pricing).toEqual({
      gold: 612.5,
      silver: 7.5,
      labor: 150,
      additional: 50,
      margin: 20,
      loss: 5,
      adjustment: 10,
      factors: { "24K": 1, "18K": 0.75, "999": 0.999, "925": 0.925 },
    });
    expect(settings.rates).toHaveLength(3);
    expect(settings.rates[0]).toMatchObject({
      id: "rate-gold-1",
      material: "Ouro",
      value: 580,
      source: "Manual",
    });
    expect(settings.rates[2]).toMatchObject({
      material: "Prata",
      value: 7.5,
      source: "Simulado",
    });
    expect(settings.materialIds).toEqual({
      Ouro: "material-gold",
      Prata: "material-silver",
    });
    expect(settings.purities.map((purity) => purity.code)).toEqual(["24K", "18K", "999", "925"]);
  });

  it("fetches all pricing data with the bearer token and paginated rates", async () => {
    const fetchMock = mockFetch();
    fetchMock
      .mockResolvedValueOnce(success({ rules: [globalRule] }))
      .mockResolvedValueOnce(
        success({
          items: [apiRates[1]],
          pagination: { page: 1, pageSize: 100, total: 2, totalPages: 2 },
        }),
      )
      .mockResolvedValueOnce(success({ materials: apiMaterials }))
      .mockResolvedValueOnce(
        success({
          items: [apiRates[2]],
          pagination: { page: 2, pageSize: 100, total: 2, totalPages: 2 },
        }),
      );

    const settings = await fetchPricingSettings();
    const calls = fetchMock.mock.calls.map((call) => request(call));

    expect(calls.map((call) => call.url)).toEqual([
      "http://localhost:3000/api/v1/pricing/rules",
      "http://localhost:3000/api/v1/pricing/rates?currency=BRL&page=1&pageSize=100",
      "http://localhost:3000/api/v1/materials?includeInactive=true",
      "http://localhost:3000/api/v1/pricing/rates?currency=BRL&page=2&pageSize=100",
    ]);
    expect(
      calls.every(
        (call) =>
          call.init.headers &&
          (call.init.headers as Record<string, string>)["Authorization"] === "Bearer manager-token",
      ),
    ).toBe(true);
    expect(settings.rates).toHaveLength(2);
  });

  it("updates only changed rule, rate and purity factor fields", async () => {
    const settings = toPricingSettings([globalRule], apiRates, apiMaterials);
    const draft = {
      ...settings.pricing,
      labor: 200,
      gold: 650,
      factors: { ...settings.pricing.factors, "18K": 0.8 },
    };
    const fetchMock = mockFetch();
    fetchMock
      .mockResolvedValueOnce(success({ rule: globalRule }))
      .mockResolvedValueOnce(success({ rate: apiRates[1] }, 201))
      .mockResolvedValueOnce(success({ purity: { id: "purity-18k", factor: "0.8000" } }));

    await savePricingSettings(settings, draft);
    const calls = fetchMock.mock.calls.map((call) => request(call));

    expect(calls).toHaveLength(3);
    expect(calls[0]).toMatchObject({
      url: "http://localhost:3000/api/v1/pricing/rules/rule-global",
      init: { method: "PATCH" },
      body: {
        materialLossAllowance: "0.0500",
        laborCost: "200.0000",
        additionalCosts: "50.0000",
        marginPercentage: "0.2000",
        manualAdjustment: "10.0000",
      },
    });
    expect(calls[1]).toMatchObject({
      url: "http://localhost:3000/api/v1/pricing/rates",
      init: { method: "POST" },
      body: {
        materialId: "material-gold",
        pricePerGram: "650.0000",
        source: "manual",
      },
    });
    expect(calls[2]).toMatchObject({
      url: "http://localhost:3000/api/v1/materials/material-gold/purities/purity-18k",
      init: { method: "PATCH" },
      body: { factor: "0.8000" },
    });
  });

  it("creates the global rule when none exists and skips unchanged values", async () => {
    const settings = toPricingSettings([], apiRates, apiMaterials);
    const draft = {
      ...settings.pricing,
      labor: 150,
      additional: 50,
      margin: 20,
      loss: 5,
      adjustment: 10,
    };
    const fetchMock = mockFetch();
    fetchMock.mockResolvedValueOnce(success({ rule: globalRule }, 201));

    await savePricingSettings(settings, draft);
    const calls = fetchMock.mock.calls.map((call) => request(call));

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      url: "http://localhost:3000/api/v1/pricing/rules",
      init: { method: "POST" },
      body: {
        name: "Regra global",
        materialLossAllowance: "0.0500",
        laborCost: "150.0000",
        additionalCosts: "50.0000",
        marginPercentage: "0.2000",
        manualAdjustment: "10.0000",
        isActive: true,
      },
    });
  });

  it("rejects non-positive metal rates before calling the API", async () => {
    const settings = toPricingSettings([globalRule], apiRates, apiMaterials);
    const fetchMock = mockFetch();

    await expect(
      savePricingSettings(settings, { ...settings.pricing, silver: 0 }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps common API failures to user-facing messages", () => {
    expect(pricingErrorMessage(new ApiError(401, "UNAUTHORIZED", "Invalid"))).toBe(
      "Sessão expirada. Entre novamente.",
    );
    expect(pricingErrorMessage(new ApiError(403, "FORBIDDEN", "Denied"))).toBe(
      "Acesso restrito à gestão.",
    );
    expect(pricingErrorMessage(new ApiError(409, "CONFLICT", "Duplicate"))).toBe(
      "Já existe uma regra ativa para este escopo.",
    );
  });
});
