import { useId, useMemo, useState } from "react";
import { Button } from "./ui/Button";

type SendingLimitStepProps = {
  onBack?: () => void;
  onComplete: (limit: number) => void;
  onSkip?: () => void;
  currentBalance?: number | null;
};

const LIMIT_OPTIONS = [25, 50, 75, 100] as const;
const MIN_LIMIT = 10;
const MAX_LIMIT = 5000;

function sanitizeCurrencyInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function SendingLimitStep({
  onBack,
  onComplete,
  onSkip,
  currentBalance,
}: SendingLimitStepProps) {
  const inputId = useId();
  const [selectedLimit, setSelectedLimit] = useState<number | null>(100);
  const [customLimit, setCustomLimit] = useState<string>("");
  const [submitted, setSubmitted] = useState<boolean>(false);

  const resolvedLimit = useMemo<number | null>(() => {
    if (customLimit.length > 0) {
      return Number(customLimit);
    }

    return selectedLimit;
  }, [customLimit, selectedLimit]);

  const hasValue = resolvedLimit !== null && Number.isFinite(resolvedLimit);
  const isBelowMinimum = hasValue && resolvedLimit < MIN_LIMIT;
  const isAboveMaximum = hasValue && resolvedLimit > MAX_LIMIT;
  const isValid = hasValue && !isBelowMinimum && !isAboveMaximum;

  function handlePresetSelect(limit: number) {
    setSelectedLimit(limit);
    setCustomLimit("");
  }

  function handleCustomChange(value: string) {
    setCustomLimit(sanitizeCurrencyInput(value));
    setSelectedLimit(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);

    if (!isValid || resolvedLimit === null) {
      return;
    }

    onComplete(resolvedLimit);
  }

  const showMinError = submitted && isBelowMinimum;
  const showMaxError = submitted && isAboveMaximum;

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-foreground">
            Choose a daily limit
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a cap for how much you can send in one day.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {LIMIT_OPTIONS.map((limit) => {
            const isSelected =
              customLimit.length === 0 && selectedLimit === limit;

            return (
              <button
                key={limit}
                type="button"
                onClick={() => handlePresetSelect(limit)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/60 text-foreground hover:border-primary/50"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-70">
                  Daily cap
                </span>
                <span className="mt-1 block text-2xl font-bold">
                  {formatCurrency(limit)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Or enter a custom amount
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-3 focus-within:border-primary">
          <span className="text-sm font-semibold text-muted-foreground">$</span>
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={customLimit}
            onChange={(event) => handleCustomChange(event.target.value)}
            placeholder="Custom daily limit"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            aria-invalid={showMinError || showMaxError}
            aria-describedby={
              showMinError
                ? `${inputId}-min-error`
                : showMaxError
                  ? `${inputId}-max-error`
                  : `${inputId}-hint`
            }
          />
        </div>

        {showMinError ? (
          <p id={`${inputId}-min-error`} className="text-xs text-destructive">
            Limit must be at least {formatCurrency(MIN_LIMIT)}
          </p>
        ) : showMaxError ? (
          <p id={`${inputId}-max-error`} className="text-xs text-destructive">
            Limit cannot exceed {formatCurrency(MAX_LIMIT)}
          </p>
        ) : (
          <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
            Enter any amount between {formatCurrency(5)} and{" "}
            {currentBalance !== null && currentBalance !== undefined
              ? formatCurrency(currentBalance)
              : "your current balance"}
            .
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {onBack && (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="rounded-full py-4 font-semibold sm:w-auto"
          >
            Back
          </Button>
        )}
        <Button
          type="submit"
          disabled={!isValid}
          className="w-full flex-1 rounded-full py-4 text-base font-semibold"
        >
          Continue
        </Button>
      </div>

      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="w-full text-center text-sm text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline"
        >
          Skip for now
        </button>
      )}
    </form>
  );
}
