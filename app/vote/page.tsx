import type { Metadata } from "next";
import { Suspense } from "react";
import { Ballot } from "@/components/ballot";
import { PER_BALLOT, QUESTIONS } from "@/lib/ballot";

const title = "How would you vote at the UN?";
const description = `${PER_BALLOT} real votes, drawn for you from ${QUESTIONS.length}. Cast yours, see how the world voted, and find the country that votes like you.`;
export const metadata: Metadata = { title, description, openGraph: { title, description, type: "website" } };

export default function VotePage() {
  return (
    <Suspense>
      <Ballot>
        <div className="intro">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </Ballot>
    </Suspense>
  );
}
