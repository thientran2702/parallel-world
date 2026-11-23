import { createRoot } from "react-dom/client";
import { usePathname } from "next/navigation";
import { Shell } from "@/components/Shell";
import Discover from "@/app/page";
import CreatePage from "@/app/create/page";
import Mine from "@/app/mine/page";
import Events from "@/app/events/page";
import Community from "@/app/community/page";
import Profile from "@/app/profile/page";
import WorldPage from "@/app/w/[id]/page";

function Routes() {
  const p = usePathname();
  if (p === "/create") return <CreatePage />;
  if (p === "/mine") return <Mine />;
  if (p === "/events") return <Events />;
  if (p === "/community") return <Community />;
  if (p === "/profile") return <Profile />;
  if (p.startsWith("/w/")) return <WorldPage />;
  return <Discover />;
}
createRoot(document.getElementById("root")!).render(<Shell><Routes /></Shell>);
