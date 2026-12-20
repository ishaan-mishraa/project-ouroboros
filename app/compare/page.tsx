import type { Metadata } from "next";
import { CompareForm } from "@/components/compare-form";
import { canCheck } from "@/lib/store";

export const metadata: Metadata = { title: "Compare documents", description: "Find where two documents contradict each other, or where one contradicts itself." };

export default function ComparePage() {
  return (
    <div className="page">
      <h1>Compare documents</h1>
      <p className="lede">Find where a tender and its contract disagree, or where one document contradicts itself. Every result shows the exact words and the page.</p>
      <CompareForm enabled={canCheck()} />
    </div>
  );
}
