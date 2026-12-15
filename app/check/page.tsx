import type { Metadata } from "next";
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
      <p className="lede">Paste something an official said. It is compared with the claims on record that are closest in meaning. Your text is not saved.</p>
      <CheckForm actors={actors} enabled={canCheck()} />
    </div>
  );
}
