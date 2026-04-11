"use client";

import { useId, useMemo, useState } from "react";

type SendingLimitStepProps = {
  onBack?: () => void;
  onComplete: (limit: number) => void;
  onSkip?: () => void;
};

const LIMIT_OPTIONS = [50, 100, 250, 500] as const;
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
    <form className="space-y-7" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        {LIMIT_OPTIONS.map((limit) => {
          const isSelected = customLimit.length === 0 && selectedLimit === limit;

          return (
            <button
              key={limit}
              type="button"
              onClick={() => handlePresetSelect(limit)}
              className={`rounded-3xl border px-4 py-4 text-left transition ${
                isSelected
                  ? "border-[#5f6f52] bg-[#9ab17a] text-[#fdf8ef] shadow-[0_14px_30px_rgba(95,111,82,0.16)]"
                  : "border-[#c3cc9b] bg-[#f8f7ef] text-[#4b5d42] hover:border-[#9ab17a] hover:bg-[#eef2dc]"
              }`}
            >
              <span className="block text-sm font-semibold tracking-[0.12em] uppercase">
                Daily cap
              </span>
              <span className="mt-2 block text-2xl font-semibold tracking-tight">
                {formatCurrency(limit)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-[1.75rem] border border-[#c3cc9b] bg-[#f8f7ef] p-5">
        <div className="space-y-2">
          <label
            htmlFor={inputId}
            className="text-sm font-semibold tracking-[0.08em] text-[#5f6f52] uppercase"
          >
            Custom sending limit
          </label>
          <div className="flex items-center rounded-2xl border border-[#d6dcba] bg-white px-4 py-3 focus-within:border-[#9ab17a] focus-within:ring-2 focus-within:ring-[#9ab17a]/30">
            <span className="mr-3 text-lg font-semibold text-[#5f6f52]">$</span>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={customLimit}
              onChange={(event) => handleCustomChange(event.target.value)}
              placeholder="Enter amount"
              className="w-full bg-transparent text-lg font-medium text-[#3f4c36] outline-none placeholder:text-[#a0ab7d]"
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
            <p id={`${inputId}-min-error`} className="text-sm text-[#aa6c39]">
              Limit must be at least {formatCurrency(MIN_LIMIT)}
            </p>
          ) : showMaxError ? (
            <p id={`${inputId}-max-error`} className="text-sm text-[#aa6c39]">
              Limit cannot exceed {formatCurrency(MAX_LIMIT)}
            </p>
          ) : (
            <p id={`${inputId}-hint`} className="text-sm text-[#6f7f60]">
              Pick a preset or set a custom daily sending cap between{" "}
              {formatCurrency(MIN_LIMIT)} and {formatCurrency(MAX_LIMIT)}.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-[#e4dfb5] bg-[#fff6e7] p-5 text-sm leading-6 text-[#6d6641]">
        Your sending limit helps protect your account while keeping transfers
        predictable. You can adjust this later in settings.
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center rounded-full border border-[#c3cc9b] px-5 py-3 text-sm font-semibold tracking-[0.08em] text-[#5f6f52] uppercase transition hover:border-[#9ab17a] hover:bg-[#f1f3e3]"
          >
            Back
          </button>
        ) : null}

        <button
          type="submit"
          className="inline-flex flex-1 items-center justify-center rounded-full bg-[#5f6f52] px-5 py-3 text-sm font-semibold tracking-[0.08em] text-[#fbe8ce] uppercase transition hover:bg-[#4f5e45] disabled:cursor-not-allowed disabled:bg-[#c3cc9b] disabled:text-[#6f7f60]"
          disabled={!isValid}
        >
          Continue
        </button>
      </div>

      {onSkip ? (
        <button
          type="button"
          onClick={onSkip}
          className="w-full text-center text-sm text-[#8a9a7a] transition hover:text-[#5f6f52] underline-offset-2 hover:underline"
        >
          Skip for now
        </button>
      ) : null}
    </form>
  );
}
