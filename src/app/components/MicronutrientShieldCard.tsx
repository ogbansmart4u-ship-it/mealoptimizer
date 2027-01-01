import React, { useState, useMemo } from "react";
import {
  Sun,
  ShieldCheck,
  Zap,
  Globe,
  AlertTriangle,
  CheckCircle2,
  Info,
  Pill,
  Sparkles,
  ChevronRight,
  Droplets,
  HeartPulse,
} from "lucide-react";
import { useUser } from "../contexts/UserContext";
import { triggerHaptic } from "../utils/celebration";

export type DiasporaClimateRegion = "uk" | "us_north" | "canada" | "europe" | "africa_tropical" | "caribbean";

interface RegionClimateData {
  id: DiasporaClimateRegion;
  label: string;
  flag: string;
  uvIndexStatus: "Extremely Low (< 2)" | "Moderate (3-5)" | "Peak Tropical (8-11+)";
  melaninD3SynthesisRisk: "Severe Winter Deficiency (90% Reduction)" | "Moderate Deficiency" | "Optimal Cutaneous Synthesis";
  recommendedD3DailyIu: number;
  d3RecommendationReason: string;
}

const REGION_CLIMATE_MAP: Record<DiasporaClimateRegion, RegionClimateData> = {
  uk: {
    id: "uk",
    label: "United Kingdom (UK)",
    flag: "🇬🇧",
    uvIndexStatus: "Extremely Low (< 2)",
    melaninD3SynthesisRisk: "Severe Winter Deficiency (90% Reduction)",
    recommendedD3DailyIu: 3000,
    d3RecommendationReason: "Solar zenith angle between October and April produces zero cutaneous D3 synthesis. Melanin in Black skin filters 90%+ of weak UV-B rays.",
  },
  canada: {
    id: "canada",
    label: "Canada (High Latitude)",
    flag: "🇨🇦",
    uvIndexStatus: "Extremely Low (< 2)",
    melaninD3SynthesisRisk: "Severe Winter Deficiency (90% Reduction)",
    recommendedD3DailyIu: 4000,
    d3RecommendationReason: "High latitude limits UV-B year-round. Higher dosage required to maintain 25(OH)D blood levels above 40 ng/mL for insulin sensitivity.",
  },
  us_north: {
    id: "us_north",
    label: "United States (Northern / Midwest)",
    flag: "🇺🇸",
    uvIndexStatus: "Extremely Low (< 2)",
    melaninD3SynthesisRisk: "Severe Winter Deficiency (90% Reduction)",
    recommendedD3DailyIu: 3000,
    d3RecommendationReason: "Cold winters and indoor lifestyle drop systemic 25(OH)D levels, increasing insulin resistance and fatigue.",
  },
  europe: {
    id: "europe",
    label: "Continental Europe",
    flag: "🇪🇺",
    uvIndexStatus: "Extremely Low (< 2)",
    melaninD3SynthesisRisk: "Moderate Deficiency",
    recommendedD3DailyIu: 2500,
    d3RecommendationReason: "Seasonal reduction in sunshine impairs immune surveillance and arterial nitric oxide production.",
  },
  africa_tropical: {
    id: "africa_tropical",
    label: "West / Central / East Africa",
    flag: "🇳🇬",
    uvIndexStatus: "Peak Tropical (8-11+)",
    melaninD3SynthesisRisk: "Optimal Cutaneous Synthesis",
    recommendedD3DailyIu: 1000,
    d3RecommendationReason: "High ambient UV index year-round provides baseline cutaneous synthesis; maintenance dose supports endocrine and pancreatic beta-cell function.",
  },
  caribbean: {
    id: "caribbean",
    label: "Caribbean & Tropical Diaspora",
    flag: "🇯🇲",
    uvIndexStatus: "Peak Tropical (8-11+)",
    melaninD3SynthesisRisk: "Optimal Cutaneous Synthesis",
    recommendedD3DailyIu: 1000,
    d3RecommendationReason: "Abundant tropical sunlight maintains circulating D3; focus on dietary co-factors like magnesium and K2.",
  }
};

export default function MicronutrientShieldCard() {
  const { profile } = useUser();
  
  // Auto-detect default region from profile location or fallback to UK/US diaspora
  const [selectedRegion, setSelectedRegion] = useState<DiasporaClimateRegion>(() => {
    const loc = (profile?.location || "").toLowerCase();
    if (loc.includes("uk") || loc.includes("london") || loc.includes("england") || loc.includes("britain")) return "uk";
    if (loc.includes("canada") || loc.includes("toronto") || loc.includes("ontario")) return "canada";
    if (loc.includes("us") || loc.includes("america") || loc.includes("york") || loc.includes("texas")) return "us_north";
    if (loc.includes("nigeria") || loc.includes("ghana") || loc.includes("africa")) return "africa_tropical";
    return "uk";
  });

  const climateData = REGION_CLIMATE_MAP[selectedRegion];

  // Evaluate Metformin & B12 malabsorption risk
  const isTakingMetformin = useMemo(() => {
    const meds = (profile?.medications || "").toLowerCase();
    const cond = (profile?.medicalCondition || "").toLowerCase();
    return meds.includes("metformin") || meds.includes("glucophage") || cond.includes("diabet");
  }, [profile]);

  const [showScience, setShowScience] = useState(false);

  return (
    <div className="bg-white dark:bg-[#171E1B] rounded-3xl p-5 border border-stone-200/80 dark:border-white/10 shadow-xs space-y-4">
      {/* Header with Title & Region Picker */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-200/80 dark:border-amber-800/50 shrink-0">
            <Sun size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase font-black tracking-wider text-[#164E3D] dark:text-emerald-400">
                Micronutrient Shield
              </span>
              <span className="text-[10px] bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                D3 &amp; B12
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug mt-0.5">
              Diaspora Vitamin D3 &amp; B12 Bio-Shield
            </h3>
          </div>
        </div>
      </div>

      {/* Region Selector Pills */}
      <div>
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
          Your Living Climate:
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {(Object.keys(REGION_CLIMATE_MAP) as DiasporaClimateRegion[]).map((regKey) => {
            const item = REGION_CLIMATE_MAP[regKey];
            const isSelected = selectedRegion === regKey;
            return (
              <button
                key={regKey}
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setSelectedRegion(regKey);
                }}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isSelected
                    ? "bg-[#164E3D] text-white shadow-xs"
                    : "bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100"
                }`}
              >
                <span>{item.flag}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Flattened Scannable Summary Grid (No triple-nested boxes!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Vitamin D3 Card */}
        <div className="bg-amber-50/60 dark:bg-amber-950/25 rounded-2xl p-3.5 border border-amber-200/70 dark:border-amber-800/40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Sun size={15} className="text-amber-500 shrink-0" />
              <span>Vitamin D3 Target</span>
            </span>
            <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100 whitespace-nowrap">
              {climateData.recommendedD3DailyIu.toLocaleString()} IU / day
            </span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
            <strong>Best African Sources:</strong> Titus (Mackerel), Sardines (~570 IU) &amp; Egg Yolks + Sautéed Ugwu.
          </p>
        </div>

        {/* Vitamin B12 Card */}
        <div className="bg-teal-50/60 dark:bg-teal-950/25 rounded-2xl p-3.5 border border-teal-200/70 dark:border-teal-800/40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-teal-950 dark:text-teal-200 flex items-center gap-1.5">
              <Pill size={15} className="text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Vitamin B12 Shield</span>
            </span>
            <span
              className={`text-[10.5px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${
                isTakingMetformin
                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200"
                  : "bg-teal-100 text-teal-900 dark:bg-teal-900/80 dark:text-teal-100"
              }`}
            >
              {isTakingMetformin ? "Metformin Check ⚠️" : "500+ pg/mL"}
            </span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
            <strong>Best African Sources:</strong> Steamed Tilapia, Catfish (2.5–4 mcg), Fermented Iru &amp; Fortified Pap.
          </p>
        </div>
      </div>

      {/* Progressive Disclosure for Clinical Science */}
      <div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            setShowScience((s) => !s);
          }}
          className="text-xs font-bold text-[#164E3D] dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Info size={13} />
          <span>{showScience ? "Hide clinical science ▲" : "Why melanin & climate matter ▼"}</span>
        </button>
        {showScience && (
          <div className="mt-2 pt-2 border-t border-stone-200/70 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
            <p>
              <strong>Vitamin D3 ({climateData.label}):</strong> {climateData.d3RecommendationReason}
            </p>
            <p>
              <strong>Vitamin B12:</strong>{" "}
              {isTakingMetformin
                ? "Metformin can reduce B12 absorption over time; routine monitoring helps protect nerve health and energy."
                : "Supports nerve health, red blood cells, and steady cellular energy."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
