export const chunk = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/** Runs the jobs a few at a time: quicker than one by one, without tripping the per-minute limit. */
export async function inParallel<T>(jobs: T[], width: number, run: (job: T) => Promise<void>) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, async () => {
    for (let job = queue.shift(); job !== undefined; job = queue.shift()) await run(job);
  }));
}
