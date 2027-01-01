import { Home, Utensils, User, HeartPulse, Plus, Sparkles } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useEffect, useState } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import AppLogo from "./AppLogo";

type NavBadge = {
  count: number;
  color?: string;
};

// The real persistent navigation: 5-slot Bottom Dock on mobile (with center '+' Quick Log & Sarah trigger)
// and a clean Left Sidebar on desktop (>= 1024px) so no mobile dock ever floats over desktop content.
function BottomNavBar() {
  const location = useLocation();
  const { t } = useLanguage();
  const [badges, setBadges] = useState<Record<string, NavBadge>>({});

  useEffect(() => {
    const updateBadges = () => {
      const newBadges: Record<string, NavBadge> = {};
      const goalsData = localStorage.getItem("goalsData");
      if (goalsData) {
        try {
          const goals = JSON.parse(goalsData);
          const incompleteCount = goals.filter((g: any) => !g.completed).length;
          if (incompleteCount > 0) {
            newBadges["/goals"] = { count: incompleteCount, color: "bg-red-500" };
          }
        } catch {}
      }
      setBadges(newBadges);
    };

    updateBadges();
    const interval = setInterval(updateBadges, 30000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  const leftItems = [
    { path: "/home", icon: Home, label: t("nav.home") || "Home" },
    { path: "/recipe", icon: Utensils, label: t("nav.recipe") || "Recipes" },
  ];
  const rightItems = [
    { path: "/health", icon: HeartPulse, label: t("nav.health") || "Health" },
    { path: "/profile", icon: User, label: t("nav.profile") || "Me" },
  ];
  const allItems = [...leftItems, ...rightItems];

  const openQuickActions = () => {
    window.dispatchEvent(new CustomEvent("mealoptimiza:open-quick-actions"));
  };

  const renderMobileItem = ({ path, icon: Icon, label }: { path: string; icon: any; label: string }) => {
    const isActive = location.pathname === path;
    const badge = badges[path];
    const isHealth = path === "/health";

    return (
      <Link
        key={path}
        to={path}
        className={`flex flex-col items-center justify-center py-1 gap-0.5 transition-all duration-200 w-full relative group ${
          isActive
            ? "text-[#164E3D] dark:text-emerald-400 font-bold"
            : "text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-100 font-medium"
        }`}
      >
        <div
          className={`relative px-2.5 py-1 rounded-2xl transition-all duration-200 ${
            isActive
              ? "bg-[#164E3D]/10 dark:bg-emerald-400/15"
              : "group-hover:scale-105"
          }`}
        >
          <Icon
            className={`h-5 w-5 transition-transform duration-200 ${
              isActive ? "stroke-[2.5]" : "stroke-[1.8]"
            } ${isHealth && isActive ? "animate-heartbeat" : ""}`}
          />
          {badge && badge.count > 0 && (
            <div
              className={`absolute -top-1.5 -right-1.5 ${
                badge.color || "bg-rose-500"
              } text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1 shadow-sm border border-white dark:border-stone-900`}
            >
              {badge.count > 9 ? "9+" : badge.count}
            </div>
          )}
        </div>
        <span className="text-[11px] tracking-tight truncate max-w-full">
          {label}
        </span>
      </Link>
    );
  };

  return (
    <>
      {/* Mobile / Tablet 5-Slot Docked Bottom Navigation */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-[#FAF8F5]/95 dark:bg-[#141B18]/95 backdrop-blur-2xl text-stone-700 dark:text-stone-200 pt-1.5 px-2 shadow-[0_-6px_28px_rgba(0,0,0,0.08)] border-t border-stone-200/80 dark:border-white/10 z-40 transition-all"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-center">
          {leftItems.map(renderMobileItem)}

          {/* Center (+) Primary Action Button — Replaces Floating FAB */}
          <div className="flex flex-col items-center justify-center -mt-4">
            <button
              id="tour-fab-actions"
              type="button"
              onClick={openQuickActions}
              className="w-12 h-12 rounded-2xl bg-[#164E3D] hover:bg-[#113E30] text-white shadow-lg shadow-emerald-950/30 border-2 border-white dark:border-[#141B18] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              aria-label="Open Quick Log and Sarah AI tools"
            >
              <Plus className="h-6 w-6 stroke-[2.6]" />
            </button>
            <span className="text-[10px] font-bold text-[#164E3D] dark:text-emerald-400 mt-0.5">
              Log / AI
            </span>
          </div>

          {rightItems.map(renderMobileItem)}
        </div>
      </nav>

      {/* Desktop Left Sidebar Navigation (>= 1024px) */}
      <aside
        aria-label="Primary desktop navigation"
        className="hidden lg:flex fixed top-0 left-0 bottom-0 w-60 flex-col justify-between bg-[#FAF8F5] dark:bg-[#131A17] border-r border-stone-200/80 dark:border-white/10 p-4 z-40"
      >
        <div className="space-y-6">
          <Link to="/home" className="block px-2 pt-1">
            <AppLogo size="sm" showSubtitle={false} />
          </Link>

          <button
            type="button"
            onClick={openQuickActions}
            className="w-full py-2.5 px-3.5 rounded-2xl bg-[#164E3D] hover:bg-[#113E30] text-white text-xs font-black shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
          >
            <Sparkles size={15} className="text-amber-300" />
            <span>Quick Log &amp; Ask Sarah</span>
          </button>

          <nav className="space-y-1">
            {allItems.map(({ path, icon: Icon, label }) => {
              const isActive = location.pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
                    isActive
                      ? "bg-[#164E3D]/12 dark:bg-emerald-500/15 text-[#164E3D] dark:text-emerald-300 font-extrabold"
                      : "text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-white font-semibold"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="px-2 py-2 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 text-[11px] text-stone-600 dark:text-stone-300">
          <div className="font-bold text-[#164E3D] dark:text-emerald-300">MealOptimiza OS</div>
          <div className="text-[10px] opacity-80">African Metabolic Health</div>
        </div>
      </aside>
    </>
  );
}

// Rendered once at the layout level for a persistent, transition-proof nav bar.
export function AppBottomNav() {
  return <BottomNavBar />;
}

// Per-page usages now render nothing (nav lives at the layout). Kept as the
// default export so the many existing `<BottomNav />` imports still resolve.
export default function BottomNav() {
  return null;
}