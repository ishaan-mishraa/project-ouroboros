export function SnakeHead({ transform }: { transform: string }) {
  return (
    <g className="ring-head" transform={transform} aria-hidden="true">
      <path d="M-3 -16C6 -25 22 -33 42 -30C56 -28 68 -21 76 -12C62 -10 48 -6 34 0C48 5 60 10 69 18C56 28 40 32 24 29C12 27 3 22 -3 16Z" />
      <circle cx="33" cy="-15" r="5.5" />
      <ellipse cx="33.5" cy="-15" rx="1.6" ry="4.4" />
    </g>
  );
}
