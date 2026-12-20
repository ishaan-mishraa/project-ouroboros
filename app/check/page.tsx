import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckForm } from "@/components/check-form";
import { canCheck, getOverview } from "@/lib/store";

export const metadata: Metadata = { title: "Check a statement", description: "Compare a statement with the record of what governments have said and done." };
export const revalidate = 3600;

export default async function CheckPage() {
  const { claims } = await getOverview();
  const actors = [...new Set(claims.map((c) => c.actorName))].sort();
  return (
    <div className="page">
      <h1>Check a statement</h1>
      <p className="lede">Paste something an official said. You will see whether it clashes with anything on record.</p>
      <Suspense>
        <CheckForm actors={actors} enabled={canCheck()} />
      </Suspense>
    </div>
  );
}
