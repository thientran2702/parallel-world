"use client";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/States";
import { WorldView } from "@/components/WorldView";

function Inner() {
  const { id } = useParams<{ id: string }>(), tab = useSearchParams().get("tab") ?? undefined;
  return <WorldView key={id} id={id} initialTab={tab} />;
}
export default function WorldPage() { return <Suspense fallback={<Skeleton />}><Inner /></Suspense>; }
