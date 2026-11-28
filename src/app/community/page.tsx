import { redirect } from "next/navigation";

export default function CommunityRedirect(): never {
  redirect("/explore");
}
