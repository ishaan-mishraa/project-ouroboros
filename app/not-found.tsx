import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <h1>Nothing on record</h1>
      <p className="lede">There is no page here, or this actor has no claims yet. <Link href="/">Go to all conflicts</Link></p>
    </div>
  );
}
