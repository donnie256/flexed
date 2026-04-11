"use client";

import { useState } from "react";

import { savePinAction } from "./actions";
import { PinStep } from "@/components/shared/PinStep";
import { SendingLimitStep } from "@/components/shared/SendingLimitStep";

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [sendingLimit, setSendingLimit] = useState<number | null>(null);
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [pinError, setPinError] = useState<string | null>(null);

  async function handlePinComplete(hashedPin: string) {
    if (!hashedPin) return;

    try {
      await savePinAction(hashedPin);
      setPinError(null);
      setCurrentStep(2);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Failed to save PIN. Please try again.");
    }
  }

  function handleSendingLimitComplete(limit: number) {
    setSendingLimit(limit);
    setIsComplete(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,rgba(228,223,181,0.52),transparent_40%),linear-gradient(180deg,#f8f4ea_0%,#edf0dd_100%)] px-6 py-16">
      <section className="w-full max-w-xl rounded-4xl border border-[#c3cc9b] bg-[#fffdf7]/95 p-8 shadow-[0_22px_60px_rgba(95,111,82,0.14)] backdrop-blur sm:p-10">
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="space-y-3">
              <span className="inline-flex rounded-full border border-[#c3cc9b] bg-[#fbe8ce] px-3 py-1 text-xs font-semibold tracking-[0.24em] text-[#5f6f52] uppercase">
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
            <SendingLimitStep
              onBack={() => setCurrentStep(1)}
              onComplete={handleSendingLimitComplete}
              onSkip={() => setIsComplete(true)}
            />
          ) : (
            <div className="rounded-3xl border border-[#c3cc9b] bg-[#e4dfb5] px-5 py-4 text-sm leading-6 text-[#4b5d42]">
              PIN and sending limit secured for this onboarding session. This
              onboarding flow now ends at Step 2.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
