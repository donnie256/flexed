import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { PinStep } from "../components/PinStep";
import { SendingLimitStep } from "../components/SendingLimitStep";
import { MobileLayout } from "../components/layout/MobileLayout";
import { PageIntro } from "../components/ui/PageIntro";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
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
      setPinError("Failed to save PIN. Please try again.");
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

      await refresh();
      navigate("/dashboard", { replace: true });
    } catch {
      setLimitError("Failed to save onboarding details. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  const eyebrow = isComplete ? "Complete" : `Step ${currentStep} of 2`;

  const title = isComplete
    ? "Security setup complete"
    : currentStep === 1
      ? "Create your transaction PIN"
      : "Set your sending limit";

  const description = isComplete
    ? sendingLimit !== null
      ? `Your security setup is in place, including a daily sending limit of $${sendingLimit}.`
      : "Your PIN is set. You can configure a sending limit anytime in settings."
    : currentStep === 1
      ? "Choose a 4-digit PIN you'll use to approve transfers and sensitive account actions."
      : "Define how much can be sent in a day so your account stays secure and predictable.";

  return (
    <MobileLayout>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pb-6 pt-4 sm:px-6">
        <PageIntro eyebrow={eyebrow} title={title} description={description} />

        <SurfaceCard>
          {!isComplete && currentStep === 1 ? (
            <>
              <PinStep onComplete={(pin) => void handlePinComplete(pin)} />
              {pinError && (
                <StateNotice tone="error" className="mt-4">
                  {pinError}
                </StateNotice>
              )}
            </>
          ) : !isComplete && currentStep === 2 ? (
            <>
              <SendingLimitStep
                onBack={() => setCurrentStep(1)}
                onComplete={(limit) => void completeFlow(limit)}
                onSkip={() => void completeFlow(null)}
              />
              {limitError && (
                <StateNotice tone="error" className="mt-4">
                  {limitError}
                </StateNotice>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Check className="h-8 w-8 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                PIN and spending limit secured.
              </p>
            </div>
          )}

          {isPending && (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Saving...
            </p>
          )}
        </SurfaceCard>
      </div>
    </MobileLayout>
  );
}
