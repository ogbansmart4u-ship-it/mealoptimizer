import React, { useState, useEffect, lazy, Suspense } from "react";
import { Camera, MessageSquare, Mic, X, Sparkles } from "lucide-react";
import { useNavigate } from "react-router";
import WhatsAppConnectDialog from "./WhatsAppConnectDialog";
import VoiceFoodLogger from "./VoiceFoodLogger";
import LocalFoodScanner from "./LocalFoodScanner";
import SmartVideoConcierge from "./SmartVideoConcierge";
import { triggerHaptic, triggerConfetti } from "../utils/celebration";
import { toast } from "sonner";
import { subscribeVoicePlayer } from "../services/voiceService";

const PlateScannerModal = lazy(() =>
  import("./PlateScannerModal").then((m) => ({ default: m.PlateScannerModal }))
);

const GlycemicSimulatorModal = lazy(() =>
  import("./GlycemicSimulatorModal").then((m) => ({ default: m.GlycemicSimulatorModal }))
);

export default function QuickActionsFAB() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  useEffect(() => {
    const unsub = subscribeVoicePlayer((state) => {
      setIsVoiceActive(state.isActive);
    });
    return () => unsub();
  }, []);

  // Listen to center (+) button in BottomNav / Sidebar so there is zero floating FAB clutter over content!
  useEffect(() => {
    const handleOpen = () => {
      triggerHaptic("medium");
      setIsOpen((prev) => !prev);
    };
    const handleOpenSarah = () => {
      setIsOpen(false);
      setShowSarahConcierge(true);
    };
    const handleOpenScanner = () => {
      setIsOpen(false);
      setShowARPlateScanner(true);
    };
    const handleOpenSwallow = () => {
      setIsOpen(false);
      setShowSwallowSwap(true);
    };
    window.addEventListener("mealoptimiza:open-quick-actions", handleOpen);
    window.addEventListener("mealoptimiza:open-sarah", handleOpenSarah);
    window.addEventListener("mealoptimiza:open-scanner", handleOpenScanner);
    window.addEventListener("mealoptimiza:open-swallow-swap", handleOpenSwallow);
    return () => {
      window.removeEventListener("mealoptimiza:open-quick-actions", handleOpen);
      window.removeEventListener("mealoptimiza:open-sarah", handleOpenSarah);
      window.removeEventListener("mealoptimiza:open-scanner", handleOpenScanner);
      window.removeEventListener("mealoptimiza:open-swallow-swap", handleOpenSwallow);
    };
  }, []);

  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showARPlateScanner, setShowARPlateScanner] = useState(false);
  const [showSwallowSwap, setShowSwallowSwap] = useState(false);
  const [showSarahConcierge, setShowSarahConcierge] = useState(false);

  return (
    <>
      {/* 🌟 10X CLEAN QUICK ACTIONS SHEET (Triggered from Center + Dock Button — Zero Floating Overlap!) */}
      {isOpen && (
        <div
          id="tour-fab-actions"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          <div
            className={`w-full max-w-sm rounded-3xl bg-white dark:bg-[#171E1B] border border-stone-200 dark:border-white/10 shadow-2xl p-4 space-y-2.5 ${
              isVoiceActive ? "mb-24 sm:mb-0" : "mb-20 sm:mb-0"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-1 border-b border-stone-100 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-[#164E3D] dark:text-emerald-400" />
                <span className="text-xs font-black uppercase tracking-wider text-stone-800 dark:text-stone-100">
                  Quick Log &amp; AI Tools
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full bg-stone-100 dark:bg-white/10 text-stone-600 dark:text-stone-300 hover:bg-stone-200 cursor-pointer"
                aria-label="Close quick actions"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {/* Action 1: Ask Sarah AI Voice Companion */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  setIsOpen(false);
                  setShowSarahConcierge(true);
                }}
                className="group w-full bg-[#164E3D] hover:bg-[#113E30] text-white rounded-2xl p-3 shadow-sm border border-emerald-400/20 transition-all flex items-center gap-3 cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Mic size={18} className="text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-black block leading-tight text-white">
                    Ask Sarah AI Voice
                  </span>
                  <span className="text-[11px] text-emerald-100/90 font-medium block">
                    Food advice &amp; meal tips (EN / Pidgin)
                  </span>
                </div>
              </button>

              {/* Action 2: Snap Plate (9-Inch AR Plate Calibrator) */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  setIsOpen(false);
                  setShowARPlateScanner(true);
                }}
                className="group w-full bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 text-stone-900 dark:text-white rounded-2xl p-3 border border-emerald-200/80 dark:border-emerald-800/60 transition-all flex items-center gap-3 cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[#164E3D] text-white flex items-center justify-center shrink-0">
                  <Camera size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-black block leading-tight">
                    Snap Plate (AR Scanner)
                  </span>
                  <span className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                    9-Inch African Plate Calibrator
                  </span>
                </div>
              </button>

              {/* Action 3: Swallow Swap & Spike Simulator */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  setIsOpen(false);
                  setShowSwallowSwap(true);
                }}
                className="group w-full bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 text-stone-900 dark:text-white rounded-2xl p-3 border border-amber-200/80 dark:border-amber-800/50 transition-all flex items-center gap-3 cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-lg shrink-0">
                  🥑
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-black block leading-tight">
                    Swallow Swap Simulator
                  </span>
                  <span className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                    Flatten post-meal blood sugar spikes
                  </span>
                </div>
              </button>

              {/* Action 4: WhatsApp 1-Tap Food Logger */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("medium");
                  setIsOpen(false);
                  setShowWhatsAppModal(true);
                }}
                className="group w-full bg-[#25D366]/15 hover:bg-[#25D366]/25 text-stone-900 dark:text-white rounded-2xl p-3 border border-[#25D366]/40 transition-all flex items-center gap-3 cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[#25D366] text-slate-950 flex items-center justify-center shrink-0">
                  <MessageSquare size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-black block leading-tight">
                    WhatsApp AI Bot
                  </span>
                  <span className="text-[11px] text-stone-600 dark:text-stone-300 font-medium block">
                    Snap &amp; voice-log meals in WhatsApp
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Modals */}
      <WhatsAppConnectDialog
        isOpen={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
      />

      <VoiceFoodLogger
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
      />

      <LocalFoodScanner
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
      />

      {showARPlateScanner && (
        <Suspense fallback={null}>
          <PlateScannerModal
            isOpen={showARPlateScanner}
            onClose={() => setShowARPlateScanner(false)}
            onSaveMealLog={(data) => {
              try { triggerConfetti(); } catch {}
              try { triggerHaptic("success"); } catch {}
              toast.success(`Avo Plate Score: ${data.score}%! Saved to Food Journal 🥑`);
            }}
          />
        </Suspense>
      )}

      {showSwallowSwap && (
        <Suspense fallback={null}>
          <GlycemicSimulatorModal
            isOpen={showSwallowSwap}
            onClose={() => setShowSwallowSwap(false)}
            defaultTab="swallow_swap"
            onLogSaved={() => {
              try { triggerConfetti(); } catch {}
              try { triggerHaptic("success"); } catch {}
            }}
          />
        </Suspense>
      )}

      <SmartVideoConcierge
        isOpen={showSarahConcierge}
        onClose={() => setShowSarahConcierge(false)}
        onOpenScanner={() => setShowARPlateScanner(true)}
        onOpenWhatsApp={() => setShowWhatsAppModal(true)}
      />
    </>
  );
}
