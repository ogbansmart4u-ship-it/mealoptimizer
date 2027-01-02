import { Component, ErrorInfo, ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Top-level safety net. Catches render errors anywhere in the tree (including the
 * context providers that wrap the router) and shows a friendly reload screen
 * instead of a white page or a raw crash.
 */
export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App error boundary caught:", error, info);
    const msg = error?.message || "";
    const isStaleChunk =
      /dynamically imported module|module script failed|importing a module|reading 'default'|chunkloaderror|loading chunk/i.test(
        msg
      );
    if (isStaleChunk && typeof navigator !== "undefined" && navigator.onLine) {
      try {
        const last = Number(sessionStorage.getItem("appChunkReloadAt") || 0);
        if (Date.now() - last > 15000) {
          sessionStorage.setItem("appChunkReloadAt", String(Date.now()));
          this.hardReload();
        }
      } catch {
        /* ignore */
      }
    }
  }

  hardReload = async () => {
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas-organic dark:bg-[#0F1412] flex flex-col items-center justify-center px-6 text-center">
          <div className="bg-white dark:bg-[#171E1B] rounded-3xl shadow-xl p-8 max-w-sm w-full border border-stone-200/80 dark:border-stone-800">
            <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100 mb-2">Updating MealOptimiza</h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
              A fresh version of the app just went live. Tap below to load the latest update cleanly.
            </p>
            <button
              onClick={this.hardReload}
              className="w-full bg-[#164E3D] hover:bg-[#113E30] text-white rounded-2xl py-3.5 font-semibold active:scale-[0.98] transition-transform cursor-pointer shadow-xs"
            >
              Load Latest Version
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
