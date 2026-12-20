type Props<T extends string> = { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void };

export function ViewSwitch<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>)}
    </div>
  );
}
