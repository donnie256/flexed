import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, X } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { PinInput } from "../components/PinInput";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "../lib/api";

const PRESETS = [50, 100, 250, 500] as const;
const MIN_LIMIT = 10;
const MAX_LIMIT = 5000;

type Step = "edit" | "confirm" | "success";

function sanitize(value: string): string {
  return value.replace(/\D/g, "").slice(0, 5);
}

function resolvePreset(n: number | null): (typeof PRESETS)[number] | null {
  return PRESETS.includes(n as (typeof PRESETS)[number])
    ? (n as (typeof PRESETS)[number])
    : null;
}

export function SpendingLimitPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();

  const currentDaily = student?.sendingLimit ?? null;

  // Pre-populate daily from existing limit
  const [selectedPreset, setSelectedPreset] = useState<
    (typeof PRESETS)[number] | null
  >(resolvePreset(currentDaily));
  const [customDaily, setCustomDaily] = useState(
    currentDaily !== null && !resolvePreset(currentDaily)
      ? String(currentDaily)
      : "",
  );
  const [weeklyInput, setWeeklyInput] = useState(
    student?.weeklyLimit ? String(student.weeklyLimit) : "",
  );
  const [monthlyInput, setMonthlyInput] = useState(
    student?.monthlyLimit ? String(student.monthlyLimit) : "",
  );

  const [step, setStep] = useState<Step>("edit");
  const [enteredPin, setEnteredPin] = useState("");
  const [pinResetKey, setPinResetKey] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resolved values
  const resolvedDaily =
    customDaily.length > 0 ? Number(customDaily) : selectedPreset;
  const isDailyValid =
    resolvedDaily !== null &&
    Number.isFinite(resolvedDaily) &&
    resolvedDaily >= MIN_LIMIT &&
    resolvedDaily <= MAX_LIMIT;

  const weeklyValue = weeklyInput.length > 0 ? Number(weeklyInput) : null;
  const monthlyValue = monthlyInput.length > 0 ? Number(monthlyInput) : null;

  const isWeeklyValid =
    weeklyValue === null ||
    (Number.isFinite(weeklyValue) &&
      weeklyValue >= MIN_LIMIT &&
      weeklyValue <= MAX_LIMIT);
  const isMonthlyValid =
    monthlyValue === null ||
    (Number.isFinite(monthlyValue) &&
      monthlyValue >= MIN_LIMIT &&
      monthlyValue <= MAX_LIMIT);

  function handlePresetSelect(limit: (typeof PRESETS)[number]) {
    setSelectedPreset(limit);
    setCustomDaily("");
  }

  function handleCustomDailyChange(value: string) {
    setCustomDaily(sanitize(value));
    setSelectedPreset(null);
  }

  function handleContinue() {
    if (!isDailyValid || !isWeeklyValid || !isMonthlyValid) return;
    setSubmitError(null);
    setEnteredPin("");
    setPinResetKey((k) => k + 1);
    setStep("confirm");
  }

  async function handleConfirm() {
    if (!isDailyValid || enteredPin.length !== 4 || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await api.post("/api/profile/spending-limit", {
        pin: enteredPin,
        daily: resolvedDaily,
        weekly: weeklyValue,
        monthly: monthlyValue,
      });
      await refresh();
      setStep("success");
    } catch (err) {
      if (err instanceof ApiError) {
        try {
          const body = JSON.parse(err.message) as { error?: string };
          setSubmitError(body.error ?? "Failed to update spending limits.");
        } catch {
          setSubmitError("Failed to update spending limits.");
        }
      } else {
        setSubmitError("Failed to update spending limits.");
      }
      setEnteredPin("");
      setPinResetKey((k) => k + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!student) return null;

  // ── Step 1: Edit limits ────────────────────────────────────────────────────

  if (step === "edit") {
    return (
      <MobileLayout title="Spending Limits" showBack showNav>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-6 sm:px-6">
          <PageIntro
            eyebrow="Settings"
            title="Spending Limits"
            description="Set a daily sending cap to keep your account secure. Weekly and monthly limits are optional."
          />

          {/* Daily limit */}
          <SurfaceCard>
            <p className="mb-3 text-sm font-semibold text-foreground">
              Daily Limit{" "}
              <span className="text-destructive" aria-label="required">
                *
              </span>
            </p>
            <div className="mb-3 grid grid-cols-2 gap-2">
              {PRESETS.map((limit) => {
                const isSelected =
                  customDaily.length === 0 && selectedPreset === limit;
                return (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => handlePresetSelect(limit)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/60 text-foreground hover:border-primary/50"
                    }`}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-70">
                      Daily cap
                    </span>
                    <span className="mt-1 block text-lg font-bold">${limit}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-3 focus-within:border-primary">
              <span className="text-sm font-semibold text-muted-foreground">$</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Custom amount"
                value={customDaily}
                onChange={(e) => handleCustomDailyChange(e.target.value)}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
            </div>
            {resolvedDaily !== null && !isDailyValid && (
              <p className="mt-2 text-xs text-destructive">
                Daily limit must be between ${MIN_LIMIT} and ${MAX_LIMIT}
              </p>
            )}
          </SurfaceCard>

          {/* Weekly limit */}
          <SurfaceCard>
            <p className="mb-0.5 text-sm font-semibold text-foreground">
              Weekly Limit{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (Optional)
              </span>
            </p>
            <p className="mb-3 text-xs text-muted-foreground">
              Caps your total transfers across the week.
            </p>
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 transition-colors focus-within:border-primary ${
                !isDailyValid
                  ? "pointer-events-none border-border/40 bg-background/30 opacity-50"
                  : "border-border bg-background/60"
              }`}
            >
              <span className="text-sm font-semibold text-muted-foreground">$</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Not set"
                value={weeklyInput}
                onChange={(e) => setWeeklyInput(sanitize(e.target.value))}
                disabled={!isDailyValid}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed"
              />
              {weeklyInput && (
                <button
                  type="button"
                  onClick={() => setWeeklyInput("")}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Clear weekly limit"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {!isDailyValid && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Set a daily limit first to enable this field.
              </p>
            )}
            {weeklyInput && !isWeeklyValid && (
              <p className="mt-1.5 text-xs text-destructive">
                Weekly limit must be between ${MIN_LIMIT} and ${MAX_LIMIT}
              </p>
            )}
          </SurfaceCard>

          {/* Monthly limit */}
          <SurfaceCard>
            <p className="mb-0.5 text-sm font-semibold text-foreground">
              Monthly Limit{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (Optional)
              </span>
            </p>
            <p className="mb-3 text-xs text-muted-foreground">
              Caps your total transfers across the month.
            </p>
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 transition-colors focus-within:border-primary ${
                !isDailyValid
                  ? "pointer-events-none border-border/40 bg-background/30 opacity-50"
                  : "border-border bg-background/60"
              }`}
            >
              <span className="text-sm font-semibold text-muted-foreground">$</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Not set"
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(sanitize(e.target.value))}
                disabled={!isDailyValid}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed"
              />
              {monthlyInput && (
                <button
                  type="button"
                  onClick={() => setMonthlyInput("")}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Clear monthly limit"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {!isDailyValid && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Set a daily limit first to enable this field.
              </p>
            )}
            {monthlyInput && !isMonthlyValid && (
              <p className="mt-1.5 text-xs text-destructive">
                Monthly limit must be between ${MIN_LIMIT} and ${MAX_LIMIT}
              </p>
            )}
          </SurfaceCard>

          <Button
            onClick={handleContinue}
            disabled={!isDailyValid || !isWeeklyValid || !isMonthlyValid}
            className="w-full rounded-full py-6 text-base font-semibold"
          >
            Continue
          </Button>
        </div>
      </MobileLayout>
    );
  }

  // ── Step 2: PIN confirmation ───────────────────────────────────────────────

  if (step === "confirm") {
    return (
      <MobileLayout title="Verify PIN" showNav>
        <div className="mx-auto flex h-full w-full max-w-lg flex-1 flex-col px-4 pt-4 pb-6 sm:px-6">
          <PageIntro
            eyebrow="Verification"
            title="Enter your PIN"
            description="Confirm your identity to save your updated spending limits."
          />
          <SurfaceCard className="mt-4 flex flex-1 flex-col items-center justify-center gap-4">
            <PinInput
              key={pinResetKey}
              onComplete={(pin) => setEnteredPin(pin)}
            />
            {submitError && (
              <StateNotice tone="error" className="w-full text-center">
                {submitError}
              </StateNotice>
            )}
          </SurfaceCard>
          <div className="mt-4">
            <Button
              onClick={() => void handleConfirm()}
              disabled={enteredPin.length !== 4 || isSubmitting}
              className="w-full rounded-full py-6 text-base font-semibold"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </span>
              ) : (
                "Save Limits"
              )}
            </Button>
          </div>
        </div>
      </MobileLayout>
    );
  }

  // ── Step 3: Success ────────────────────────────────────────────────────────

  if (step === "success") {
    return (
      <MobileLayout showNav>
        <div className="mx-auto flex h-full w-full max-w-lg flex-1 flex-col items-center px-4 pt-10 pb-6 sm:px-6">
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-primary bg-background animate-bounce-in">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary">
              <Check
                className="h-8 w-8 text-primary-foreground"
                strokeWidth={3}
              />
            </div>
          </div>

          <div
            className="animate-fade-in-up"
            style={{ animationDelay: "200ms", animationFillMode: "both" }}
          >
            <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Limits updated
            </p>
            <h2 className="mb-1 text-center text-2xl font-bold text-foreground">
              Spending limits saved
            </h2>
            <p className="mb-8 text-center text-sm text-muted-foreground">
              Daily cap set to ${resolvedDaily}
              {weeklyValue ? `, weekly to $${weeklyValue}` : ""}
              {monthlyValue ? `, monthly to $${monthlyValue}` : ""}.
            </p>
          </div>

          <Button
            onClick={() => navigate("/profile")}
            className="mt-auto w-full max-w-md rounded-full py-6 text-base font-semibold"
          >
            Back to Profile
          </Button>
        </div>
      </MobileLayout>
    );
  }

  return null;
}
