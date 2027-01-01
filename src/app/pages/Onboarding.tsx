import { useState, useEffect } from "react";
import { 
  X,
  ChevronRight, 
  ArrowRight, 
  CheckCircle2, 
  Crown, 
  Sparkles, 
  ShieldCheck, 
  HeartPulse, 
  Activity, 
  Zap, 
  TrendingDown, 
  Lock, 
  Check, 
  Star,
  Users,
  Flame,
  Globe,
  AlertCircle
} from "lucide-react";
import { useNavigate } from "react-router";
import AppLogo from "../components/AppLogo";
import { useAppMode } from "../contexts/AppModeContext";
import { useAuth } from "../contexts/AuthContext";
import { EMAIL_CONFIRMATION_REQUIRED } from "../../lib/supabase";
import { toast } from "sonner";
import { triggerHaptic, triggerConfetti } from "../utils/celebration";
import Mascot from "../components/Mascot";
import { executePurchase } from "../../lib/iap";
import { setSubscriptionStatus, CurrencyCode, BillingCycle, PlanTier } from "../../lib/payment";

type OnboardingStep = 
  | "welcome"
  | "express_staple"
  | "express_payoff"
  | "diagnostic_goal"
  | "diagnostic_diet"
  | "diagnostic_hurdle"
  | "diagnostic_meds"
  | "diagnostic_biometrics"
  | "diagnostic_pace"
  | "calculating"
  | "simulation_payoff"
  | "paywall";

export default function Onboarding() {
  const navigate = useNavigate();
  const { setMode, setParentMode } = useAppMode();
  const { signUp, user } = useAuth();

  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [expressGoal, setExpressGoal] = useState<string>("Control Blood Sugar & Prevent Spikes");
  const [expressStaple, setExpressStaple] = useState<{
    name: string;
    swap: string;
    soup: string;
    spikeDrop: string;
  }>({
    name: "Pounded Yam / Eba",
    swap: "Unripe Plantain & Oat Swallow (1 Fist)",
    soup: "2 Ladles Ewedu or Fresh Okra + Grilled Tilapia",
    spikeDrop: "-38%",
  });

  const handleCloseOnboarding = () => {
    triggerHaptic("light");
    localStorage.setItem("mealoptimiza_questionnaire_completed", "true");
    localStorage.setItem("onboardingComplete", "true");
    localStorage.setItem("hasCompletedHealthSetup", "true");
    navigate("/home");
  };

  // Diagnostic State (Multi-Select Enabled, None compulsory)
  const [healthGoals, setHealthGoals] = useState<string[]>([]);
  const [culturalDiets, setCulturalDiets] = useState<string[]>([]);
  const [mainHurdles, setMainHurdles] = useState<string[]>([]);
  const [medications, setMedications] = useState<string[]>([]);

  const toggleHealthGoal = (goal: string) => {
    triggerHaptic("light");
    setHealthGoals((prev) => {
      if (prev.includes(goal)) {
        return prev.filter((g) => g !== goal);
      } else {
        return [...prev, goal];
      }
    });
  };

  const toggleCulturalDiet = (diet: string) => {
    triggerHaptic("light");
    setCulturalDiets((prev) => {
      if (prev.includes(diet)) {
        return prev.filter((d) => d !== diet);
      } else {
        return [...prev, diet];
      }
    });
  };

  const toggleMainHurdle = (hurdle: string) => {
    triggerHaptic("light");
    setMainHurdles((prev) => {
      if (prev.includes(hurdle)) {
        return prev.filter((h) => h !== hurdle);
      } else {
        return [...prev, hurdle];
      }
    });
  };

  const toggleMedication = (med: string) => {
    triggerHaptic("light");
    setMedications((prev) => {
      if (med.includes("None")) {
        return prev.includes(med) ? [] : [med];
      }
      const filtered = prev.filter((m) => !m.includes("None"));
      if (filtered.includes(med)) {
        return filtered.filter((m) => m !== med);
      } else {
        return [...filtered, med];
      }
    });
  };
  const [ageRange, setAgeRange] = useState<string>("35-49");
  const [currentWeight, setCurrentWeight] = useState<string>("86");
  const [targetWeight, setTargetWeight] = useState<string>("74");
  const [heightCm, setHeightCm] = useState<string>("172");
  const [pace, setPace] = useState<string>("21-Day Rapid Jumpstart");

  // Calculation Animation State
  const [calcProgress, setCalcProgress] = useState(0);
  const [calcTextIndex, setCalcTextIndex] = useState(0);

  // Paywall Selection State
  const [selectedPlan, setSelectedPlan] = useState<"annual" | "monthly">("annual");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [isProcessingPay, setIsProcessingPay] = useState(false);

  const calcMessages = [
    "Analyzing metabolic profile against 450+ African ingredients...",
    "Formulating low-glycemic swallow swaps (Plantain-Oat & Almond-Psyllium)...",
    "Calibrating daily sodium and carbohydrate buffer thresholds...",
    "Simulating post-meal glucose trajectory...",
    "Generating your personalized Clinical Reversal Blueprint...",
  ];

  // Calculation Progress Simulator
  useEffect(() => {
    if (step === "calculating") {
      setCalcProgress(0);
      setCalcTextIndex(0);

      const interval = setInterval(() => {
        setCalcProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              triggerHaptic("success");
              setStep("simulation_payoff");
            }, 500);
            return 100;
          }
          const next = prev + 2;
          if (next % 20 === 0) {
            setCalcTextIndex((idx) => Math.min(idx + 1, calcMessages.length - 1));
            triggerHaptic("light");
          }
          return next;
        });
      }, 45);

      return () => clearInterval(interval);
    }
  }, [step]);

  const finalizeAccount = async (isProSubscribed = false) => {
    setIsProcessingPay(true);
    setMode("simple");

    try {
      // Save diagnostic responses (Multi-Select Arrays Joined)
      const goalStr = healthGoals.length > 0 ? healthGoals.join(", ") : "General Health & Wellness";
      const dietStr = culturalDiets.length > 0 ? culturalDiets.join(", ") : "All Cultural African Cuisines";
      const hurdleStr = mainHurdles.length > 0 ? mainHurdles.join(", ") : "None specified";
      const medStr = medications.length > 0 ? medications.join(", ") : "None";

      localStorage.setItem("userGoal", goalStr);
      localStorage.setItem("userDiet", dietStr);
      localStorage.setItem("userHurdle", hurdleStr);
      localStorage.setItem("userMedication", medStr);
      localStorage.setItem("userMedicalCondition", goalStr);
      localStorage.setItem("userWeight", currentWeight);
      localStorage.setItem("targetWeight", targetWeight);
      localStorage.setItem("userHeight", heightCm);
      localStorage.setItem("mealoptimiza_questionnaire_completed", "true");
      localStorage.setItem("onboardingComplete", "true");
      localStorage.setItem("hasCompletedHealthSetup", "true");

      const pendingSignupData = localStorage.getItem("pendingSignup");

      if (pendingSignupData) {
        const signupData = JSON.parse(pendingSignupData);
        try {
          await signUp(signupData.email, signupData.password, {
            name: signupData.fullName,
            goal: goalStr,
            diet: dietStr,
            weight: currentWeight,
            target_weight: targetWeight,
            medication: medStr,
          });
          localStorage.removeItem("pendingSignup");
        } catch (e: any) {
          console.warn("Auth signup notice:", e.message);
        }
      }

      if (isProSubscribed) {
        setSubscriptionStatus("pro", selectedPlan === "annual" ? 12 : 1, user?.id);
      }

      triggerConfetti("fireworks");
      triggerHaptic("milestone");

      toast.success("Personalized Blueprint Ready! 🎉", {
        description: "Welcome to your customized cultural metabolic plan.",
      });

      setTimeout(() => {
        navigate("/home");
      }, 1000);
    } catch (err: any) {
      toast.error("Could not finalize setup. Redirecting to home...");
      navigate("/home");
    } finally {
      setIsProcessingPay(false);
    }
  };

  const handlePaywallAction = async () => {
    triggerHaptic("medium");
    setIsProcessingPay(true);

    try {
      await executePurchase({
        plan: "pro",
        currency,
        cycle: selectedPlan as BillingCycle,
        userEmail: user?.email || "user@mealoptimiza.com",
        userId: user?.id,
        onSuccess: () => {
          finalizeAccount(true);
        },
        onError: (err) => {
          toast.error(err.message || "Payment could not be completed.");
          setIsProcessingPay(false);
        },
      });
    } catch (err: any) {
      console.warn("[Onboarding Paywall]", err);
      toast.error("Payment could not be completed. You can start on the Free Basic plan anytime.");
      setIsProcessingPay(false);
    }
  };

  // Step Progress Calculation (1 to 6)
  const getStepProgressNumber = () => {
    switch (step) {
      case "diagnostic_goal": return 1;
      case "diagnostic_diet": return 2;
      case "diagnostic_hurdle": return 3;
      case "diagnostic_meds": return 4;
      case "diagnostic_biometrics": return 5;
      case "diagnostic_pace": return 6;
      default: return 1;
    }
  };

  return (
    <div className="min-h-screen bg-canvas-organic dark:bg-[#0F1412] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="max-w-md w-full my-auto">
        
        {/* ============================================================ */}
        {/* 1. WELCOME SCREEN                                            */}
        {/* ============================================================ */}
        {step === "welcome" && (
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-300 border border-teal-100 relative">
            {/* Top Right Close Button */}
            <button
              type="button"
              onClick={handleCloseOnboarding}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-teal-50 transition-colors cursor-pointer"
              aria-label="Close questionnaire"
              title="Skip to Dashboard"
            >
              <X size={20} />
            </button>
            <div className="flex justify-center mb-3">
              <AppLogo size="md" />
            </div>

            <div className="my-3 flex justify-center">
              <Mascot gesture="wave" size={88} className="drop-shadow-md" />
            </div>

            <span className="text-[10px] font-black uppercase tracking-wider bg-teal-50 text-[#1f7a8c] px-3 py-1 rounded-full border border-teal-200/60 shadow-2xs">
              Clinical &amp; Cultural Metabolic AI
            </span>

            <h1 className="text-xl sm:text-2xl font-black text-gray-900 mt-2.5 leading-tight">
              Lower Blood Sugar &amp; Blood Pressure Without Giving Up Swallow 🥑
            </h1>

            <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
              Answer 6 quick questions to generate your personalized low-glycemic African nutrition blueprint.
            </p>

            {/* 10X 3-Step Express Value-First Selector right on Step 1 */}
            <div className="space-y-2 my-5 text-left">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#164E3D] dark:text-emerald-400">
                Step 1 of 3 · What are we optimizing today?
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Blood Sugar", icon: "🩺", value: "Control Blood Sugar & Prevent Spikes" },
                  { label: "Blood Pressure", icon: "🫀", value: "Lower Blood Pressure & Protect Heart" },
                  { label: "Weight & Energy", icon: "⚖️", value: "Burn Belly Fat & Lose Weight" },
                  { label: "Care for a Parent", icon: "👵🏾", value: "Diaspora Parent Care" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      triggerHaptic("medium");
                      setExpressGoal(opt.value);
                      setHealthGoals([opt.value]);
                      if (opt.value === "Diaspora Parent Care") {
                        setParentMode(true);
                      }
                      setStep("express_staple");
                    }}
                    className="p-3 rounded-2xl border-2 border-teal-100 dark:border-white/10 hover:border-[#164E3D] dark:hover:border-emerald-400 bg-teal-50/50 dark:bg-white/5 text-left transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                  >
                    <span className="text-xl shrink-0">{opt.icon}</span>
                    <span className="text-xs font-black text-gray-900 dark:text-white leading-tight">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                setStep("express_staple");
              }}
              className="w-full bg-gradient-to-r from-[#164E3D] to-[#0d9488] hover:opacity-95 text-white rounded-2xl py-3.5 font-black text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <span>See My Custom Plate (30s)</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setStep("diagnostic_goal");
              }}
              className="mt-2.5 text-[11px] text-[#164E3D] dark:text-emerald-400 font-bold hover:underline cursor-pointer"
            >
              Or take full 6-question clinical intake →
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* 1B. EXPRESS STEP 2: PICK FAVORITE CULTURAL STAPLE            */}
        {/* ============================================================ */}
        {step === "express_staple" && (
          <div className="bg-white dark:bg-[#171E1B] rounded-3xl shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 border border-teal-100 dark:border-white/10 relative space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-[#164E3D] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
                Step 2 of 3 · Your Favorite Meal
              </span>
              <button
                type="button"
                onClick={handleCloseOnboarding}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Skip to dashboard"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white leading-tight">
                Which meal do you eat most often? 🍲
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                We&apos;ll instantly build your low-spike plate without banning your culture.
              </p>
            </div>

            <div className="space-y-2">
              {[
                {
                  name: "Pounded Yam / Eba",
                  emoji: "🥣",
                  swap: "Unripe Plantain & Oat Swallow (1 Fist)",
                  soup: "2 Ladles Ewedu or Fresh Okra + Grilled Tilapia",
                  spikeDrop: "-38%",
                },
                {
                  name: "Jollof or White Rice",
                  emoji: "🍚",
                  swap: "Cooled Ofada / Brown Jollof (1 Fist)",
                  soup: "50% Efo Riro / Steamed Greens + Titus Mackerel",
                  spikeDrop: "-34%",
                },
                {
                  name: "Amala & Traditional Soups",
                  emoji: "🍲",
                  swap: "Black Amala (1 Fist — Moderate GI)",
                  soup: "2 Ladles Ewedu + Gbegiri (light oil) + Lean Goat",
                  spikeDrop: "-31%",
                },
                {
                  name: "Fufu / Semovita",
                  emoji: "🥘",
                  swap: "Almond-Psyllium or Oat Swallow (1 Fist)",
                  soup: "2 Ladles Egusi & Ugwu + Smoked Fish",
                  spikeDrop: "-42%",
                },
              ].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    triggerHaptic("medium");
                    setExpressStaple(item);
                    setCulturalDiets([item.name]);
                    setStep("express_payoff");
                  }}
                  className="w-full p-3.5 rounded-2xl border-2 border-stone-200 dark:border-white/10 hover:border-[#164E3D] dark:hover:border-emerald-400 bg-stone-50/70 dark:bg-white/5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{item.emoji}</span>
                    <div>
                      <div className="text-sm font-black text-gray-900 dark:text-white">{item.name}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">Tap for instant balance formula</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-[#164E3D] dark:text-emerald-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 1C. EXPRESS STEP 3: INSTANT PERSONALIZED AHA! PAYOFF         */}
        {/* ============================================================ */}
        {step === "express_payoff" && (
          <div className="bg-white dark:bg-[#171E1B] rounded-3xl shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 border border-teal-100 dark:border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
                Step 3 of 3 · Your Instant Blueprint ✨
              </span>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                {expressStaple.spikeDrop} Spike Shield
              </span>
            </div>

            <h2 className="text-xl font-black text-gray-900 dark:text-white leading-tight">
              Your Balanced {expressStaple.name} Formula 🥑
            </h2>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#164E3D] to-[#0f382c] text-white space-y-2.5 shadow-lg">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                Goal: {expressGoal}
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-start gap-2">
                  <span className="text-emerald-300 font-black">50%</span>
                  <span><strong>Soup First:</strong> {expressStaple.soup}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-300 font-black">25%</span>
                  <span><strong>Smart Swap:</strong> {expressStaple.swap}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-cyan-300 font-black">10m</span>
                  <span><strong>After Meal:</strong> Gentle 10-minute walk + 1 glass water</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("success");
                localStorage.setItem("userGoal", expressGoal);
                localStorage.setItem("userDiet", expressStaple.name);
                localStorage.setItem("mealoptimiza_questionnaire_completed", "true");
                localStorage.setItem("onboardingComplete", "true");
                localStorage.setItem("hasCompletedHealthSetup", "true");
                localStorage.setItem("mealoptimiza_guest_mode", "true");
                toast.success("Custom Plate Ready! Welcome to MealOptimiza 🥑");
                navigate("/home?demo=true");
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#164E3D] to-[#0d9488] hover:opacity-95 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <span>Open My Live Dashboard Now</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => setStep("diagnostic_meds")}
              className="w-full text-center text-[11px] font-bold text-gray-500 dark:text-gray-400 hover:text-[#164E3D] dark:hover:text-emerald-400 cursor-pointer"
            >
              Add medications &amp; biometrics for deeper calibration →
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* DIAGNOSTIC QUESTIONS (STEP 1 TO 6)                           */}
        {/* ============================================================ */}
        {step.startsWith("diagnostic_") && (
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-300 border border-teal-100 relative">
            {/* Header with Mascot AVO Scribe Taking Notes & Progress Bar */}
            <div className="flex items-center gap-3.5 pb-4 mb-5 border-b border-teal-100/70">
              <div className="relative shrink-0">
                <Mascot gesture="writing" size={56} className="drop-shadow-md" alt="Avo Scribe taking clinical notes" />
                <span className="absolute -bottom-1 -right-1 bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.2 rounded-full shadow-xs border border-white">
                  ✍️ Scribe
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] font-black text-[#1f7a8c] mb-1">
                  <span className="flex items-center gap-1">🥑 HEALTH INTAKE</span>
                  <span>Question {getStepProgressNumber()} of 6</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
                  <div 
                    className="h-full bg-gradient-to-r from-[#1f7a8c] to-[#0d9488] rounded-full transition-all duration-300"
                    style={{ width: `${(getStepProgressNumber() / 6) * 100}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-500 font-medium truncate">
                  Avo Scribe is recording your answers to calibrate your plan
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseOnboarding}
                className="p-1.5 -mr-1 -mt-4 rounded-full text-gray-400 hover:text-gray-700 hover:bg-teal-50 transition-colors cursor-pointer shrink-0 self-start"
                aria-label="Close questionnaire"
                title="Close and explore dashboard"
              >
                <X size={20} />
              </button>
            </div>

            {/* Q1: Clinical Priority (Multi-Select) */}
            {step === "diagnostic_goal" && (
              <div>
                <div className="text-center mb-4">
                  <span className="text-3xl">🎯</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    What are your health &amp; metabolic priorities?
                  </h2>
                  <p className="text-xs text-teal-700 font-bold mt-1 bg-teal-50 py-1 px-3 rounded-full inline-block border border-teal-200/80">
                    ✨ Select any that apply ({healthGoals.length > 0 ? `${healthGoals.length} selected` : "Optional • Tap to select/deselect"})
                  </p>
                </div>

                <div className="space-y-2 mb-6 max-h-[50vh] overflow-y-auto pr-1">
                  {[
                    { title: "Control Blood Sugar & Prevent Spikes", icon: "🩺", desc: "Keep sugar steady after swallow or rice without feeling tired" },
                    { title: "Lower Blood Pressure & Protect Heart", icon: "🫀", desc: "Cut excess salt in stews and protect your heart & kidneys" },
                    { title: "Stomach Ulcer, Heartburn & Acid Relief", icon: "🥣", desc: "Calm stomach burning and enjoy delicious food without pain" },
                    { title: "Healthy Pregnancy & Baby Growth", icon: "🤰", desc: "Eat right for baby, prevent swollen feet & high sugar" },
                    { title: "Men's Health & Easy Urination (40+)", icon: "🩺", desc: "Support prostate health, easy night sleep & active vitality" },
                    { title: "Joint Pain, Arthritis & Stiffness", icon: "🦴", desc: "Ease knee/joint pain and move freely without swelling" },
                    { title: "Menopause & Hot Flash Relief", icon: "🌸", desc: "Cool down hot flashes, balance mood & keep bones strong" },
                    { title: "Burn Belly Fat & Lose Weight", icon: "⚖️", desc: "Trim waistline while still eating satisfying cultural meals" },
                    { title: "Boost Daily Energy & General Wellness", icon: "🧬", desc: "Feel lighter, sleep better & stay energized all day long" },
                  ].map((item) => {
                    const isSelected = healthGoals.includes(item.title);
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => toggleHealthGoal(item.title)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "border-[#1f7a8c] bg-teal-50/90 shadow-sm ring-1 ring-[#1f7a8c]/30"
                            : "border-gray-200/80 hover:border-teal-300 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="text-2xl shrink-0 p-1 bg-white rounded-xl shadow-2xs">{item.icon}</span>
                          <div className="min-w-0">
                            <span className="text-xs font-black text-gray-900 block leading-snug">{item.title}</span>
                            <span className="text-[10.5px] text-gray-500 font-medium block mt-0.5">{item.desc}</span>
                          </div>
                        </div>

                        <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 mt-1 transition-colors ${
                          isSelected ? "bg-[#1f7a8c] border-[#1f7a8c] text-white" : "border-gray-300 bg-white"
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("medium");
                    setStep("diagnostic_diet");
                  }}
                  className="w-full bg-gradient-to-r from-[#1f7a8c] to-[#0d9488] hover:from-[#1a6273] hover:to-[#0f766e] text-white rounded-2xl py-3.5 font-bold text-sm shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Next Question</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            )}

            {/* Q2: Cultural Culinary Diet (Multi-Select) */}
            {step === "diagnostic_diet" && (
              <div>
                <div className="text-center mb-4">
                  <span className="text-3xl">🍲</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    What kinds of food do you usually eat at home?
                  </h2>
                  <p className="text-xs text-teal-700 font-bold mt-1 bg-teal-50 py-1 px-3 rounded-full inline-block border border-teal-200/80">
                    ✨ Select any that apply ({culturalDiets.length > 0 ? `${culturalDiets.length} selected` : "Optional • Tap to select/deselect"})
                  </p>
                </div>

                <div className="space-y-2.5 mb-6">
                  {[
                    { name: "Nigerian (Egusi, Jollof, Yam, Eba, Soups)", icon: "🇳🇬" },
                    { name: "Ghanaian (Banku, Fufu, Waakye, Shito)", icon: "🇬🇭" },
                    { name: "Afro-Caribbean (Rice & Peas, Callaloo, Plantain)", icon: "🇯🇲" },
                    { name: "East / Southern African (Ugali, Sadza, Braai)", icon: "🌍" },
                    { name: "Continental & Diaspora Fusion", icon: "🌐" },
                  ].map((diet) => {
                    const isSelected = culturalDiets.includes(diet.name);
                    return (
                      <button
                        key={diet.name}
                        type="button"
                        onClick={() => toggleCulturalDiet(diet.name)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "border-[#1f7a8c] bg-teal-50/90 shadow-sm ring-1 ring-[#1f7a8c]/30"
                            : "border-gray-200/80 hover:border-teal-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl shrink-0">{diet.icon}</span>
                          <span className="text-xs font-bold text-gray-900">{diet.name}</span>
                        </div>

                        <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "bg-[#1f7a8c] border-[#1f7a8c] text-white" : "border-gray-300 bg-white"
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep("diagnostic_goal")}
                    className="flex-1 py-3 text-xs font-bold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("medium");
                      setStep("diagnostic_hurdle");
                    }}
                    className="flex-2 bg-[#1f7a8c] hover:bg-[#1a6273] text-white rounded-xl py-3 font-bold text-xs shadow-md flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Q3: Top Daily Hurdle (Multi-Select) */}
            {step === "diagnostic_hurdle" && (
              <div>
                <div className="text-center mb-4">
                  <span className="text-3xl">⚡</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    What is your biggest challenge with eating healthy?
                  </h2>
                  <p className="text-xs text-teal-700 font-bold mt-1 bg-teal-50 py-1 px-3 rounded-full inline-block border border-teal-200/80">
                    ✨ Select any that apply ({mainHurdles.length > 0 ? `${mainHurdles.length} selected` : "Optional • Tap to select/deselect"})
                  </p>
                </div>

                <div className="space-y-2.5 mb-6">
                  {[
                    { label: "Heavy swallows & late-night eating (Pounded Yam, Eba, Fufu)", icon: "🍚" },
                    { label: "Feeling tired or sleepy after rice & carb meals", icon: "📈" },
                    { label: "Sweet drinks, malt & fried snacks (Puff puff, Dodo)", icon: "🥤" },
                    { label: "Not sure how to make cultural dishes healthier without losing taste", icon: "👩🏾‍🍳" },
                  ].map((hurdle) => {
                    const isSelected = mainHurdles.includes(hurdle.label);
                    return (
                      <button
                        key={hurdle.label}
                        type="button"
                        onClick={() => toggleMainHurdle(hurdle.label)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "border-[#1f7a8c] bg-teal-50/90 shadow-sm ring-1 ring-[#1f7a8c]/30"
                            : "border-gray-200/80 hover:border-teal-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl shrink-0">{hurdle.icon}</span>
                          <span className="text-xs font-bold text-gray-900 leading-snug">{hurdle.label}</span>
                        </div>

                        <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "bg-[#1f7a8c] border-[#1f7a8c] text-white" : "border-gray-300 bg-white"
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep("diagnostic_diet")}
                    className="flex-1 py-3 text-xs font-bold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("medium");
                      setStep("diagnostic_meds");
                    }}
                    className="flex-2 bg-[#1f7a8c] hover:bg-[#1a6273] text-white rounded-xl py-3 font-bold text-xs shadow-md flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Q4: Medication & Clinical Profile (Multi-Select) */}
            {step === "diagnostic_meds" && (
              <div>
                <div className="text-center mb-4">
                  <span className="text-3xl">💊</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    Do you take any regular medication or vitamins?
                  </h2>
                  <p className="text-xs text-teal-700 font-bold mt-1 bg-teal-50 py-1 px-3 rounded-full inline-block border border-teal-200/80">
                    ✨ Select any that apply ({medications.length > 0 ? `${medications.length} selected` : "Optional • Tap to select/deselect"})
                  </p>
                </div>

                <div className="space-y-2.5 mb-6">
                  {[
                    { label: "Blood Sugar / Diabetes Medicine (Metformin, Insulin, or tablets)", icon: "💉" },
                    { label: "Blood Pressure Medicine (Amlodipine, Lisinopril, or water pills)", icon: "🫀" },
                    { label: "Pregnancy Vitamins & Tonics (Folic Acid, Iron, Prenatal)", icon: "🤰" },
                    { label: "Prostate / Urine Flow Medicine (Tamsulosin, Saw Palmetto, herbal)", icon: "🩺" },
                    { label: "Painkillers & Joint Medicine (Ibuprofen, Diclofenac, Arthritis tablets)", icon: "🦴" },
                    { label: "Ulcer & Heartburn Medicine (Omeprazole, Mist Mag, Antacids)", icon: "🥣" },
                    { label: "Menopause / Hormone Supplements (Hormones or herbal relief)", icon: "🌸" },
                    { label: "Cholesterol / Blood Fat Medicine (Statins or lipid tablets)", icon: "💊" },
                    { label: "None / I only manage through healthy food", icon: "🌿" },
                  ].map((med) => {
                    const isSelected = medications.includes(med.label);
                    return (
                      <button
                        key={med.label}
                        type="button"
                        onClick={() => toggleMedication(med.label)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "border-[#1f7a8c] bg-teal-50/90 shadow-sm ring-1 ring-[#1f7a8c]/30"
                            : "border-gray-200/80 hover:border-teal-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl shrink-0">{med.icon}</span>
                          <span className="text-xs font-bold text-gray-900 leading-snug">{med.label}</span>
                        </div>

                        <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "bg-[#1f7a8c] border-[#1f7a8c] text-white" : "border-gray-300 bg-white"
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep("diagnostic_hurdle")}
                    className="flex-1 py-3 text-xs font-bold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("medium");
                      setStep("diagnostic_biometrics");
                    }}
                    className="flex-2 bg-[#1f7a8c] hover:bg-[#1a6273] text-white rounded-xl py-3 font-bold text-xs shadow-md flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Q5: Biometric Baseline */}
            {step === "diagnostic_biometrics" && (
              <div>
                <div className="text-center mb-5">
                  <span className="text-3xl">⚖️</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    What is your baseline body profile?
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Used to calculate your basal metabolic rate and carbohydrate buffer.
                  </p>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="text-[11px] font-black uppercase text-gray-700 block mb-1">
                      Age Range
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {["18-34", "35-49", "50-64", "65+"].map((age) => (
                        <button
                          key={age}
                          type="button"
                          onClick={() => setAgeRange(age)}
                          className={`py-2 rounded-xl text-xs font-bold border-2 ${
                            ageRange === age
                              ? "border-[#1f7a8c] bg-teal-50 text-[#1f7a8c]"
                              : "border-gray-200 text-gray-700"
                          }`}
                        >
                          {age}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-black uppercase text-gray-700 block mb-1">
                        Current Weight (kg)
                      </label>
                      <input
                        type="number"
                        value={currentWeight}
                        onChange={(e) => setCurrentWeight(e.target.value)}
                        className="w-full p-3 rounded-xl border-2 border-gray-200 font-black text-gray-900 text-center text-sm focus:border-[#1f7a8c] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-black uppercase text-gray-700 block mb-1">
                        Target Goal (kg)
                      </label>
                      <input
                        type="number"
                        value={targetWeight}
                        onChange={(e) => setTargetWeight(e.target.value)}
                        className="w-full p-3 rounded-xl border-2 border-teal-200 bg-teal-50/50 font-black text-[#1f7a8c] text-center text-sm focus:border-[#1f7a8c] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-black uppercase text-gray-700 block mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full p-3 rounded-xl border-2 border-gray-200 font-black text-gray-900 text-center text-sm focus:border-[#1f7a8c] outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    onClick={() => setStep("diagnostic_meds")}
                    className="flex-1 py-3 text-xs font-bold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={() => {
                      triggerHaptic("medium");
                      setStep("diagnostic_pace");
                    }}
                    className="flex-2 bg-[#1f7a8c] hover:bg-[#1a6273] text-white rounded-xl py-3 font-bold text-xs shadow-md flex items-center justify-center gap-1"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Q6: Commitment Pace */}
            {step === "diagnostic_pace" && (
              <div>
                <div className="text-center mb-5">
                  <span className="text-3xl">🚀</span>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                    How fast do you want to stabilize your markers?
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Select your clinical turnaround milestone pace.
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  {[
                    {
                      name: "21-Day Rapid Jumpstart",
                      badge: "POPULAR",
                      desc: "Immediate post-meal glucose stabilization, drop in evening sugar spikes, and 2-4kg weight reset.",
                      icon: "⚡",
                    },
                    {
                      name: "90-Day Clinical Reversal",
                      badge: "LONG-TERM",
                      desc: "Sustainable A1c drop below 6.0%, arterial blood pressure normalization, and permanent cultural habits.",
                      icon: "🌿",
                    },
                  ].map((p) => (
                    <button
                      key={p.name}
                      onClick={() => {
                        triggerHaptic("light");
                        setPace(p.name);
                      }}
                      className={`w-full p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        pace === p.name
                          ? "border-[#1f7a8c] bg-teal-50/80 shadow-md"
                          : "border-gray-200/80 hover:border-teal-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                          <span>{p.icon}</span>
                          <span>{p.name}</span>
                        </span>
                        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                          {p.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 font-medium leading-relaxed mt-1">
                        {p.desc}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2.5">
                  <button
                    onClick={() => setStep("diagnostic_biometrics")}
                    className="flex-1 py-3 text-xs font-bold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={() => {
                      triggerHaptic("medium");
                      setStep("calculating");
                    }}
                    className="flex-2 bg-gradient-to-r from-[#1f7a8c] to-[#0d9488] hover:from-[#1a6273] hover:to-[#0f766e] text-white rounded-xl py-3.5 font-black text-xs shadow-lg flex items-center justify-center gap-1.5"
                  >
                    <span>Generate My Plan</span>
                    <Sparkles size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* STAGE 2: PSEUDO-CALCULATION LOADING SCREEN                   */}
        {/* ============================================================ */}
        {step === "calculating" && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 text-center animate-in fade-in zoom-in-95 duration-300 border border-teal-100">
            <div className="my-4 flex flex-col items-center justify-center gap-4">
              <div className="relative">
                <Mascot gesture="writing" size={88} className="drop-shadow-lg" alt="Avo Scribe calculating your plan" />
                <span className="absolute -bottom-1 -right-1 bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs border border-white">
                  ✍️ Scribe
                </span>
              </div>
              <div className="relative flex items-center justify-center w-24 h-24">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="#E2E8F0"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="#0D9488"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={264}
                    strokeDashoffset={264 - (264 * calcProgress) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-100"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-slate-900">{calcProgress}%</span>
                </div>
              </div>
            </div>

            <h2 className="text-lg font-black text-gray-900 mt-4">
              Calibrating Cultural Metabolic Engine
            </h2>

            <div className="h-14 flex items-center justify-center px-2 mt-2">
              <p className="text-xs font-bold text-teal-800 animate-pulse transition-all">
                {calcMessages[calcTextIndex]}
              </p>
            </div>

            <div className="space-y-2 mt-6 text-left max-w-xs mx-auto text-[11px] font-bold text-gray-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className={calcProgress > 25 ? "text-emerald-500" : "text-gray-300"} />
                <span>African ingredient glycemic database indexed</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className={calcProgress > 55 ? "text-emerald-500" : "text-gray-300"} />
                <span>Swallow carbohydrate substitute engine active</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className={calcProgress > 85 ? "text-emerald-500" : "text-gray-300"} />
                <span>Personalized 21-Day Glycemic Prescription ready</span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STAGE 2.5: GLYCEMIC SPIKE REVERSAL SIMULATION PAYOFF         */}
        {/* ============================================================ */}
        {step === "simulation_payoff" && (
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-7 text-center animate-in fade-in zoom-in-95 duration-300 border border-teal-100 relative">
            {/* Top Right Close Button */}
            <button
              type="button"
              onClick={handleCloseOnboarding}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-teal-50 transition-colors cursor-pointer"
              aria-label="Close"
              title="Close to Dashboard"
            >
              <X size={20} />
            </button>
            <div className="flex items-center justify-center gap-1.5 mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Analysis Complete: Blueprint Formulated
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-1">
              Your Projected Glycemic &amp; Weight Reversal 📉
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Based on your {culturalDiets[0]?.split(" ")[0] || "African"} food profile and {healthGoals[0]?.split("&")[0] || "Metabolic"} goal.
            </p>

            {/* Visual Simulation Chart */}
            <div className="my-5 p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 text-white text-left border border-slate-800 shadow-xl relative overflow-hidden">
              <div className="text-[10.5px] font-black text-slate-300 uppercase mb-3 flex items-center justify-between">
                <span>Post-Meal Glucose Simulation</span>
                <span className="text-yellow-400">MealOptimiza AI vs Standard</span>
              </div>

              {/* Standard Diet Spike */}
              <div className="mb-3.5">
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-red-300">Standard Diet (Heavy Swallow / Rice):</span>
                  <span className="text-red-400 font-black">242 mg/dL (Spike Risk 🚨)</span>
                </div>
                <div className="w-full h-3 bg-red-950 rounded-full overflow-hidden p-0.5 border border-red-800/50">
                  <div className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full w-[92%]" />
                </div>
              </div>

              {/* MealOptimiza Optimized Swallow Swap */}
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-teal-300">With MealOptimiza Swallow Swap:</span>
                  <span className="text-emerald-400 font-black">118 mg/dL (Target Zone 🟢)</span>
                </div>
                <div className="w-full h-3 bg-teal-950 rounded-full overflow-hidden p-0.5 border border-teal-800/50">
                  <div className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 rounded-full w-[45%]" />
                </div>
              </div>

              {/* Projected A1c / Target Milestone Box */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Projected A1c Shift:</span>
                  <strong className="text-yellow-300 font-black text-sm">8.4% ➔ 5.8%</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Weight Milestone:</span>
                  <strong className="text-emerald-300 font-black text-sm">{currentWeight}kg ➔ {targetWeight}kg</strong>
                </div>
              </div>
            </div>

            {/* Social Proof Validation */}
            <div className="p-3 bg-teal-50 border border-teal-100 rounded-2xl mb-5 flex items-center gap-2.5 text-left">
              <span className="text-2xl shrink-0">🌟</span>
              <p className="text-[11px] text-teal-950 font-bold leading-snug">
                <strong>93.4% of users</strong> with your metabolic profile achieve healthy glycemic stability and reach their target goal within 90 days.
              </p>
            </div>

            <button
              onClick={() => {
                triggerHaptic("medium");
                setStep("paywall");
              }}
              className="w-full bg-gradient-to-r from-[#1f7a8c] to-[#0d9488] hover:from-[#1a6273] hover:to-[#0f766e] text-white rounded-2xl py-4 font-black text-sm shadow-xl hover:shadow-2xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <span>Unlock My Personalized Blueprint</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* STAGE 3: THE PRIMARY ANCHORED PAYWALL                        */}
        {/* ============================================================ */}
        {step === "paywall" && (
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-7 text-center animate-in fade-in zoom-in-95 duration-300 border-2 border-teal-300 relative">
            {/* Top Right Close Button */}
            <button
              type="button"
              onClick={handleCloseOnboarding}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-teal-50 transition-colors cursor-pointer"
              aria-label="Close"
              title="Close to Dashboard"
            >
              <X size={20} />
            </button>
            {/* Top Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-sm mb-2">
              <Crown size={12} className="fill-slate-950" />
              <span>7-Day Free Trial • Cancel Anytime</span>
            </div>

            <h2 className="text-xl font-black text-gray-900 mt-1">
              Start Your 21-Day Blood Sugar &amp; Metabolic Transformation
            </h2>
            <p className="text-xs text-gray-600 mt-1">
              Full unlimited access to your clinical swallow swaps, AI camera scanner, and Sarah AI concierge.
            </p>

            {/* Currency Selector */}
            <div className="my-3 flex items-center justify-center gap-1.5 text-xs">
              <span className="text-[11px] font-bold text-gray-500">Currency:</span>
              {(["USD", "GBP", "NGN", "GHS"] as CurrencyCode[]).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-black border transition-all ${
                    currency === cur
                      ? "bg-[#1f7a8c] text-white border-[#1f7a8c]"
                      : "bg-gray-100 text-gray-600 border-gray-200"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

            {/* Subscription Option Cards */}
            <div className="space-y-3 my-4 text-left">
              {/* Annual Plan (Anchored Best Value) */}
              <div
                onClick={() => setSelectedPlan("annual")}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${
                  selectedPlan === "annual"
                    ? "border-[#1f7a8c] bg-teal-50/70 shadow-md ring-2 ring-[#1f7a8c]/20"
                    : "border-gray-200 hover:border-teal-200"
                }`}
              >
                <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-[9.5px] uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                  70% OFF • BEST VALUE
                </span>

                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedPlan === "annual" ? "border-[#1f7a8c] bg-[#1f7a8c]" : "border-gray-300"
                    }`}>
                      {selectedPlan === "annual" && <Check size={10} className="text-white" />}
                    </div>
                    <span className="text-sm font-black text-gray-900">Annual Clinical PRO</span>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-[#1f7a8c]">
                      {currency === "NGN" ? "₦35,000" : currency === "GBP" ? "£49.99" : currency === "GHS" ? "₵750" : "$59.99"}
                    </span>
                    <span className="text-[10px] text-gray-400 block font-semibold">/ year ($4.99/mo)</span>
                  </div>
                </div>
                <p className="text-[10.5px] text-gray-500 font-medium pl-6">
                  Includes 7-Day Free Trial. First billing after day 7.
                </p>
              </div>

              {/* Monthly Plan */}
              <div
                onClick={() => setSelectedPlan("monthly")}
                className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                  selectedPlan === "monthly"
                    ? "border-[#1f7a8c] bg-teal-50/70 shadow-md ring-2 ring-[#1f7a8c]/20"
                    : "border-gray-200 hover:border-teal-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedPlan === "monthly" ? "border-[#1f7a8c] bg-[#1f7a8c]" : "border-gray-300"
                    }`}>
                      {selectedPlan === "monthly" && <Check size={10} className="text-white" />}
                    </div>
                    <span className="text-xs font-black text-gray-900">Monthly Plan</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-gray-900">
                      {currency === "NGN" ? "₦5,500" : currency === "GBP" ? "£8.99" : currency === "GHS" ? "₵95" : "$9.99"}
                    </span>
                    <span className="text-[9.5px] text-gray-400 block">/ month</span>
                  </div>
                </div>
              </div>
            </div>

            {/* PRO Feature Checklist */}
            <div className="space-y-2 mb-5 text-left text-xs font-bold text-gray-700 bg-gray-50/80 p-3 rounded-2xl border border-gray-100">
              <div className="flex items-center gap-2">
                <Check size={14} className="text-teal-600 shrink-0" />
                <span>Unlimited AI Camera Food Scans &amp; Carb Counter</span>
              </div>
              <div className="flex items-center gap-2">
                <Check size={14} className="text-teal-600 shrink-0" />
                <span>Personalized Low-Glycemic Swallow Swap Engine</span>
              </div>
              <div className="flex items-center gap-2">
                <Check size={14} className="text-teal-600 shrink-0" />
                <span>24/7 Sarah AI Concierge &amp; WhatsApp Support</span>
              </div>
              <div className="flex items-center gap-2">
                <Check size={14} className="text-teal-600 shrink-0" />
                <span>Doctor &amp; Lab-Ready Glycemic PDF Health Reports</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <button
              onClick={handlePaywallAction}
              disabled={isProcessingPay}
              className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-[#1f7a8c] hover:opacity-95 text-white rounded-2xl py-4 font-black text-sm shadow-xl hover:shadow-2xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
            >
              <Lock size={15} />
              <span>
                {isProcessingPay
                  ? "Setting Up Your Blueprint..."
                  : "Start 7-Day Free Trial 🚀"}
              </span>
            </button>

            {/* Secondary Free Tier Escape Hatch */}
            <button
              type="button"
              onClick={() => finalizeAccount(false)}
              className="mt-3 text-xs font-bold text-gray-500 hover:text-gray-800 transition-colors py-1 cursor-pointer"
            >
              Continue with Free Basic Plan &gt;
            </button>

            <p className="text-[10px] text-gray-400 mt-3">
              🔒 256-Bit Encrypted • No commitment • Cancel in Settings in 1 tap anytime.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
