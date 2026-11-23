// Test-only stand-in for next/navigation so the real React components can run in a plain browser bundle.
import { useSyncExternalStore } from "react";
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
if (typeof window !== "undefined") window.addEventListener("popstate", notify);
export function navigate(url: string, replace = false) { history[replace ? "replaceState" : "pushState"]({}, "", url); notify(); }
const useLoc = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => location.pathname + location.search, () => "/");
export const usePathname = () => { useLoc(); return location.pathname; };
export const useSearchParams = () => { useLoc(); return new URLSearchParams(location.search); };
export const useRouter = () => ({ push: (u: string) => navigate(u), replace: (u: string) => navigate(u, true) });
export const useParams = () => { useLoc(); const m = /^\/w\/([^/?#]+)/.exec(location.pathname); return (m ? { id: m[1] } : {}) as Record<string, string>; };
