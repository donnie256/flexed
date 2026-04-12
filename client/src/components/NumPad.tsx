import { Delete } from "lucide-react";

interface NumPadProps {
  value: string;
  onChange: (value: string) => void;
  maxValue?: number;
}

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"];

export function NumPad({ value, onChange, maxValue }: NumPadProps) {
  const handlePress = (key: string) => {
    if (key === "del") {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === "." && value.includes(".")) return;
    if (key === "." && value === "") {
      onChange("0.");
      return;
    }

    const next = value + key;
    const num = parseFloat(next);
    if (maxValue !== undefined && num > maxValue) return;

    // Limit to 2 decimal places
    const parts = next.split(".");
    if (parts[1] && parts[1].length > 2) return;

    onChange(next);
  };

  return (
    <div className="grid grid-cols-3 gap-2 px-6">
      {keys.map((key) => (
        <button
          key={key}
          onClick={() => handlePress(key)}
          className="h-14 rounded-xl bg-card text-foreground text-xl font-semibold flex items-center justify-center active:bg-secondary active:scale-95 transition-all duration-100"
        >
          {key === "del" ? <Delete className="w-5 h-5" /> : key}
        </button>
      ))}
    </div>
  );
}
