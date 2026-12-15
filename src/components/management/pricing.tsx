import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, useDemo } from "@/components/shared/helpers";
import {
  brl,
  calculatePrice,
  pricingErrorMessage,
  pricingSettingsQuery,
  productPrice,
  savePricingSettings,
} from "@/services/pricing";
import type { Metal, PricingRule, Purity } from "@/services/types";
import { AdminShell } from "./shell";

const ruleFields = [
  ["gold", "Ouro R$/g"],
  ["silver", "Prata R$/g"],
  ["loss", "Perda (%)"],
  ["labor", "Mão de obra"],
  ["additional", "Adicionais"],
  ["margin", "Margem (%)"],
  ["adjustment", "Ajuste manual"],
] as const;

export function PricingPage() {
  return (
    <AdminShell title="Materiais e preços">
      <PricingContent />
    </AdminShell>
  );
}

function PricingContent() {
  const { data: demo } = useDemo();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery(pricingSettingsQuery());
  const [rule, setRule] = useState<PricingRule | null>(null);
  const [calc, setCalc] = useState({
    material: "Ouro" as Metal,
    purity: "18K",
    weight: 5,
    labor: 150,
    additional: 50,
    margin: 20,
  });

  const settings = settingsQuery.data;

  useEffect(() => {
    if (settings) setRule(settings.pricing);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (draft: PricingRule) => {
      if (!settings) throw new Error("Pricing settings are not loaded");
      return savePricingSettings(settings, draft);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pricing"] }),
        queryClient.invalidateQueries({ queryKey: ["catalog"] }),
      ]);
      toast.success("Preços salvos. Pedidos confirmados não foram alterados.");
    },
    onError: (error) => {
      toast.error(pricingErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: ["pricing"] });
    },
  });

  if (settingsQuery.isLoading) {
    return (
      <div className="empty-state" role="status">
        <p>Carregando preços...</p>
      </div>
    );
  }

  if (settingsQuery.isError || !settings || !rule) {
    return (
      <div className="empty-state">
        <h2>Não foi possível carregar os preços.</h2>
        <p>{pricingErrorMessage(settingsQuery.error)}</p>
        <Button onClick={() => void settingsQuery.refetch()}>Tentar novamente</Button>
      </div>
    );
  }

  const result = calculatePrice(
    { material: calc.material, purity: calc.purity as Purity, size: "", weight: calc.weight },
    rule,
    calc.labor,
    calc.additional,
    calc.margin,
    0,
  );

  const purityOptions = settings.purities
    .filter((purity) => purity.material === calc.material)
    .map((purity) => purity.code);

  return (
    <div className="admin-grid">
      <div className="panel span-2">
        <h3>Histórico do ouro</h3>
        <ResponsiveContainer height={220}>
          <LineChart
            data={settings.rates
              .filter((rate) => rate.material === "Ouro")
              .slice()
              .reverse()
              .map((rate) => ({
                d: new Date(rate.date).toLocaleDateString("pt-BR"),
                v: rate.value,
              }))}
          >
            <CartesianGrid stroke="var(--border)" />
            <XAxis dataKey="d" />
            <YAxis domain={["auto", "auto"]} />
            <Tooltip formatter={(value) => brl(Number(value))} />
            <Line dataKey="v" stroke="var(--secondary)" />
          </LineChart>
        </ResponsiveContainer>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Metal</th>
              <th>R$/g</th>
              <th>Origem</th>
            </tr>
          </thead>
          <tbody>
            {settings.rates.map((rate) => (
              <tr key={rate.id}>
                <td>{new Date(rate.date).toLocaleDateString("pt-BR")}</td>
                <td>{rate.material}</td>
                <td>{brl(rate.value)}</td>
                <td>{rate.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3 className="mt-6">Impacto nos produtos</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Atual</th>
                <th>Prévia</th>
              </tr>
            </thead>
            <tbody>
              {demo.products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{brl(productPrice(product, settings.pricing))}</td>
                  <td>{brl(productPrice(product, rule))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="panel">
        <h3>Regras de preço</h3>
        {ruleFields.map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              type="number"
              min={key === "adjustment" ? undefined : 0}
              step="0.01"
              value={rule[key]}
              onChange={(event) => setRule({ ...rule, [key]: Number(event.target.value) })}
            />
          </Field>
        ))}
        <div className="form-grid">
          {settings.purities.map((purity) => (
            <Field key={`${purity.materialId}-${purity.id}`} label={`Fator ${purity.code}`}>
              <input
                type="number"
                min={0}
                step="0.001"
                value={rule.factors[purity.code] ?? 0}
                onChange={(event) =>
                  setRule({
                    ...rule,
                    factors: {
                      ...rule.factors,
                      [purity.code]: Number(event.target.value),
                    },
                  })
                }
              />
            </Field>
          ))}
        </div>
        <Button onClick={() => saveMutation.mutate(rule)} disabled={saveMutation.isPending}>
          Salvar alterações
        </Button>
      </div>
      <div className="panel">
        <h3>Calculadora de preço</h3>
        <div className="form-grid">
          <Field label="Material">
            <select
              value={calc.material}
              onChange={(event) => {
                const material = event.target.value as Metal;
                const nextPurity = settings.purities.find(
                  (purity) => purity.material === material,
                )?.code;
                setCalc({
                  ...calc,
                  material,
                  purity: nextPurity ?? calc.purity,
                });
              }}
            >
              <option>Ouro</option>
              <option>Prata</option>
            </select>
          </Field>
          <Field label="Pureza">
            <select
              value={calc.purity}
              onChange={(event) => setCalc({ ...calc, purity: event.target.value })}
            >
              {purityOptions.map((purity) => (
                <option key={purity}>{purity}</option>
              ))}
            </select>
          </Field>
          {(["weight", "labor", "additional", "margin"] as const).map((key) => (
            <Field
              key={key}
              label={
                {
                  weight: "Peso (g)",
                  labor: "Mão de obra",
                  additional: "Adicionais",
                  margin: "Margem (%)",
                }[key]
              }
            >
              <input
                type="number"
                value={calc[key]}
                onChange={(event) => setCalc({ ...calc, [key]: Number(event.target.value) })}
              />
            </Field>
          ))}
        </div>
        <div className="breakdown">
          <span>Custo do metal</span>
          <b>{brl(result.metal)}</b>
          <span>Custo base</span>
          <b>{brl(result.base)}</b>
          <span>Preço final</span>
          <strong>{brl(result.final)}</strong>
        </div>
      </div>
    </div>
  );
}
