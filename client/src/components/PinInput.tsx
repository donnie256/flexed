import { useRef, useState } from "react";

interface PinInputProps {
  length?: number;
  onComplete: (pin: string) => void;
  label?: string;
}

export function PinInput({ length = 4, onComplete, label }: PinInputProps) {
  const [values, setValues] = useState<string[]>(Array(length).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...values];
    next[index] = value;
    setValues(next);

    if (value && index < length - 1) {
      refs.current[index + 1]?.focus();
    }

    if (next.every((v) => v !== "")) {
      onComplete(next.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !values[index] && index > 0) {
      const next = [...values];
      next[index - 1] = "";
      setValues(next);
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {label && (
        <p className="text-sm text-muted-foreground font-medium">{label}</p>
      )}
      <div className="flex gap-3 sm:gap-4">
        {values.map((v, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="password"
            inputMode="numeric"
            maxLength={1}
            value={v}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="h-14 w-12 rounded-xl border-2 border-border bg-card text-center text-xl font-bold transition-colors focus:border-primary focus:outline-none sm:h-16 sm:w-14"
          />
        ))}
      </div>
    </div>
  );
}
