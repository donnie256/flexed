"use client";

import { useId, useRef, useState } from "react";

type PinStepProps = {
  onComplete: (hashedPin: string) => void;
};

type PinField = "pin" | "confirmPin";

function sanitizePin(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

function hashPin(pin: string): string {
  let hash = 5381;

  for (const character of pin) {
    hash = (hash * 33) ^ character.charCodeAt(0);
  }

  return `pin_${(hash >>> 0).toString(16).padStart(8, "0")}`;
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
    confirmPin.length > 0 && confirmIsComplete && pinIsComplete && pin !== confirmPin;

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

    const hashedPin = hashPin(pin);

    setPin("");
    setConfirmPin("");
    setActiveField(null);
    setSubmitted(false);
    onComplete(hashedPin);
  }

  function preventPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
  }

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit}
      noValidate
      aria-describedby="pin-step-guidance"
    >
      <div className="space-y-2">
        <label
          htmlFor={pinInputId}
          className="text-sm font-semibold tracking-[0.08em] text-[#5f6f52] uppercase"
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
          className="w-full rounded-2xl border border-[#c3cc9b] bg-[#f8f7ef] px-4 py-3 text-lg tracking-[0.35em] text-[#4b5d42] outline-none transition placeholder:text-[#a0ab7d] focus:border-[#9ab17a] focus:ring-2 focus:ring-[#9ab17a]/35"
          placeholder="0000"
          aria-invalid={showPinLengthError ? "true" : "false"}
          aria-describedby={showPinLengthError ? `${pinInputId}-error` : undefined}
        />
        {showPinLengthError ? (
          <p id={`${pinInputId}-error`} className="text-sm text-[#aa6c39]">
            PIN must be 4 digits
          </p>
        ) : (
          <p id="pin-step-guidance" className="text-sm text-[#6f7f60]">
            Enter a 4-digit PIN to secure future transactions.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor={confirmInputId}
          className="text-sm font-semibold tracking-[0.08em] text-[#5f6f52] uppercase"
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
          className="w-full rounded-2xl border border-[#c3cc9b] bg-[#f8f7ef] px-4 py-3 text-lg tracking-[0.35em] text-[#4b5d42] outline-none transition placeholder:text-[#a0ab7d] focus:border-[#9ab17a] focus:ring-2 focus:ring-[#9ab17a]/35"
          placeholder="0000"
          aria-invalid={showConfirmLengthError || showMismatchError ? "true" : "false"}
          aria-describedby={
            showMismatchError
              ? `${confirmInputId}-mismatch`
              : showConfirmLengthError
                ? `${confirmInputId}-error`
                : undefined
          }
        />
        {showMismatchError ? (
          <p id={`${confirmInputId}-mismatch`} className="text-sm text-[#aa6c39]">
            PINs do not match
          </p>
        ) : showConfirmLengthError ? (
          <p id={`${confirmInputId}-error`} className="text-sm text-[#aa6c39]">
            PIN must be 4 digits
          </p>
        ) : (
          <p className="text-sm text-[#6f7f60]">
            Re-enter the same 4 digits to continue.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={!isFormValid}
        className="inline-flex w-full items-center justify-center rounded-full bg-[#5f6f52] px-5 py-3 text-sm font-semibold tracking-[0.08em] text-[#fbe8ce] uppercase transition hover:bg-[#4f5e45] disabled:cursor-not-allowed disabled:bg-[#c3cc9b] disabled:text-[#6f7f60]"
      >
        Continue
      </button>
    </form>
  );
}
