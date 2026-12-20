import type { Metadata } from "next";
import { Quiz } from "@/components/quiz";
import { buildQuestions } from "@/lib/quiz";
import { getOverview } from "@/lib/store";

export const metadata: Metadata = { title: "Who said it?", description: "Real statements with the names removed. Can you tell which government is speaking?" };
export const revalidate = 3600;

export default async function WhoSaidIt() {
  const questions = buildQuestions((await getOverview()).claims, 40);
  return (
    <div className="page">
      <h1>Who said it?</h1>
      <p className="lede">Real statements with the names removed. Which government is speaking?</p>
      {questions.length >= 5 ? <Quiz questions={questions} /> : <p className="lede">There are not enough statements on record yet. Come back in a few days.</p>}
    </div>
  );
}
