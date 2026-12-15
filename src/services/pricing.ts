import { queryOptions } from "@tanstack/react-query";
import { ApiError, apiRequest } from "./api";
import { getAuthToken } from "./auth";
import type { Metal, MetalRate, PricingRule, Product, ProductVariant } from "./types";

export const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function calculatePrice(
  variant: ProductVariant,
  pricing: PricingRule,
  labor = pricing.labor,
  additional = pricing.additional,
  margin = pricing.margin,
  adjustment = pricing.adjustment,
) {
  const factor = pricing.factors[variant.purity] ?? 0;
  const metal =
    variant.weight *
    (variant.material === "Ouro" ? pricing.gold : pricing.silver) *
    factor *
    (1 + pricing.loss / 100);
  const base = metal + labor + additional;
  return {
    metal,
    base,
    final: Math.max(0, Math.round((base * (1 + margin / 100) + adjustment) * 100) / 100),
  };
}

export function productPrice(product: Product, pricing: PricingRule, variant?: ProductVariant) {
  return product.type === "fixed"
    ? product.fixedPrice
    : calculatePrice(
        variant ?? {
          material: "Ouro",
          purity: "18K",
          size: "16",
          weight: product.weight,
        },
        pricing,
        product.labor,
        product.additional,
        product.margin,
        product.adjustment,
      ).final;
}

export const orderStatuses = [
  "Recebido",
  "Em produção",
  "Controle de qualidade",
  "Pronto para entrega",
  "Entregue",
  "Cancelado",
] as const;

export const taskStatuses = [
  "Aguardando",
  "Atribuído",
  "Em andamento",
  "Qualidade",
  "Concluído",
  "Bloqueado",
] as const;

export interface ApiPricingRule {
  id: string;
  name: string;
  materialLossAllowance: string;
  laborCost: string;
  additionalCosts: string;
  marginPercentage: string;
  manualAdjustment: string;
  version: number;
  isActive: boolean;
  productId: string | null;
  categoryId: string | null;
  scope: "GLOBAL" | "PRODUCT" | "CATEGORY";
  createdAt: string;
  updatedAt: string;
}

export interface ApiMetalRate {
  id: string;
  materialId: string;
  material: { id: string; code: string; name: string };
  pricePerGram: string;
  currency: string;
  source: string;
  recordedAt: string;
  isManual: boolean;
  createdAt: string;
}

interface ApiMetalRateList {
  items: ApiMetalRate[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiMaterialPurity {
  id: string;
  code: string;
  name: string;
  factor: string;
  isActive: boolean;
}

export interface ApiMaterial {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  purities: ApiMaterialPurity[];
}

export interface PricingRateView extends MetalRate {
  id: string;
  materialId: string;
}

export interface PricingPurity {
  id: string;
  materialId: string;
  material: Metal;
  code: string;
  name: string;
  factor: number;
  isActive: boolean;
}

export interface PricingSettings {
  hasGlobalRule: boolean;
  ruleId: string | null;
  ruleName: string;
  pricing: PricingRule;
  rates: PricingRateView[];
  materialIds: Record<Metal, string | null>;
  purities: PricingPurity[];
}

const METAL_BY_CODE: Record<string, Metal> = {
  GOLD: "Ouro",
  SILVER: "Prata",
};

function metalFromCode(code: string): Metal | null {
  return METAL_BY_CODE[code.toUpperCase()] ?? null;
}

function parseDecimalNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function percentToDisplay(value: string): number {
  return Number((parseDecimalNumber(value) * 100).toFixed(4));
}

export function decimalString(value: number): string {
  const normalized = Number.isFinite(value) ? value : 0;
  return (Object.is(normalized, -0) ? 0 : normalized).toFixed(4);
}

function rateSourceLabel(rate: ApiMetalRate): string {
  if (rate.isManual) return "Manual";
  return rate.source.toLowerCase() === "mock" ? "Simulado" : rate.source;
}

export function toPricingSettings(
  rules: ApiPricingRule[],
  apiRates: ApiMetalRate[],
  apiMaterials: ApiMaterial[],
): PricingSettings {
  const globalRule = rules.find((rule) => rule.scope === "GLOBAL" && rule.isActive) ?? null;
  const gold = apiMaterials.find((material) => material.code.toUpperCase() === "GOLD") ?? null;
  const silver = apiMaterials.find((material) => material.code.toUpperCase() === "SILVER") ?? null;

  const purities: PricingPurity[] = [];
  for (const material of [gold, silver]) {
    if (!material) continue;
    const metal = metalFromCode(material.code);
    if (!metal) continue;

    for (const purity of material.purities) {
      if (!purity.isActive) continue;
      purities.push({
        id: purity.id,
        materialId: material.id,
        material: metal,
        code: purity.code,
        name: purity.name,
        factor: parseDecimalNumber(purity.factor),
        isActive: purity.isActive,
      });
    }
  }

  const latestRates: Partial<Record<Metal, PricingRateView>> = {};
  const rates: PricingRateView[] = [];

  for (const rate of apiRates) {
    const metal = metalFromCode(rate.material.code);
    if (!metal) continue;

    const view: PricingRateView = {
      id: rate.id,
      materialId: rate.materialId,
      material: metal,
      value: parseDecimalNumber(rate.pricePerGram),
      date: rate.recordedAt,
      source: rateSourceLabel(rate),
    };
    rates.push(view);

    const latest = latestRates[metal];
    if (!latest || new Date(view.date).getTime() > new Date(latest.date).getTime()) {
      latestRates[metal] = view;
    }
  }

  const factors: Record<string, number> = {};
  for (const purity of purities) {
    factors[purity.code] = purity.factor;
  }

  const pricing: PricingRule = {
    gold: latestRates.Ouro?.value ?? 0,
    silver: latestRates.Prata?.value ?? 0,
    labor: parseDecimalNumber(globalRule?.laborCost ?? "0"),
    additional: parseDecimalNumber(globalRule?.additionalCosts ?? "0"),
    margin: percentToDisplay(globalRule?.marginPercentage ?? "0"),
    loss: percentToDisplay(globalRule?.materialLossAllowance ?? "0"),
    adjustment: parseDecimalNumber(globalRule?.manualAdjustment ?? "0"),
    factors,
  };

  return {
    hasGlobalRule: globalRule !== null,
    ruleId: globalRule?.id ?? null,
    ruleName: globalRule?.name ?? "Regra global",
    pricing,
    rates,
    materialIds: {
      Ouro: gold?.id ?? null,
      Prata: silver?.id ?? null,
    },
    purities,
  };
}

function requireAuthToken(): string {
  const token = getAuthToken();

  if (!token) {
    throw new ApiError(401, "UNAUTHORIZED", "Sessão expirada. Entre novamente.");
  }

  return token;
}

async function fetchAllMetalRates(token: string): Promise<ApiMetalRate[]> {
  const items: ApiMetalRate[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const result = await apiRequest<ApiMetalRateList>(
      `/pricing/rates?currency=BRL&page=${page}&pageSize=100`,
      { token },
    );
    items.push(...result.items);
    totalPages = result.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);

  return items;
}

export async function fetchPricingSettings(): Promise<PricingSettings> {
  const token = requireAuthToken();
  const [rulesResult, apiRates, materialsResult] = await Promise.all([
    apiRequest<{ rules: ApiPricingRule[] }>("/pricing/rules", { token }),
    fetchAllMetalRates(token),
    apiRequest<{ materials: ApiMaterial[] }>("/materials?includeInactive=true", { token }),
  ]);

  return toPricingSettings(rulesResult.rules, apiRates, materialsResult.materials);
}

export async function savePricingSettings(
  settings: PricingSettings,
  draft: PricingRule,
): Promise<void> {
  const token = requireAuthToken();
  const current = settings.pricing;

  const rulePayload = {
    materialLossAllowance: decimalString(draft.loss / 100),
    laborCost: decimalString(draft.labor),
    additionalCosts: decimalString(draft.additional),
    marginPercentage: decimalString(draft.margin / 100),
    manualAdjustment: decimalString(draft.adjustment),
  };

  const ruleChanged =
    decimalString(draft.loss / 100) !== decimalString(current.loss / 100) ||
    decimalString(draft.labor) !== decimalString(current.labor) ||
    decimalString(draft.additional) !== decimalString(current.additional) ||
    decimalString(draft.margin / 100) !== decimalString(current.margin / 100) ||
    decimalString(draft.adjustment) !== decimalString(current.adjustment);

  const rateChanges: Array<{ metal: Metal; value: number }> = [];
  for (const metal of ["Ouro", "Prata"] as const) {
    const key = metal === "Ouro" ? "gold" : "silver";
    const next = draft[key];
    const previous = current[key];

    if (decimalString(next) === decimalString(previous)) continue;

    if (!Number.isFinite(next) || next <= 0) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        `Informe uma cotação maior que zero para ${metal}.`,
      );
    }

    if (!settings.materialIds[metal]) {
      throw new ApiError(400, "VALIDATION_ERROR", `Material ${metal} não encontrado.`);
    }

    rateChanges.push({ metal, value: next });
  }

  const factorChanges = settings.purities.flatMap((purity) => {
    const value = draft.factors[purity.code];
    if (value === undefined || decimalString(value) === decimalString(purity.factor)) return [];

    if (!Number.isFinite(value) || value <= 0 || value > 1) {
      throw new ApiError(400, "VALIDATION_ERROR", `Fator de pureza inválido para ${purity.code}.`);
    }

    return [{ purity, value }];
  });

  if (!settings.hasGlobalRule || !settings.ruleId) {
    await apiRequest<{ rule: ApiPricingRule }>("/pricing/rules", {
      method: "POST",
      token,
      body: {
        name: settings.ruleName || "Regra global",
        ...rulePayload,
        isActive: true,
      },
    });
  } else if (ruleChanged) {
    await apiRequest<{ rule: ApiPricingRule }>(
      `/pricing/rules/${encodeURIComponent(settings.ruleId)}`,
      {
        method: "PATCH",
        token,
        body: rulePayload,
      },
    );
  }

  for (const change of rateChanges) {
    const materialId = settings.materialIds[change.metal];

    if (!materialId) {
      throw new ApiError(400, "VALIDATION_ERROR", `Material ${change.metal} não encontrado.`);
    }

    await apiRequest<{ rate: ApiMetalRate }>("/pricing/rates", {
      method: "POST",
      token,
      body: {
        materialId,
        pricePerGram: decimalString(change.value),
        source: "manual",
      },
    });
  }

  for (const change of factorChanges) {
    await apiRequest(
      `/materials/${encodeURIComponent(change.purity.materialId)}/purities/${encodeURIComponent(change.purity.id)}`,
      {
        method: "PATCH",
        token,
        body: { factor: decimalString(change.value) },
      },
    );
  }
}

export const pricingSettingsQuery = () =>
  queryOptions({
    queryKey: ["pricing", "settings"] as const,
    queryFn: fetchPricingSettings,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

export function pricingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Sessão expirada. Entre novamente.";
    if (error.status === 403) return "Acesso restrito à gestão.";
    if (error.status === 400) return error.message;
    if (error.status === 409) return "Já existe uma regra ativa para este escopo.";
    if (error.status === 0) return error.message;
  }

  return "Não foi possível carregar ou salvar os preços.";
}
