import { Suspense } from "react";
import { CreateForm } from "@/components/CreateForm";
import { Skeleton } from "@/components/States";

export default function CreatePage() { return <Suspense fallback={<Skeleton />}><CreateForm /></Suspense>; }
