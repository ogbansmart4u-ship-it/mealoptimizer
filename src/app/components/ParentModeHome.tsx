import React from "react";
import {
  Mic,
  Camera,
  Droplets,
  Activity,
  MessageCircle,
  RotateCcw,
  Sparkles,
  HeartHandshake,
  Utensils,
} from "lucide-react";
import { useNavigate } from "react-router";
import { triggerHaptic } from "../utils/celebration";
import SarahAvatar from "./SarahAvatar";

interface ParentModeHomeProps {
  userName: string;
  greeting: string;
  healthScore: number;
  waterGlasses: number;
  waterGoal: number;
  mealsLoggedCount: number;
  onOpenSarah: () => void;
  onOpenScanner: () => void;
  onAddWater: () => void;
  onUndoWater: () => void;
  onExitParentMode: () => void;
}

export default function ParentModeHome({
  userName,
  greeting,
  healthScore,
  waterGlasses,
  waterGoal,
  mealsLoggedCount,
  onOpenSarah,
  onOpenScanner,
  onAddWater,
  onUndoWater,
  onExitParentMode,
}: ParentModeHomeProps) {
  const navigate = useNavigate();

  const handleShareFamilyWhatsApp = () => {
    triggerHaptic("medium");
    const msg = encodeURIComponent(
      `Hello family! 🥑 Today's MealOptimiza update for ${userName || "me"}:\n` +
        `• Daily Health Score: ${healthScore}/100\n` +
        `• Meals Logged Today: ${mealsLoggedCount}\n` +
        `• Water Drank: ${waterGlasses} of ${waterGoal} cups\n` +
        `Feeling steady and taking care of my meals!`
    );
    window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="px-4 sm:px-6 pt-4 pb-10 max-w-xl mx-auto w-full space-y-5">
      {/* Elder / Parent Mode Banner */}
      <div className="rounded-3xl p-4 bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-500/40 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <HeartHandshake className="h-6 w-6 text-[#164E3D] dark:text-emerald-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-black text-[#164E3D] dark:text-emerald-200 leading-tight">
              Parent Mode Active
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-300">
              Large text &amp; simple 1-tap care
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            onExitParentMode();
          }}
          className="px-3.5 py-2 rounded-2xl bg-white dark:bg-[#171E1B] border border-stone-300 dark:border-white/20 text-xs font-extrabold text-stone-800 dark:text-white cursor-pointer shrink-0 whitespace-nowrap"
        >
          Standard View
        </button>
      </div>

      {/* Warm Greeting + Simple Daily Summary */}
      <div className="rounded-3xl p-5 bg-white dark:bg-[#171E1B] border-2 border-stone-200 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 p-1.5 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0">
            <SarahAvatar isSpeaking={false} size={56} />
          </div>
          <div>
            <h1 className="text-xl font-black text-stone-900 dark:text-white leading-tight">
              {greeting}, {userName || "Friend"}
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
              Tap any big button below to log your day.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50">
            <div className="text-2xl font-black text-[#164E3D] dark:text-emerald-300 tabular-nums">
              {healthScore}
            </div>
            <div className="text-xs font-bold text-stone-600 dark:text-stone-300">Score</div>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
            <div className="text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums">
              {mealsLoggedCount}
            </div>
            <div className="text-xs font-bold text-stone-600 dark:text-stone-300">Meals</div>
          </div>
          <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/50">
            <div className="text-2xl font-black text-sky-700 dark:text-sky-300 tabular-nums">
              {waterGlasses}/{waterGoal}
            </div>
            <div className="text-xs font-bold text-stone-600 dark:text-stone-300">Water</div>
          </div>
        </div>
      </div>

      {/* 3 Giant Thumb-Friendly Primary Care Buttons */}
      <div className="space-y-3.5">
        {/* Button 1: Voice First — Tell Sarah What I Ate */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic("medium");
            onOpenSarah();
          }}
          className="w-full p-5 rounded-3xl bg-[#164E3D] hover:bg-[#113E30] text-white shadow-lg flex items-center gap-4 text-left cursor-pointer active:scale-[0.98] transition-all"
        >
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Mic className="h-7 w-7 text-amber-300" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-black leading-tight">Tell Sarah What I Ate</div>
            <div className="text-sm text-emerald-100 mt-0.5">
              Speak in English or Pidgin — no typing needed
            </div>
          </div>
        </button>

        {/* Button 2: Snap My Food Plate */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic("medium");
            onOpenScanner();
          }}
          className="w-full p-5 rounded-3xl bg-white dark:bg-[#171E1B] hover:bg-emerald-50/60 dark:hover:bg-white/5 text-stone-900 dark:text-white border-2 border-[#164E3D]/40 dark:border-emerald-500/40 shadow-sm flex items-center gap-4 text-left cursor-pointer active:scale-[0.98] transition-all"
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-[#164E3D] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Camera className="h-7 w-7" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-black leading-tight">Snap My Food Plate</div>
            <div className="text-sm text-stone-600 dark:text-stone-300 mt-0.5">
              Take a quick photo of your soup &amp; swallow
            </div>
          </div>
        </button>

        {/* Button 3: +1 Cup of Water */}
        <div className="p-5 rounded-3xl bg-sky-50 dark:bg-sky-950/35 border-2 border-sky-300/70 dark:border-sky-800/70 shadow-sm flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("medium");
              onAddWater();
            }}
            className="flex-1 flex items-center gap-4 text-left cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Droplets className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-black text-sky-950 dark:text-sky-100 leading-tight">
                +1 Cup of Water
              </div>
              <div className="text-sm text-sky-800 dark:text-sky-300 mt-0.5">
                {waterGlasses} of {waterGoal} cups today
              </div>
            </div>
          </button>
          {waterGlasses > 0 && (
            <button
              type="button"
              onClick={onUndoWater}
              className="px-3 py-2.5 rounded-2xl bg-white dark:bg-[#171E1B] border border-sky-300 dark:border-sky-700 text-xs font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1 cursor-pointer shrink-0"
              aria-label="Undo last cup of water"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Undo</span>
            </button>
          )}
        </div>
      </div>

      {/* Essential Family & Vitals Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate("/biometrics")}
          className="p-4 rounded-3xl bg-white dark:bg-[#171E1B] border-2 border-stone-200 dark:border-white/10 flex items-center gap-3 text-left cursor-pointer active:scale-[0.98]"
        >
          <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <div className="text-base font-black text-stone-900 dark:text-white leading-tight">
              Blood Sugar &amp; BP
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-300">Log today&apos;s reading</div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleShareFamilyWhatsApp}
          className="p-4 rounded-3xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border-2 border-[#25D366]/50 flex items-center gap-3 text-left cursor-pointer active:scale-[0.98]"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#25D366] text-slate-950 flex items-center justify-center shrink-0">
            <MessageCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-base font-black text-stone-900 dark:text-white leading-tight">
              Update Family
            </div>
            <div className="text-xs text-stone-700 dark:text-stone-300">Send summary on WhatsApp</div>
          </div>
        </button>
      </div>

      {/* Healthy Plate Shortcut */}
      <button
        type="button"
        onClick={() => navigate("/recipe")}
        className="w-full p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800/60 flex items-center justify-between text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <Utensils className="h-6 w-6 text-amber-700 dark:text-amber-300 shrink-0" />
          <div>
            <div className="text-base font-black text-stone-900 dark:text-white">
              Healthy African Soup &amp; Swallow Ideas
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-300">
              Simple low-sugar meals you already love
            </div>
          </div>
        </div>
        <Sparkles className="h-5 w-5 text-amber-600 dark:text-amber-300 shrink-0" />
      </button>
    </div>
  );
}
