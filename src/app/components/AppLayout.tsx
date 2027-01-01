import { Outlet } from "react-router";

// BottomNav and QuickActions are rendered once at the RootLayout level in routes.tsx.
export default function AppLayout() {
  return (
    <div className="pb-24 lg:pb-8 lg:pl-60">
      <Outlet />
    </div>
  );
}
