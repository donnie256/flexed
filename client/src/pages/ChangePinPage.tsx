import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, Shield } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { api, ApiError } from "../lib/api";

type Step = "duo" | "pin" | "success";

function generateMockCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function sanitizePin(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

export function ChangePinPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("duo");
  const [duoVerified, setDuoVerified] = useState(false);
  const [mockCode] = useState(generateMockCode);
  const [duoApproving, setDuoApproving] = useState(false);
  const duoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (step !== "duo") return;

    setDuoApproving(false);

    // Show the code for 3 seconds, then auto-approve
    const approveTimer = setTimeout(() => {
      setDuoApproving(true);
      duoTimerRef.current = setTimeout(() => {
        setDuoVerified(true);
        setStep("pin");
      }, 600);
    }, 3000);

    return () => {
      clearTimeout(approveTimer);
      if (duoTimerRef.current) clearTimeout(duoTimerRef.current);
    };
  }, [step]);

  // PIN entry state
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const confirmRef = useRef<HTMLInputElement>(null);

  const pinIsComplete = newPin.length === 4;
  const confirmIsComplete = confirmPin.length === 4;
  const pinsMatch = pinIsComplete && confirmIsComplete && newPin === confirmPin;
  const showMismatch =
    confirmPin.length > 0 &&
    confirmIsComplete &&
    pinIsComplete &&
    newPin !== confirmPin;

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);

    if (!pinsMatch || !duoVerified || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await api.post("/api/profile/pin", { pin: newPin });
      setDuoVerified(false);
      setStep("success");
    } catch (err) {
      if (err instanceof ApiError) {
        try {
          const body = JSON.parse(err.message) as { error?: string };
          setSubmitError(body.error ?? "Failed to update PIN.");
        } catch {
          setSubmitError("Failed to update PIN.");
        }
      } else {
        setSubmitError("Failed to update PIN.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Step 1: Mock Duo ───────────────────────────────────────────────────────

  if (step === "duo") {
    return (
      <MobileLayout title="Change PIN" showBack showNav>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pt-4 pb-6 sm:px-6">
          <PageIntro
            eyebrow="Security Verification"
            title="Verify your identity"
            description="Complete a quick authentication check before setting a new PIN."
          />
          <SurfaceCard>
            <div className="flex flex-col items-center gap-5 py-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-foreground">
                  Authentication Required
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Enter this code in your Duo Mobile app to approve.
                </p>
              </div>
              {duoApproving ? (
                <div className="flex w-full flex-col items-center gap-3 rounded-xl bg-primary/8 px-4 py-5 text-center">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
                    <div className="h-full animate-pulse rounded-full bg-primary" />
                  </div>
                  <p className="text-sm font-semibold text-primary">Approved — redirecting...</p>
                </div>
              ) : (
                <div className="w-full rounded-xl bg-background/60 px-4 py-5 text-center">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Verification Code
                  </p>
                  <p className="text-3xl font-bold tracking-[0.3em] text-foreground">
                    {mockCode}
                  </p>
                </div>
              )}
            </div>
          </SurfaceCard>
        </div>
      </MobileLayout>
    );
  }

  // ── Step 2: Set new PIN ────────────────────────────────────────────────────

  if (step === "pin" && duoVerified) {
    return (
      <MobileLayout title="Change PIN" showNav>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-6 sm:px-6">
          <PageIntro
            eyebrow="Step 2 of 2"
            title="Set a new PIN"
            description="Choose a new 4-digit PIN to secure your transfers."
          />
          <form onSubmit={(e) => void handlePinSubmit(e)} className="flex flex-col gap-4">
            <SurfaceCard className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  New PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="0000"
                  value={newPin}
                  onChange={(e) => {
                    const val = sanitizePin(e.target.value);
                    setNewPin(val);
                    if (val.length === 4) confirmRef.current?.focus();
                  }}
                  onPaste={(e) => e.preventDefault()}
                  className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-lg tracking-[0.3em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                {submitted && !pinIsComplete && (
                  <p className="text-xs text-destructive">PIN must be 4 digits</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Confirm PIN
                </label>
                <input
                  ref={confirmRef}
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="0000"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(sanitizePin(e.target.value))}
                  onPaste={(e) => e.preventDefault()}
                  className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-lg tracking-[0.3em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                {showMismatch && (
                  <p className="text-xs text-destructive">PINs do not match</p>
                )}
                {submitted && !confirmIsComplete && !showMismatch && (
                  <p className="text-xs text-destructive">PIN must be 4 digits</p>
                )}
              </div>

              {submitError && (
                <StateNotice tone="error">{submitError}</StateNotice>
              )}
            </SurfaceCard>

            <Button
              type="submit"
              disabled={!pinsMatch || isSubmitting}
              className="w-full rounded-full py-6 text-base font-semibold"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </span>
              ) : (
                "Set New PIN"
              )}
            </Button>
          </form>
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
              <Check className="h-8 w-8 text-primary-foreground" strokeWidth={3} />
            </div>
          </div>

          <div
            className="animate-fade-in-up"
            style={{ animationDelay: "200ms", animationFillMode: "both" }}
          >
            <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              PIN updated
            </p>
            <h2 className="mb-1 text-center text-2xl font-bold text-foreground">
              PIN changed successfully
            </h2>
            <p className="mb-8 text-center text-sm text-muted-foreground">
              Your new 4-digit PIN is active. Use it to confirm future
              transfers.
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
