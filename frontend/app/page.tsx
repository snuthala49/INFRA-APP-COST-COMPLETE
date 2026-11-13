"use client";
import React, { useState } from "react";
import ProviderCard from "../components/ProviderCard";
import OptionsPanel from "../components/OptionsPanel";
import PricingTable from "../components/PricingTable";
import DatabaseCostingPanel from "../components/DatabaseCostingPanel";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import AboutSection from "../components/AboutSection";
import ContactSection from "../components/ContactSection";
import ReleaseUpdates from "../components/ReleaseUpdates";
import Footer from "../components/Footer";
import { parseQuantity } from "../lib/quantity.mjs";

interface CostResult {
  provider: string;
  total: number;
  note?: string;
  currency?: string;
  pricing_model?: string;
  instance_count?: number;
  breakdown?: { [k: string]: number };
  assumptions?: string;
  price_provenance?: {
    source: string;
    region: string | null;
    region_status: string;
    last_updated: string | null;
  };
  selected_instance?: {
    sku?: string;
    type: string;
    vcpu: number;
    memory_gb: number;
    count?: number;
    price_per_hour?: number;
    price_per_month?: number;
    category?: string;
    description?: string;
  };
}

type ProviderKey = "aws" | "azure" | "gcp";

type TabKey = "product" | "network" | "database" | "about" | "contact";

function sendAnalytics(apiBase: string, event: "page_view" | "estimate_created") {
  if (typeof navigator === "undefined" || navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  void fetch(`${apiBase}/api/analytics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => undefined);
}

export default function Home() {
  const [cpu, setCpu] = useState("");
  const [ram, setRam] = useState("");
  const [storage, setStorage] = useState("");
  const [networkIngress, setNetworkIngress] = useState("");
  const [networkEgress, setNetworkEgress] = useState("");
  const [networkCrossRegion, setNetworkCrossRegion] = useState("");
  const [networkSourceRegion, setNetworkSourceRegion] = useState("");
  const [networkDestinationRegion, setNetworkDestinationRegion] = useState("");
  const [backup, setBackup] = useState("");
  const [selectedSkus, setSelectedSkus] = useState<Record<ProviderKey, string | null>>({ aws: null, azure: null, gcp: null });
  const [pricingModel, setPricingModel] = useState<"on_demand" | "reserved_1yr" | "reserved_3yr" | "spot">("on_demand");
  const [instanceCount, setInstanceCount] = useState("");
  const [storageTypes, setStorageTypes] = useState<Record<ProviderKey, string>>({
    aws: "gp3",
    azure: "standard_ssd",
    gcp: "balanced_pd",
  });

  const [results, setResults] = useState<CostResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [period, setPeriod] = useState<'monthly'|'annual'>('monthly');
  const [activeTab, setActiveTab] = useState<TabKey>("product");
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const inputsVersionRef = React.useRef(0);
  const periodMultiplier = period === 'monthly' ? 1 : 12;

  React.useEffect(() => {
    inputsVersionRef.current += 1;
    setResults([]);
    setErrorMessage(null);
  }, [cpu, ram, storage, networkIngress, networkEgress, networkCrossRegion, networkSourceRegion, networkDestinationRegion, backup, instanceCount, selectedSkus, pricingModel, storageTypes]);

  const scrollToSection = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === "network") {
      const advancedOptions = document.getElementById("advanced-options") as HTMLDetailsElement | null;
      if (advancedOptions) advancedOptions.open = true;
    }
    const target = document.getElementById(tab);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };


  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  const API_BASE = process.env.NODE_ENV === "production"
    ? ""
    : (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000");
  React.useEffect(() => {
    sendAnalytics(API_BASE, "page_view");
  }, [API_BASE]);
  const pricingModelLabels: Record<string, string> = {
    on_demand: "On-Demand",
    reserved_1yr: "1-Yr Reserved",
    reserved_3yr: "3-Yr Reserved",
    spot: "Spot",
    baseline: "Baseline (TCO)",
  };
  const providerOrder = ["aws", "azure", "gcp", "onprem", "kubernetes"] as const;
  const normalizeProvider = (provider: string) => provider.toLowerCase().replace(/[^a-z]/g, "");
  const providerIndex = (provider: string) => {
    const idx = providerOrder.indexOf(normalizeProvider(provider) as (typeof providerOrder)[number]);
    return idx === -1 ? providerOrder.length : idx;
  };

  const handleCalculate = async () => {
    const calculationVersion = inputsVersionRef.current;
    setErrorMessage(null);
    try {
      const cpuValue = parseQuantity(cpu, "vCPU");
      const ramValue = parseQuantity(ram, "RAM");
      const storageValue = parseQuantity(storage, "Storage");
      const countValue = instanceCount.trim() ? parseQuantity(instanceCount, "Instance count") : 1;
      if (!Number.isInteger(cpuValue)) throw new Error("vCPU must be a whole number");
      if (!Number.isInteger(countValue) || countValue < 1 || countValue > 500) {
        throw new Error("Instance count must be a whole number from 1 to 500");
      }
      const ingressValue = parseQuantity(networkIngress, "Ingress", true);
      const egressValue = parseQuantity(networkEgress, "Egress", true);
      const crossRegionValue = parseQuantity(networkCrossRegion, "Cross-region transfer", true);
      const backupValue = parseQuantity(backup, "Backup", true);
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/calculate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cpu: cpuValue,
          ram: ramValue,
          storage: storageValue,
          network_ingress_gb_month: ingressValue,
          network_egress_gb_month: egressValue,
          network_cross_region_gb_month: crossRegionValue,
          network_source_region: networkSourceRegion,
          network_destination_region: networkDestinationRegion,
          backup: backupValue,
          aws_sku: selectedSkus.aws,
          azure_sku: selectedSkus.azure,
          gcp_sku: selectedSkus.gcp,
          pricing_model: pricingModel,
          instance_count: countValue,
          aws_storage_type: storageTypes.aws,
          azure_storage_type: storageTypes.azure,
          gcp_storage_type: storageTypes.gcp,
        }),
      });
      const data = await res.json();
      if (calculationVersion !== inputsVersionRef.current) return;
      if (!res.ok) {
        const details = Array.isArray(data.details)
          ? data.details.map((detail: { msg?: string }) => detail.msg).filter(Boolean).join("; ")
          : data.details;
        throw new Error(details || data.error || "Calculation failed");
      }
      const arr = [data.aws, data.azure, data.gcp, data.onprem, data.kubernetes];
      const normalized = arr.map((r: any) => ({
        ...r,
        total: typeof r.total === "number" ? r.total : Number(r.total || 0),
        currency: r.currency || "USD",
      })).sort((a: any, b: any) => providerIndex(a.provider) - providerIndex(b.provider));
      setResults(normalized);
      sendAnalytics(API_BASE, "estimate_created");
    } catch (err) {
      console.error(err);
      if (calculationVersion === inputsVersionRef.current) {
        setErrorMessage(err instanceof Error ? err.message : "Unable to calculate costs");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.18),transparent_40%),radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.12),transparent_35%)]">
      <Navbar activeTab={activeTab} onTabClick={scrollToSection} />
      <Hero onTryCalculator={() => scrollToSection("product")} onLearnMore={() => scrollToSection("about")} />

      <section id="product" className="max-w-6xl mx-auto px-4 py-8 scroll-mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <OptionsPanel
              apiBase={API_BASE}
              cpu={cpu}
              ram={ram}
              storage={storage}
              networkIngress={networkIngress}
              networkEgress={networkEgress}
              networkCrossRegion={networkCrossRegion}
              networkSourceRegion={networkSourceRegion}
              networkDestinationRegion={networkDestinationRegion}
              backup={backup}
              instanceCount={instanceCount}
              pricingModel={pricingModel}
              selectedSkus={selectedSkus}
              storageTypes={storageTypes}
              setCpu={setCpu}
              setRam={setRam}
              setStorage={setStorage}
              setNetworkIngress={setNetworkIngress}
              setNetworkEgress={setNetworkEgress}
              setNetworkCrossRegion={setNetworkCrossRegion}
              setNetworkSourceRegion={setNetworkSourceRegion}
              setNetworkDestinationRegion={setNetworkDestinationRegion}
              setBackup={setBackup}
              setInstanceCount={setInstanceCount}
              setPricingModel={setPricingModel}
              setSelectedSkus={setSelectedSkus}
              setStorageTypes={setStorageTypes}
              period={period}
              setPeriod={setPeriod}
              onCalculate={handleCalculate}
              loading={loading}
            />
          </div>

          <div className="lg:col-span-3 bg-slate-900/65 border border-slate-800 rounded-2xl p-4">
            {errorMessage ? <div role="alert" className="mb-4 rounded-md border border-red-400/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">{errorMessage}</div> : null}
            {results.length > 0 ? (
              <>
                {(() => {
                  const cheapestResult = results.reduce((min, current) =>
                    current.total < min.total ? current : min
                  );
                  const cheapestPricingModel = ["kubernetes", "onprem"].includes(cheapestResult.provider.toLowerCase())
                    ? "baseline"
                    : (cheapestResult.pricing_model || pricingModel);
                  return (
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm text-slate-400">Cheapest option</div>
                    <div className="text-lg font-semibold text-cyan-300">{cheapestResult.provider} — {new Intl.NumberFormat(undefined, {style:'currency', currency: cheapestResult.currency}).format(cheapestResult.total * periodMultiplier)}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {cheapestResult.selected_instance?.sku || cheapestResult.selected_instance?.type || "Smart Match"} • {pricingModelLabels[cheapestPricingModel]}
                    </div>
                  </div>
                  <div className="text-sm text-slate-400">Comparisons: {results.length}</div>
                </div>
                  );
                })()}

                <PricingTable results={results} multiplier={periodMultiplier} period={period} />

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-300">Provider Details</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={scrollLeft}
                        className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 shadow-md hover:shadow-lg flex items-center justify-center transition-all hover:scale-110 text-slate-200"
                        aria-label="Scroll left"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      <button
                        onClick={scrollRight}
                        className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 shadow-md hover:shadow-lg flex items-center justify-center transition-all hover:scale-110 text-slate-200"
                        aria-label="Scroll right"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <div
                      ref={scrollContainerRef}
                      className="flex gap-3 overflow-x-auto py-2 px-1 scroll-smooth snap-x snap-mandatory"
                      style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                        WebkitOverflowScrolling: 'touch'
                      }}
                    >
                      {results.map((r, idx) => (
                        <div key={idx} className="flex-shrink-0 basis-full sm:basis-1/2 snap-start">
                          <ProviderCard
                            provider={r.provider}
                            total={Math.round(r.total * periodMultiplier * 100) / 100}
                            multiplier={periodMultiplier}
                            period={period}
                            currency={r.currency}
                            breakdown={r.breakdown}
                            cheapest={r.total === Math.min(...results.map((x) => x.total))}
                            assumptions={r.assumptions}
                            price_provenance={r.price_provenance}
                            selected_instance={r.selected_instance}
                            pricing_model={
                              ["kubernetes", "onprem"].includes(r.provider.toLowerCase())
                                ? "baseline"
                                : (r.pricing_model || pricingModel)
                            }
                            instance_count={r.instance_count || Number(instanceCount) || 1}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="text-center mt-3 text-xs text-slate-400 font-medium">
                    ← Swipe or use arrows to see all {results.length} providers →
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-400">No results yet — enter values and press Calculate</div>
            )}
          </div>
        </div>
      </section>

      <DatabaseCostingPanel apiBase={API_BASE} />
      <AboutSection />
      <ContactSection />
      <ReleaseUpdates apiBase={API_BASE} />
      <Footer />
    </div>
  );
}
