import { useId, useRef, useState } from "react";
import { Button } from "./ui/Button";

type PinStepProps = {
  onComplete: (pin: string) => void;
};

type PinField = "pin" | "confirmPin";

function sanitizePin(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

export function PinStep({ onComplete }: PinStepProps) {
  const pinInputId = useId();
  const confirmInputId = useId();
  const confirmInputRef = useRef<HTMLInputElement>(null);
  const [pin, setPin] = useState<string>("");
  const [confirmPin, setConfirmPin] = useState<string>("");
  const [activeField, setActiveField] = useState<PinField | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);

  const pinIsComplete = pin.length === 4;
  const confirmIsComplete = confirmPin.length === 4;
  const pinsMatch = pinIsComplete && confirmIsComplete && pin === confirmPin;

  const showPinLengthError =
    (submitted || activeField === "pin" || pin.length > 0) && !pinIsComplete;
  const showConfirmLengthError =
    (submitted || activeField === "confirmPin" || confirmPin.length > 0) &&
    !confirmIsComplete;
  const showMismatchError =
    confirmPin.length > 0 &&
    confirmIsComplete &&
    pinIsComplete &&
    pin !== confirmPin;

  const isFormValid = pinIsComplete && confirmIsComplete && pinsMatch;

  function handleFieldChange(field: PinField, value: string) {
    const sanitizedValue = sanitizePin(value);

    if (field === "pin") {
      setPin(sanitizedValue);

      if (sanitizedValue.length === 4) {
        confirmInputRef.current?.focus();
      }

      return;
    }

    setConfirmPin(sanitizedValue);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);

    if (!isFormValid) {
      return;
    }

    const rawPin = pin;

    setPin("");
    setConfirmPin("");
    setActiveField(null);
    setSubmitted(false);
    onComplete(rawPin);
  }

  function preventPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={handleSubmit}
      noValidate
      aria-describedby="pin-step-guidance"
    >
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={pinInputId}
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Create PIN
        </label>
        <input
          id={pinInputId}
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="new-password"
          enterKeyHint="next"
          maxLength={4}
          value={pin}
          onChange={(event) => handleFieldChange("pin", event.target.value)}
          onFocus={() => setActiveField("pin")}
          onBlur={() => setActiveField(null)}
          onPaste={preventPaste}
          placeholder="0000"
          className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-lg tracking-[0.35em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          aria-invalid={showPinLengthError ? "true" : "false"}
          aria-describedby={
            showPinLengthError ? `${pinInputId}-error` : "pin-step-guidance"
          }
        />
        {showPinLengthError ? (
          <p id={`${pinInputId}-error`} className="text-xs text-destructive">
            PIN must be 4 digits
          </p>
        ) : (
          <p id="pin-step-guidance" className="text-xs text-muted-foreground">
            Enter a 4-digit PIN to secure future transactions.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={confirmInputId}
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Confirm PIN
        </label>
        <input
          id={confirmInputId}
          ref={confirmInputRef}
          name="confirmPin"
          type="password"
          inputMode="numeric"
          autoComplete="new-password"
          enterKeyHint="done"
          maxLength={4}
          value={confirmPin}
          onChange={(event) =>
            handleFieldChange("confirmPin", event.target.value)
          }
          onFocus={() => setActiveField("confirmPin")}
          onBlur={() => setActiveField(null)}
          onPaste={preventPaste}
          placeholder="0000"
          className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-lg tracking-[0.35em] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          aria-invalid={
            showConfirmLengthError || showMismatchError ? "true" : "false"
          }
          aria-describedby={
            showMismatchError
              ? `${confirmInputId}-mismatch`
              : showConfirmLengthError
                ? `${confirmInputId}-error`
                : undefined
          }
        />
        {showMismatchError ? (
          <p id={`${confirmInputId}-mismatch`} className="text-xs text-destructive">
            PINs do not match
          </p>
        ) : showConfirmLengthError ? (
          <p id={`${confirmInputId}-error`} className="text-xs text-destructive">
            PIN must be 4 digits
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Re-enter the same 4 digits to continue.
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={!isFormValid}
        className="w-full rounded-full py-4 text-base font-semibold"
      >
        Continue
      </Button>
    </form>
  );
}
