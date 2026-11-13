"use client";

import React, { useEffect, useMemo, useState } from "react";
import InputField from "./InputField";
import InstanceSelector, { CatalogEntry } from "./InstanceSelector";
import StorageTypeSelector from "./StorageTypeSelector";

export type ProviderKey = "aws" | "azure" | "gcp";

interface CatalogPayload {
  aws: CatalogEntry[];
  azure: CatalogEntry[];
  gcp: CatalogEntry[];
  storage_rates: {
    aws: Record<string, number>;
    azure: Record<string, number>;
    gcp: Record<string, number>;
  };
  price_provenance?: Record<ProviderKey, {
    source: string;
    region: string | null;
    region_status: string;
    last_updated: string | null;
  }>;
}

interface Props {
  apiBase: string;
  cpu: string;
  ram: string;
  storage: string;
  networkIngress: string;
  networkEgress: string;
  networkCrossRegion: string;
  networkSourceRegion: string;
  networkDestinationRegion: string;
  backup: string;
  instanceCount: string;
  pricingModel: "on_demand" | "reserved_1yr" | "reserved_3yr" | "spot";
  selectedSkus: Record<ProviderKey, string | null>;
  storageTypes: Record<ProviderKey, string>;
  setCpu: (n: string) => void;
  setRam: (n: string) => void;
  setStorage: (n: string) => void;
  setNetworkIngress: (n: string) => void;
  setNetworkEgress: (n: string) => void;
  setNetworkCrossRegion: (n: string) => void;
  setNetworkSourceRegion: (region: string) => void;
  setNetworkDestinationRegion: (region: string) => void;
  setBackup: (n: string) => void;
  setInstanceCount: (n: string) => void;
  setPricingModel: (p: "on_demand" | "reserved_1yr" | "reserved_3yr" | "spot") => void;
  setSelectedSkus: (value: Record<ProviderKey, string | null>) => void;
  setStorageTypes: (value: Record<ProviderKey, string>) => void;
  period: "monthly" | "annual";
  setPeriod: (p: "monthly" | "annual") => void;
  onCalculate: () => void;
  loading: boolean;
}

const fallbackCatalog: CatalogPayload = {
  aws: [],
  azure: [],
  gcp: [],
  storage_rates: {
    aws: {},
    azure: {},
    gcp: {},
  },
};

const pricingOptions = [
  { key: "on_demand", label: "On-Demand", savings: "" },
  { key: "reserved_1yr", label: "1-Yr Reserved", savings: "" },
  { key: "reserved_3yr", label: "3-Yr Reserved", savings: "" },
  { key: "spot", label: "Spot", savings: "" },
] as const;

const OptionsPanel: React.FC<Props> = ({
  apiBase,
  cpu,
  ram,
  storage,
  networkIngress,
  networkEgress,
  networkCrossRegion,
  networkSourceRegion,
  networkDestinationRegion,
  backup,
  instanceCount,
  pricingModel,
  selectedSkus,
  storageTypes,
  setCpu,
  setRam,
  setStorage,
  setNetworkIngress,
  setNetworkEgress,
  setNetworkCrossRegion,
  setNetworkSourceRegion,
  setNetworkDestinationRegion,
  setBackup,
  setInstanceCount,
  setPricingModel,
  setSelectedSkus,
  setStorageTypes,
  period,
  setPeriod,
  onCalculate,
  loading,
}) => {
  const [activeProvider, setActiveProvider] = useState<ProviderKey>("aws");
  const [catalogPayload, setCatalogPayload] = useState<CatalogPayload>(fallbackCatalog);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchCatalog = async () => {
      setCatalogLoading(true);
      try {
        const res = await fetch(`${apiBase}/api/catalog`);
        if (!res.ok) throw new Error("catalog fetch failed");
        const data = (await res.json()) as CatalogPayload;
        if (mounted) {
          setCatalogPayload(data);
          setCatalogError(false);
        }
      } catch {
        if (mounted) {
          setCatalogPayload(fallbackCatalog);
          setCatalogError(true);
        }
      } finally {
        if (mounted) setCatalogLoading(false);
      }
    };

    fetchCatalog();
    return () => {
      mounted = false;
    };
  }, [apiBase]);

  const activeCatalog = useMemo(() => catalogPayload[activeProvider], [catalogPayload, activeProvider]);
  const activeProvenance = catalogPayload.price_provenance?.[activeProvider];

  return (
    <div className="calculator-panel card">
      <h3 className="text-lg font-semibold mb-3 text-slate-800">Configure instance</h3>

      <div className="space-y-3">
        <InputField label="Required vCPU per instance" value={cpu} onChange={setCpu} placeholder="e.g. 2, 4, or 8" />
        <InputField label="Required RAM per instance (GB)" value={ram} onChange={setRam} placeholder="e.g. 4, 8, or 16" />
        <InputField label="Storage scenario total (GB)" value={storage} onChange={setStorage} placeholder="e.g. 100, 200, or 500" />
      </div>

      <details id="advanced-options" className="mt-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">Advanced options</summary>
      <p className="mt-2 text-xs text-slate-700">Blank optional usage is calculated as zero; blank instance count uses one instance.</p>
      <div className="mb-4 border-b border-slate-700">
        <div className="flex gap-3">
          {(["aws", "azure", "gcp"] as const).map((provider) => (
            <button
              key={provider}
              type="button"
              onClick={() => setActiveProvider(provider)}
              className={`pb-2 px-1 text-sm font-bold uppercase tracking-wide border-b-2 ${
                activeProvider === provider
                  ? "text-black border-black"
                  : "text-black border-transparent hover:text-black"
              }`}
            >
              {provider}
            </button>
          ))}
        </div>
      </div>

      {catalogLoading ? (
        <div className="text-sm text-slate-300 mb-3">Loading catalog...</div>
      ) : null}
      {catalogError ? (
        <div role="status" className="mb-3 text-sm text-red-700">Instance catalog unavailable. Reload the page to retry.</div>
      ) : null}

      <div className="space-y-3">
        <InstanceSelector
          provider={activeProvider}
          catalog={activeCatalog}
          selectedSku={selectedSkus[activeProvider]}
          onSkuChange={(sku) => setSelectedSkus({ ...selectedSkus, [activeProvider]: sku })}
          pricingModel={pricingModel}
        />

        <StorageTypeSelector
          provider={activeProvider}
          selectedType={storageTypes[activeProvider]}
          onTypeChange={(value) => setStorageTypes({ ...storageTypes, [activeProvider]: value })}
          storageRates={catalogPayload.storage_rates[activeProvider] || {}}
        />

        <div id="network" className="space-y-3 scroll-mt-20">
        <h4 className="text-sm font-semibold text-slate-800">Network</h4>
        <InputField label="Monthly ingress (GB)" value={networkIngress} onChange={setNetworkIngress} />
        <InputField label="Egress (GB/month)" value={networkEgress} onChange={setNetworkEgress} />
        <InputField label="Monthly cross-region transfer (GB)" value={networkCrossRegion} onChange={setNetworkCrossRegion} />
        <div>
          <label htmlFor="network-source-region" className="mb-1 block text-sm font-semibold text-slate-800">Source region</label>
          <input id="network-source-region" type="text" value={networkSourceRegion} onChange={(event) => setNetworkSourceRegion(event.target.value)} placeholder="e.g. us-east-1" className="input-polished w-full" />
        </div>
        <div>
          <label htmlFor="network-destination-region" className="mb-1 block text-sm font-semibold text-slate-800">Destination region</label>
          <input id="network-destination-region" type="text" value={networkDestinationRegion} onChange={(event) => setNetworkDestinationRegion(event.target.value)} placeholder="e.g. us-west-2" className="input-polished w-full" />
        </div>
        </div>
        <InputField label="Backup scenario total (GB)" value={backup} onChange={setBackup} />
        <InputField label="Instance Count" value={instanceCount} onChange={setInstanceCount} />
      </div>

      <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950" role="note" data-testid="price-provenance-note">
        {activeProvenance?.source || "Price source unavailable"}. Region: {activeProvenance?.region || "not specified"}; effective date: unknown; last updated: {activeProvenance?.last_updated || "unknown"}.
      </div>

      <div className="mt-4">
        <div className="text-sm text-slate-700 mb-2">Pricing model</div>
        <div className="grid grid-cols-2 gap-2">
          {pricingOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setPricingModel(option.key)}
              className={`rounded-md border px-2 py-2 text-xs text-left transition-colors ${
                pricingModel === option.key
                  ? "bg-cyan-500 text-white border-cyan-400"
                  : "bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-600"
              }`}
            >
              <div>{option.label}</div>
              {option.savings ? <div className="text-[11px] opacity-85">{option.savings}</div> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-sm text-slate-700 mb-2">Billing period</div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPeriod("monthly")}
            className={`flex-1 px-3 py-2 rounded text-sm font-medium transition-colors ${
              period === "monthly"
                ? "bg-indigo-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setPeriod("annual")}
            className={`flex-1 px-3 py-2 rounded text-sm font-medium transition-colors ${
              period === "annual"
                ? "bg-indigo-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            Annual total (x12)
          </button>
        </div>
      </div>
      </details>

      <button data-testid="calculate-btn" onClick={onCalculate} disabled={loading} className="mt-6 w-full btn-primary py-3 text-lg">
        {loading ? "Calculating..." : "Show prices"}
      </button>
    </div>
  );
};

export default OptionsPanel;
