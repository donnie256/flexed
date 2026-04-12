import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PinStep } from "../components/PinStep";
import { SendingLimitStep } from "../components/SendingLimitStep";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export function OnboardingPage() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [sendingLimit, setSendingLimit] = useState<number | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handlePinComplete(pin: string) {
    if (!pin) return;

    setIsPending(true);

    try {
      await api.post("/api/onboarding/pin", { pin });
      setPinError(null);
      setCurrentStep(2);
    } catch {
      setPinError("Failed to save PIN.");
    } finally {
      setIsPending(false);
    }
  }

  async function completeFlow(limit: number | null) {
    setIsPending(true);

    try {
      await api.post("/api/onboarding/complete", { sendingLimit: limit });
      setLimitError(null);
      setSendingLimit(limit);
      setIsComplete(true);

      // Refresh auth state so the router's RequireSession guard sees
      // onboardingCompleted = true, then navigate to dashboard.
      await refresh();
      navigate("/dashboard", { replace: true });
    } catch {
      setLimitError("Failed to save onboarding details.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(228,223,181,0.52),transparent_40%),linear-gradient(180deg,#f8f4ea_0%,#edf0dd_100%)] px-6 py-16">
      <section className="w-full max-w-xl rounded-4xl border border-[#c3cc9b] bg-[#fffdf7]/95 p-8 shadow-[0_22px_60px_rgba(95,111,82,0.14)] backdrop-blur sm:p-10">
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="space-y-3">
              <span className="inline-flex rounded-full border border-[#c3cc9b] bg-[#fbe8ce] px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-[#5f6f52]">
                {isComplete ? "Onboarding complete" : `Step ${currentStep} of 2`}
              </span>

              {!isComplete && currentStep === 1 ? (
                <>
                  <h1 className="text-3xl font-semibold tracking-tight text-[#3f4c36] sm:text-4xl">
                    Create your transaction PIN
                  </h1>
                  <p className="text-base leading-7 text-[#6f7f60]">
                    Choose a 4-digit PIN you&apos;ll use to approve transfers
                    and sensitive account actions.
                  </p>
                </>
              ) : currentStep === 2 ? (
                <>
                  <h1 className="text-3xl font-semibold tracking-tight text-[#3f4c36] sm:text-4xl">
                    Set your sending limit
                  </h1>
                  <p className="text-base leading-7 text-[#6f7f60]">
                    Define how much can be sent in a day so your account stays
                    secure and predictable.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-3xl font-semibold tracking-tight text-[#3f4c36] sm:text-4xl">
                    Security setup complete
                  </h1>
                  <p className="text-base leading-7 text-[#6f7f60]">
                    {sendingLimit !== null
                      ? `Your security setup is in place, including a daily sending limit of $${sendingLimit}.`
                      : "Your PIN is set. You can configure a sending limit anytime in settings."}
                  </p>
                </>
              )}
            </div>
          </div>

          {!isComplete && currentStep === 1 ? (
            <>
              <PinStep onComplete={handlePinComplete} />
              {pinError ? (
                <p className="text-sm text-[#aa6c39]">{pinError}</p>
              ) : null}
            </>
          ) : !isComplete && currentStep === 2 ? (
            <>
              <SendingLimitStep
                onBack={() => setCurrentStep(1)}
                onComplete={completeFlow}
                onSkip={() => completeFlow(null)}
              />
              {limitError ? (
                <p className="text-sm text-[#aa6c39]">{limitError}</p>
              ) : null}
            </>
          ) : (
            <div className="rounded-3xl border border-[#c3cc9b] bg-[#e4dfb5] px-5 py-4 text-sm leading-6 text-[#4b5d42]">
              PIN and sending limit secured for this onboarding session.
            </div>
          )}

          {isPending ? (
            <p className="text-sm text-[#6f7f60]">
              Saving your onboarding setup...
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
