import { Loader2 } from "lucide-react";
import type { PendingPaymentRequest } from "../../lib/requests";
import { Button } from "../ui/Button";
import { StateNotice } from "../ui/StateNotice";
import { SurfaceCard } from "../ui/SurfaceCard";
import { PinInput } from "../PinInput";

type AcceptRequestPinModalProps = {
  enteredPin: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onPinComplete: (pin: string) => void;
  pinResetKey: number;
  request: PendingPaymentRequest;
  submitError: string | null;
};

export function AcceptRequestPinModal({
  enteredPin,
  isSubmitting,
  onCancel,
  onConfirm,
  onPinComplete,
  pinResetKey,
  request,
  submitError,
}: AcceptRequestPinModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border/40 bg-card p-5 shadow-[0_20px_60px_rgba(33,41,28,0.25)]">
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
        </SurfaceCard>

        <div className="mb-4 flex flex-col items-center gap-3">
          <PinInput key={pinResetKey} onComplete={onPinComplete} />
          {submitError ? (
            <StateNotice tone="error" className="w-full text-center">
              {submitError}
            </StateNotice>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          <Button
            onClick={onConfirm}
            disabled={enteredPin.length !== 4 || isSubmitting}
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
      </div>
    </div>
  );
}
