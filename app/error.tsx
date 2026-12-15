"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <h1>The record did not load</h1>
      <p className="lede">The database did not answer. It may be waking up, which takes a minute.</p>
      <button type="button" className="button" onClick={reset}>Try again</button>
    </div>
  );
}
