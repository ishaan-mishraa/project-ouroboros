// Prints what each feed returns right now: npx tsx scripts/feeds.ts
import { fetchFeeds, FEEDS } from "../lib/feeds";

const { groups, failed } = await fetchFeeds();
FEEDS.forEach((f, i) => console.log(`${f.source}: ${groups[i]?.length ?? 0} articles. ${groups[i]?.[0]?.title ?? ""}`));
if (failed.length) console.log("Unavailable:", failed.join(", "));
