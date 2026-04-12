import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { PendingPaymentRequest } from "../../lib/requests";
import { Button } from "../ui/Button";
import { StateNotice } from "../ui/StateNotice";
import { SurfaceCard } from "../ui/SurfaceCard";
import { PinInput } from "../PinInput";
import { formatExpiry } from "../../lib/utils";

type AcceptRequestPinModalProps = {
  currentBalance: number;
  isSubmitting: boolean;
  isSuccess: boolean;
  onCancel: () => void;
  onConfirm: (pin: string) => void;
  pinResetKey: number;
  request: PendingPaymentRequest;
  submitError: string | null;
};

export function AcceptRequestPinModal({
  currentBalance,
  isSubmitting,
  isSuccess,
  onCancel,
  onConfirm,
  pinResetKey,
  request,
  submitError,
}: AcceptRequestPinModalProps) {
  const [pin, setPin] = useState("");

  useEffect(() => {
    setPin("");
  }, [pinResetKey]);

  function handlePinComplete(value: string) {
    setPin(value);
    if (!isSubmitting) {
      onConfirm(value);
    }
  }

  const canAfford = currentBalance >= request.amount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border/40 bg-card p-5 shadow-[0_20px_60px_rgba(33,41,28,0.25)]">
        {isSuccess ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">Accepted!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              ${request.amount.toFixed(2)} Flex sent to {request.counterpartyName}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Accept request
              </p>
              <h2 className="mt-2 text-xl font-semibold text-foreground">
                Enter your PIN
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Confirm this payment request with your 4-digit PIN.
              </p>
            </div>

            <SurfaceCard className="mb-4 bg-background/60 p-4 text-center">
              <p className="text-lg font-semibold text-foreground">
                {request.counterpartyName}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {request.counterpartyEmail}
              </p>
              <p className="mt-4 text-3xl font-bold text-foreground">
                ${request.amount.toFixed(2)}{" "}
                <span className="text-lg text-primary">Flex</span>
              </p>
              <div className="mt-3 inline-flex items-center rounded-full bg-secondary/50 px-3 py-1">
                <span className="text-xs text-foreground">{request.reason}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-3 text-[11px] text-muted-foreground">
                <span>
                  Balance:{" "}
                  <span
                    className={`font-semibold ${canAfford ? "text-foreground" : "text-destructive"}`}
                  >
                    ${currentBalance.toFixed(2)}
                  </span>
                </span>
                <span>{formatExpiry(request.expiresAt)}</span>
              </div>
            </SurfaceCard>

            {!canAfford ? (
              <StateNotice tone="error" className="mb-4">
                Your balance is too low to accept this request.
              </StateNotice>
            ) : null}

            <div className="mb-4 flex flex-col items-center gap-3">
              <PinInput key={pinResetKey} onComplete={handlePinComplete} />
              {submitError ? (
                <StateNotice tone="error" className="w-full text-center">
                  {submitError}
                </StateNotice>
              ) : null}
            </div>

            <div className="flex flex-col gap-3">
              <Button
                onClick={() => pin.length === 4 && !isSubmitting && onConfirm(pin)}
                disabled={pin.length !== 4 || isSubmitting}
                className="w-full rounded-full py-4 text-base font-semibold"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Accepting...
                  </span>
                ) : (
                  "Accept request"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
                className="w-full rounded-full py-4 text-base font-semibold"
              >
                Cancel
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
