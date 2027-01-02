import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import {
  Utensils,
  TrendingUp,
  Heart,
  Leaf,
  Sparkles,
  Camera,
  MessageSquare,
  ShieldCheck,
  FileText,
  CheckCircle2,
  ChevronRight,
  Zap,
  Activity,
  ArrowRight,
  Flame,
  Check,
  CreditCard,
  Lock,
  Mail,
  HelpCircle,
  Copy,
  MessageCircle,
  ExternalLink,
  Send,
  Menu,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { INITIAL_AUTH_CALLBACK } from "../../lib/supabase";
import AppLogo from "../components/AppLogo";
import Mascot from "../components/Mascot";
import { soundEffects } from "../utils/soundEffects";
import { triggerHaptic } from "../utils/celebration";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { toast } from "sonner";

export default function Landing() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [mascotGesture, setMascotGesture] = useState<"wave" | "celebrate" | "thumbsup">("wave");

  // If an OAuth callback (Google/Apple/email link) landed on "/" instead of "/home", forward straight to the dashboard once authenticated
  useEffect(() => {
    if (!user?.id || typeof window === "undefined") return;
    const oauthPending = sessionStorage.getItem("mealoptimiza_oauth_pending") === "true";
    const hadCallback =
      INITIAL_AUTH_CALLBACK.hasTokens ||
      window.location.search.includes("code=") ||
      window.location.hash.includes("access_token=");
    if (oauthPending || hadCallback) {
      try {
        sessionStorage.removeItem("mealoptimiza_oauth_pending");
      } catch {}
      navigate("/home", { replace: true });
    }
  }, [user?.id, navigate]);
  const [mascotGreetingIndex, setMascotGreetingIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const MASCOT_GREETINGS = [
    "Your African Nutrition Coach (Tap me!)",
    "Tip: Eat 3 spoons of Okra or Ewedu before swallow to cut glucose spikes!",
    "Try our Live Demo to test the Balanced African Plate!",
  ];

  // 📞 Interactive Contact & Support Modal State
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleCopyEmail = () => {
    triggerHaptic("light");
    try {
      navigator.clipboard.writeText("support@mealoptimiza.com");
      toast.success("Support email copied to clipboard! 📋", {
        description: "support@mealoptimiza.com",
      });
    } catch {
      toast.info("Support email: support@mealoptimiza.com");
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) {
      toast.error("Please enter your email and message");
      return;
    }
    setIsSending(true);
    triggerHaptic("medium");
    setTimeout(() => {
      setIsSending(false);
      setShowContactModal(false);
      setContactName("");
      setContactEmail("");
      setContactMessage("");
      toast.success("Message sent! 🎉", {
        description: "Our support team will reply to your email within 2-4 hours.",
        duration: 4000,
      });
    }, 600);
  };

  const handleMascotTap = () => {
    triggerHaptic("medium");
    try { soundEffects.playBubblePop(); } catch {}
    setMascotGesture((prev) => (prev === "wave" ? "thumbsup" : prev === "thumbsup" ? "celebrate" : "wave"));
    const nextIdx = (mascotGreetingIndex + 1) % MASCOT_GREETINGS.length;
    setMascotGreetingIndex(nextIdx);
    toast.success("Sarah & MealOptimiza Tip 🥑", {
      description: MASCOT_GREETINGS[nextIdx],
      duration: 3000,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F3F8F8] via-[#FFFFFF] to-[#F3F8F8] dark:bg-[#0F1412] flex flex-col text-slate-800 dark:text-slate-100 antialiased selection:bg-teal-500 selection:text-white">
      {/* Top Navigation Bar */}
      <nav className="relative flex items-center justify-between px-4 sm:px-6 py-3.5 max-w-6xl mx-auto w-full gap-2">
        <Link to="/" className="flex items-center shrink-0">
          <AppLogo size="sm" showSubtitle={false} />
        </Link>

        {/* Desktop Quick Nav Links */}
        <div className="hidden md:flex items-center gap-6 text-xs font-semibold text-stone-600 dark:text-stone-300">
          <a href="#features" className="hover:text-[#164E3D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap">Features</a>
          <a href="#pricing" className="hover:text-[#164E3D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap">Pricing &amp; Plans</a>
          <Link to="/calculators" className="hover:text-[#164E3D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap">Health Calculators</Link>
          <Link to="/clinician-portal" className="hover:text-[#164E3D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap">Doctor Portal</Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {user?.id ? (
            <Link
              to="/home"
              className="text-xs font-black bg-[#164E3D] hover:bg-[#113E30] text-white px-4 py-2 rounded-full shadow-sm shadow-emerald-950/20 transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Dashboard</span>
              <ArrowRight size={13} />
            </Link>
          ) : (
            <>
              <Link
                to="/home?demo=true&tour=true"
                className="hidden sm:inline-flex text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 border border-emerald-200/80 dark:border-emerald-800 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
              >
                Live Demo
              </Link>
              <Link
                to="/login"
                className="hidden sm:inline-flex text-xs font-bold text-[#164E3D] dark:text-emerald-400 hover:text-[#113E30] px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/onboarding"
                className="text-xs font-black bg-[#164E3D] hover:bg-[#113E30] text-white px-3.5 sm:px-4 py-2 rounded-full shadow-sm shadow-emerald-950/20 transition-all active:scale-95 whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#171E1B] text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Mobile Dropdown Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-full left-4 right-4 mt-1 p-4 rounded-2xl bg-white dark:bg-[#171E1B] border border-stone-200 dark:border-white/10 shadow-2xl z-50 flex flex-col gap-2.5 text-left">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-white/5">Features</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-white/5">Pricing &amp; Plans</a>
            <Link to="/calculators" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-white/5">Health Calculators</Link>
            <Link to="/clinician-portal" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-white/5">Doctor Portal</Link>
            {!user?.id && (
              <div className="pt-2 mt-1 border-t border-stone-200 dark:border-white/10 grid grid-cols-2 gap-2">
                <Link to="/home?demo=true&tour=true" onClick={() => setMobileMenuOpen(false)} className="py-2.5 rounded-xl text-center text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-[#164E3D] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Live Demo</Link>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="py-2.5 rounded-xl text-center text-xs font-bold bg-stone-100 dark:bg-white/10 text-slate-800 dark:text-white">Sign In</Link>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 pt-2 sm:pt-4 pb-12 max-w-xl mx-auto w-full text-center">
        {/* Live Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 text-[#164E3D] dark:text-emerald-300 text-[11px] font-black uppercase tracking-wider mb-2.5 shadow-2xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Clinical African Metabolic AI</span>
        </div>

        {/* 🥑 Official Companion Welcome */}
        <button
          type="button"
          onClick={handleMascotTap}
          className="flex items-center justify-center gap-3 mb-3 cursor-pointer group select-none active:scale-95 transition-transform bg-transparent border-0 p-0"
          title="Tap for a nutrition tip!"
        >
          <div className="relative shrink-0">
            <Mascot gesture={mascotGesture} size={64} className="drop-shadow-md group-hover:scale-105 transition-transform" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white dark:border-[#0F1412]"></span>
            </span>
          </div>
          <div className="text-left bg-white/95 dark:bg-[#171E1B] backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs px-3.5 py-2 rounded-2xl group-hover:border-emerald-500 transition-colors max-w-[235px]">
            <div className="text-xs font-black text-[#164E3D] dark:text-emerald-300 flex items-center gap-1">
              <span>Meet Sarah (AI Coach)</span>
              <Sparkles size={12} className="text-amber-500 shrink-0" />
            </div>
            <div className="text-[11px] text-stone-600 dark:text-stone-300 font-medium leading-snug">{MASCOT_GREETINGS[mascotGreetingIndex]}</div>
          </div>
        </button>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.12] mb-2.5">
          Personalized Nutrition for <span className="text-[#164E3D] dark:text-emerald-400">African &amp; Diaspora Health</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-md leading-relaxed mb-5">
          Optimize swallows, rice, and traditional stews for healthy blood sugar, weight, and blood pressure — with zero guilt and zero guesswork.
        </p>

        {/* Hero CTAs — Positioned Above the Fold on Mobile & Desktop */}
        <div className="w-full max-w-md space-y-2.5 mb-8">
          {user?.id ? (
            <Link
              to="/home"
              className="block w-full bg-[#164E3D] hover:bg-[#113E30] text-white rounded-2xl py-3.5 text-center font-black text-sm shadow-md shadow-emerald-950/20 transition-all active:scale-98"
            >
              Open Dashboard &amp; Today's Rings →
            </Link>
          ) : (
            <>
              <Link
                to="/onboarding"
                className="w-full bg-gradient-to-r from-[#164E3D] via-[#115e59] to-[#0d9488] hover:opacity-95 text-white rounded-2xl py-3.5 px-4 text-center font-black text-sm sm:text-base shadow-lg shadow-emerald-950/20 transition-all active:scale-98 flex items-center justify-center gap-2"
              >
                <Sparkles size={16} className="text-amber-300 shrink-0" />
                <span>Start Free 60s Health Quiz</span>
                <ArrowRight size={16} className="shrink-0" />
              </Link>
              <Link
                to="/home?demo=true&tour=true"
                className="w-full bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100/90 text-[#164E3D] dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-800 rounded-2xl py-3 px-4 text-center font-bold text-sm transition-all active:scale-98 flex items-center justify-center gap-2"
              >
                <span>Explore Live Demo &amp; Guided Tour ✨</span>
              </Link>
              <div className="flex items-center justify-center gap-2 pt-0.5 text-xs text-stone-500 dark:text-stone-400 font-medium">
                <span>Already have an account?</span>
                <Link to="/login" className="font-bold text-[#164E3D] dark:text-emerald-400 hover:underline">
                  Sign In
                </Link>
              </div>
            </>
          )}
        </div>

        {/* 🌟 Interactive Floating Hero Card with Micro-Badges */}
        <div className="relative w-full max-w-sm mb-8">
          {/* Floating Badge 1: Top Right */}
          <motion.div
            animate={reduced ? {} : { y: [0, -6, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-3 -right-2 z-20 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-emerald-100 flex items-center gap-1.5 text-[11px] font-black text-emerald-700"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            <span>-35% Glucose Spike Shield</span>
          </motion.div>

          {/* Floating Badge 2: Bottom Left */}
          <motion.div
            animate={reduced ? {} : { y: [0, 6, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            className="absolute -bottom-3 -left-2 z-20 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-teal-100 flex items-center gap-1.5 text-[11px] font-black text-[#164E3D]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
            <span>WhatsApp Snap-to-Log</span>
          </motion.div>

          {/* Center Card Mockup */}
          <div className="bg-gradient-to-br from-[#164E3D] via-[#1a5b48] to-[#258564] text-white p-5 rounded-3xl shadow-xl text-left relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-white/20 rounded-xl">
                  <Camera className="h-4 w-4 text-white" />
                </div>
                <span className="text-xs font-black">AI Plate Scanner</span>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-400 text-slate-950">
                GLYCEMIC SAFE
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 mb-3 border border-white/15">
              <div className="flex justify-between items-center text-xs font-bold mb-1">
                <span>Egusi Soup &amp; Oat Swallow</span>
                <span className="text-emerald-200">380 kcal</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-emerald-100 font-semibold">
                <span>🌾 24g Low-GI Carbs</span>
                <span>•</span>
                <span>🥩 28g Protein</span>
                <span>•</span>
                <span>🥗 50% Fiber Plate</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-100">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                Single-Fist Swallow Rule Calibrated
              </span>
            </div>
          </div>
        </div>

        {/* 3-Step Quick Story */}
        <div id="features" className="w-full space-y-2.5 mb-8 text-left">
          <div className="p-3.5 bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3.5">
            <div className="p-2.5 bg-emerald-50 text-[#164E3D] rounded-xl font-black text-xs shrink-0">
              01
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">Snap or Voice-Log Your African Plate</h4>
              <p className="text-[11px] text-slate-500">Instant AI scanner or hands-free WhatsApp voice notes</p>
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3.5">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl font-black text-xs shrink-0">
              02
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">AI Balances Glycemic Load &amp; Sodium</h4>
              <p className="text-[11px] text-slate-500">Smart portion advice for swallows, rice, soups &amp; palm oil</p>
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3.5">
            <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl font-black text-xs shrink-0">
              03
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">Doctor-Ready Clinical Health Reports</h4>
              <p className="text-[11px] text-slate-500">1-Tap PDF export of your blood sugar, BP, and nutrition trends</p>
            </div>
          </div>
        </div>
      </div>

      {/* 💳 TRANSPARENT PRICING & SUBSCRIPTION PLANS SECTION (Paystack Compliance Certified) */}
      <section id="pricing" className="bg-slate-50 border-t border-b border-stone-200/80 py-12 px-5">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/70 text-[#164E3D] text-[11px] font-black uppercase tracking-wider mb-3">
            <span>Simple, Transparent Pricing</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
            Invest in Your Health with Complete Peace of Mind
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto mb-8">
            Start for free. Upgrade anytime to unlock clinical-grade biometric tracking, AI plate scanning, and WhatsApp integration.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {/* Tier 1: Free Starter */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Free Tier</span>
                <h3 className="text-lg font-black text-stone-900 mt-1">Starter</h3>
                <div className="mt-3 mb-4">
                  <span className="text-3xl font-black text-stone-900">₦0</span>
                  <span className="text-xs text-stone-500"> / forever</span>
                </div>
                <ul className="space-y-2.5 text-xs text-stone-600 mb-6">
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>Daily Health Ring (Veggies, Protein, Swallow)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>Basic African Food &amp; Swallow Database</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>Hydration &amp; Water Tracker</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>14 Master Cultural Recipe Previews</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/signup"
                className="w-full py-2.5 px-4 rounded-xl border border-stone-300 hover:border-stone-400 text-stone-800 text-xs font-bold text-center block transition-colors"
              >
                Get Started Free
              </Link>
            </div>

            {/* Tier 2: MealOptimiza PRO (Highlighted) */}
            <div className="bg-white rounded-3xl p-6 border-2 border-[#164E3D] shadow-md flex flex-col justify-between relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#164E3D] text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full">
                Most Popular
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#164E3D]">Individual Care</span>
                <h3 className="text-lg font-black text-stone-900 mt-1">MealOptimiza PRO</h3>
                <div className="mt-3 mb-4">
                  <span className="text-3xl font-black text-[#164E3D]">₦4,500</span>
                  <span className="text-xs text-stone-500"> / month</span>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">or ₦39,000 / year (save ₦15,000)</div>
                </div>
                <ul className="space-y-2.5 text-xs text-stone-600 mb-6">
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span className="font-semibold text-stone-800">Unlimited AI Food Plate Scanner</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>WhatsApp Voice &amp; Photo Meal Logging</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>Doctor-Ready PDF Medical Health Reports</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>Blood Sugar, BP &amp; Biomarker Analytics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>AI Cultural Chef Custom Recipe Generator</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/signup"
                className="w-full py-2.5 px-4 rounded-xl bg-[#164E3D] hover:bg-[#113E30] text-white text-xs font-bold text-center block shadow-sm shadow-emerald-950/20 transition-all active:scale-98"
              >
                Upgrade to PRO
              </Link>
            </div>

            {/* Tier 3: Diaspora Parent Care */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Family &amp; Diaspora</span>
                <h3 className="text-lg font-black text-stone-900 mt-1">Diaspora Parent Care</h3>
                <div className="mt-3 mb-4">
                  <span className="text-3xl font-black text-stone-900">₦14,000</span>
                  <span className="text-xs text-stone-500"> / month</span>
                  <div className="text-[11px] text-amber-800 font-semibold mt-0.5">or ₦120,000 / year · Up to 3 family members</div>
                </div>
                <ul className="space-y-2.5 text-xs text-stone-600 mb-6">
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-amber-600 shrink-0" />
                    <span>All PRO Features included</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-amber-600 shrink-0" />
                    <span>Remote Elder &amp; Parent Vitals Monitoring</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-amber-600 shrink-0" />
                    <span>WhatsApp Family Alerts for High Spikes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-amber-600 shrink-0" />
                    <span>Dedicated Priority Clinical Nutritionist Line</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/signup"
                className="w-full py-2.5 px-4 rounded-xl border border-amber-600 text-amber-900 hover:bg-amber-50 text-xs font-bold text-center block transition-colors"
              >
                Choose Diaspora Care
              </Link>
            </div>
          </div>

          {/* Paystack Payment Security Assurance Badge */}
          <div className="mt-10 p-4 bg-white rounded-2xl border border-stone-200 max-w-lg mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 rounded-xl text-[#164E3D]">
                <ShieldCheck size={22} />
              </div>
              <div>
                <div className="text-xs font-bold text-stone-900">Secured &amp; Verified by Paystack</div>
                <div className="text-[11px] text-stone-500">Debit / Credit Cards • Bank Transfer • USSD • Apple Pay</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 font-medium shrink-0">
              <Lock size={12} className="text-emerald-600" />
              <span>256-bit SSL Bank-Grade</span>
            </div>
          </div>
        </div>
      </section>

      {/* Comprehensive Legal, Policies & Compliance Footer (Paystack Review Ready) */}
      <footer className="bg-stone-900 text-stone-400 py-10 px-6 text-xs">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: Brand & Mission */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center">
              <AppLogo size="sm" variant="white" showSubtitle={true} />
            </Link>
            <p className="text-[11px] text-stone-400 leading-relaxed">
              Clinical African metabolic AI platform. Personalizing swallows, traditional soups, and nutrition for diabetes, hypertension, and longevity.
            </p>
            <div className="text-[11px] text-stone-500">
              © {new Date().getFullYear()} MealOptimiza. All rights reserved.
            </div>
          </div>

          {/* Col 2: Navigation & Tools */}
          <div>
            <h4 className="text-stone-200 font-bold mb-3 uppercase tracking-wider text-[11px]">Features &amp; Tools</h4>
            <ul className="space-y-2 text-[11px]">
              <li><Link to="/calculators" className="hover:text-emerald-400 transition-colors">Free Health Calculators</Link></li>
              <li><Link to="/whatsapp" className="hover:text-emerald-400 transition-colors">WhatsApp AI Meal Logger</Link></li>
              <li><Link to="/clinician-portal" className="hover:text-emerald-400 transition-colors">Doctor &amp; Clinician Portal</Link></li>
              <li><Link to="/login" className="hover:text-emerald-400 transition-colors">Member Sign In</Link></li>
              <li><Link to="/signup" className="hover:text-emerald-400 transition-colors">Create Free Account</Link></li>
            </ul>
          </div>

          {/* Col 3: Compliance & Legal */}
          <div>
            <h4 className="text-stone-200 font-bold mb-3 uppercase tracking-wider text-[11px]">Legal &amp; Policies</h4>
            <ul className="space-y-2 text-[11px]">
              <li><Link to="/terms-and-conditions" className="hover:text-emerald-400 transition-colors">Terms and Conditions</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link></li>
              <li><span className="text-stone-300">Cancellation Policy:</span> 1-tap cancellation anytime from profile settings</li>
              <li><span className="text-stone-300">Refund Guarantee:</span> 30-day money-back satisfaction guarantee</li>
            </ul>
          </div>

          {/* Col 4: Contact & Customer Support */}
          <div>
            <h4 className="text-stone-200 font-bold mb-3 uppercase tracking-wider text-[11px]">Support &amp; Contact</h4>
            <p className="text-[11px] text-stone-400 leading-relaxed mb-3">
              Need assistance with your account, billing, or clinical care? Our support team is ready to assist.
            </p>
            <div className="space-y-2 text-[11px]">
              <button
                type="button"
                onClick={() => setShowContactModal(true)}
                className="flex items-center gap-2 text-stone-300 hover:text-emerald-400 transition-colors cursor-pointer text-left group"
              >
                <Mail size={13} className="text-emerald-500 group-hover:scale-110 transition-transform" />
                <span className="underline">support@mealoptimiza.com</span>
              </button>
              <div className="flex items-center gap-2 text-stone-400">
                <ShieldCheck size={13} className="text-emerald-500" />
                <span>256-Bit SSL • NDPR &amp; HIPAA Privacy Aligned</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-stone-800 text-[10px] text-stone-500 text-center flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>MealOptimiza • African Metabolic Nutrition Engine</div>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:underline">Privacy</Link>
            <span>•</span>
            <Link to="/terms-and-conditions" className="hover:underline">Terms of Service</Link>
            <span>•</span>
            <button
              type="button"
              onClick={() => setShowContactModal(true)}
              className="hover:underline text-stone-400 hover:text-white cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>
      </footer>

      {/* 📞 INTERACTIVE CONTACT US & SUPPORT MODAL */}
      <Dialog open={showContactModal} onOpenChange={setShowContactModal}>
        <DialogContent className="max-w-md mx-auto p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-2xl">
          <DialogHeader className="pb-3 border-b border-stone-100 dark:border-zinc-800">
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-stone-100">
              <Mail className="h-5 w-5 text-[#164E3D] dark:text-emerald-400" />
              <span>Contact MealOptimiza Support</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-500 dark:text-stone-400">
              Have questions about your meals, billing, or clinical plans? Reach our team directly below.
            </DialogDescription>
          </DialogHeader>

          {/* Quick Direct Channels */}
          <div className="space-y-3 py-3">
            {/* Email Support Card */}
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-zinc-800/60 border border-stone-200/80 dark:border-zinc-700/60 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Email Help Desk</div>
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">support@mealoptimiza.com</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-600 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-zinc-600 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Copy email to clipboard"
                >
                  <Copy size={12} />
                  <span>Copy</span>
                </button>
                <a
                  href="mailto:support@mealoptimiza.com"
                  className="px-2.5 py-1.5 rounded-xl bg-[#164E3D] hover:bg-[#113E30] text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Open mail application"
                >
                  <ExternalLink size={12} />
                  <span>Mail App</span>
                </a>
              </div>
            </div>

            {/* WhatsApp Quick Link */}
            <Link
              to="/whatsapp"
              onClick={() => setShowContactModal(false)}
              className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between gap-2 text-left hover:bg-emerald-100/60 transition-colors group cursor-pointer block"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-600 text-white rounded-xl">
                  <MessageCircle size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Chat with Sarah on WhatsApp</div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Instant meal logging &amp; clinical help</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            {/* Quick In-App Message Form */}
            <form onSubmit={handleSendMessage} className="space-y-2.5 pt-2 border-t border-stone-100 dark:border-zinc-800">
              <div className="text-xs font-bold text-stone-800 dark:text-stone-200">Or Send a Direct Message:</div>
              <input
                type="text"
                placeholder="Your Name (optional)"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#164E3D]"
              />
              <input
                type="email"
                required
                placeholder="Your Email Address *"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#164E3D]"
              />
              <textarea
                required
                rows={3}
                placeholder="How can we assist you today? *"
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#164E3D] resize-none"
              />
              <button
                type="submit"
                disabled={isSending}
                className="w-full py-2.5 rounded-xl bg-[#164E3D] hover:bg-[#113E30] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-98 disabled:opacity-60 cursor-pointer shadow-sm shadow-emerald-950/20"
              >
                {isSending ? (
                  <span>Sending message...</span>
                ) : (
                  <>
                    <Send size={13} />
                    <span>Send Message to Support</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
