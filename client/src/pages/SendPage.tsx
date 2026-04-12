import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowDownLeft, Check, Loader2, Search, Send, X } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { NumPad } from "../components/NumPad";
import { PinInput } from "../components/PinInput";
import { Button } from "../components/ui/Button";
import { PageIntro } from "../components/ui/PageIntro";
import { Skeleton } from "../components/ui/Skeleton";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { ApiError, api } from "../lib/api";
import { type CreatePaymentRequestResponse } from "../lib/requests";
import { getInitials } from "../lib/utils";

type Recipient = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolName: string;
};

type SendResponse = {
  ok: true;
  duplicated: boolean;
  transfer: {
    id: string;
    amount: number;
    note: string | null;
    createdAt: string;
  };
  senderBalance: number;
};

type FlowStep = "recipient" | "amount" | "result";
type MoneyAction = "pay" | "request";

type PinConfirmationAlertProps = {
  enteredPin: string;
  isSubmitting: boolean;
  note: string;
  onCancel: () => void;
  onConfirm: () => void;
  onPinComplete: (pin: string) => void;
  pinResetKey: number;
  recipient: Recipient;
  submitError: string | null;
  amountInput: string;
};

function createRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `send-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getApiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Transfer could not be completed.";
  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    return parsed.error ?? "Transfer could not be completed.";
  } catch {
    return "Transfer could not be completed.";
  }
}

function PinConfirmationAlert({
  amountInput,
  enteredPin,
  isSubmitting,
  note,
  onCancel,
  onConfirm,
  onPinComplete,
  pinResetKey,
  recipient,
  submitError,
}: PinConfirmationAlertProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border/40 bg-card p-5 shadow-[0_20px_60px_rgba(33,41,28,0.25)]">
        <div className="mb-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Confirm payment
          </p>
          <h2 className="mt-2 text-xl font-semibold text-foreground">
            Enter your PIN
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review this payment, then confirm with your 4-digit PIN.
          </p>
        </div>

        <SurfaceCard className="mb-4 bg-background/60 p-4 text-center">
          <p className="text-lg font-semibold text-foreground">
            {recipient.firstName} {recipient.lastName}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{recipient.email}</p>
          <p className="mt-4 text-3xl font-bold text-foreground">
            ${amountInput} <span className="text-lg text-primary">Flex</span>
          </p>
          {note ? (
            <div className="mt-3 inline-flex items-center rounded-full bg-secondary/50 px-3 py-1">
              <span className="text-xs text-foreground">{note}</span>
            </div>
          ) : null}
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
                <Loader2 className="h-4 w-4 animate-spin" /> Sending...
              </span>
            ) : (
              "Confirm payment"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full rounded-full py-4 text-base font-semibold"
          >
            Cancel transaction
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SendPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preselected = (location.state as { recipient?: Recipient } | null)
    ?.recipient ?? null;

  const [step, setStep] = useState<FlowStep>(preselected ? "amount" : "recipient");
  const [topFriends, setTopFriends] = useState<Recipient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Recipient[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(
    preselected,
  );
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [enteredPin, setEnteredPin] = useState("");
  const [showPinAlert, setShowPinAlert] = useState(false);
  const [pinResetKey, setPinResetKey] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SendResponse | null>(null);
  const [completedAction, setCompletedAction] = useState<MoneyAction | null>(
    null,
  );
  const requestIdRef = useRef(createRequestId());

  const numericAmount = parseFloat(amountInput) || 0;
  const isRequestAmountValid = numericAmount >= 5;
  const isPayAmountValid =
    numericAmount >= 5 &&
    student != null &&
    numericAmount <= student.flexBalance;

  useEffect(() => {
    api
      .get<{ friends: Recipient[] }>("/api/transfers/top-friends")
      .then((d) => setTopFriends(d.friends))
      .catch(() => {});
  }, []);

  const normalizedSearch = searchQuery.trim();

  useEffect(() => {
    if (!normalizedSearch) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      api
        .get<{ recipients: Recipient[] }>(
          `/api/transfers/search?q=${encodeURIComponent(normalizedSearch)}`,
        )
        .then((d) => setSearchResults(d.recipients))
        .catch(() => setSearchResults([]))
        .finally(() => setSearchLoading(false));
    }, 300);

    return () => window.clearTimeout(timer);
  }, [normalizedSearch]);

  function selectRecipient(recipient: Recipient) {
    setSelectedRecipient(recipient);
    setSubmitError(null);
    setStep("amount");
  }

  function goToConfirm() {
    if (!isPayAmountValid) return;
    setEnteredPin("");
    setPinResetKey((current) => current + 1);
    setSubmitError(null);
    setShowPinAlert(true);
  }

  async function handlePay() {
    if (!selectedRecipient || enteredPin.length !== 4 || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.post<SendResponse>("/api/transfers/send", {
        recipientId: selectedRecipient.id,
        amount: numericAmount,
        pin: enteredPin,
        requestId: requestIdRef.current,
        note,
      });

      setCompletedAction("pay");
      setShowPinAlert(false);
      setResult(response);
      setStep("result");
      await refresh();
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
      setEnteredPin("");
      setPinResetKey((current) => current + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRequest() {
    if (!selectedRecipient || !isRequestAmountValid || isSubmitting) return;

    if (!note.trim()) {
      setSubmitError("Add a reason before sending the request.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await api.post<CreatePaymentRequestResponse>("/api/transfers/requests", {
        recipientId: selectedRecipient.id,
        amount: numericAmount,
        reason: note,
        requestKey: requestIdRef.current,
      });

      setCompletedAction("request");
      setResult(null);
      setStep("result");
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetFlow() {
    setStep("recipient");
    setSelectedRecipient(null);
    setSearchQuery("");
    setSearchResults([]);
    setAmountInput("");
    setNote("");
    setEnteredPin("");
    setShowPinAlert(false);
    setSubmitError(null);
    setResult(null);
    setCompletedAction(null);
    requestIdRef.current = createRequestId();
  }

  function cancelTransaction() {
    setEnteredPin("");
    setPinResetKey((current) => current + 1);
    setSubmitError(null);
    setShowPinAlert(false);
    navigate("/dashboard", { replace: true });
  }

  if (step === "recipient") {
    const displayList = normalizedSearch ? searchResults : topFriends;

    return (
      <MobileLayout
        title="Send / Request"
        showBack
        showNav
        backTo="/dashboard"
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:px-8">
          <PageIntro
            eyebrow="Step 1"
            title="Choose a person"
            description="Search for a student or pick one of your top friends to continue."
          />

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Name or email"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full rounded-xl border border-border bg-card py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <SurfaceCard>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {normalizedSearch ? "Search results" : "Suggestions"}
            </p>
            {searchLoading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 rounded-xl bg-background/60 p-3">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayList.length === 0 ? (
              <StateNotice>
                {normalizedSearch
                  ? "No results found."
                  : "Start typing to search the student directory."}
              </StateNotice>
            ) : (
              <div className="flex flex-col gap-2">
                {displayList.map((recipient) => (
                  <button
                    key={recipient.id}
                    onClick={() => selectRecipient(recipient)}
                    className="flex items-center gap-3 rounded-xl bg-background/60 p-3 text-left transition-colors hover:bg-secondary/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {getInitials(recipient.firstName, recipient.lastName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {recipient.firstName} {recipient.lastName}
                      </p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {recipient.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </MobileLayout>
    );
  }

  if (step === "amount" && selectedRecipient) {
    return (
      <MobileLayout
        title="Send / Request"
        showBack
        showNav
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="mx-auto flex h-full w-full max-w-3xl flex-1 flex-col px-4 pt-4 pb-4 sm:px-6 lg:px-8">
          <PageIntro
            eyebrow="Step 2"
            title="Enter an amount"
            description="Choose an amount, add a note if you want, then decide whether to request it or pay it."
          />

          <SurfaceCard className="mb-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {getInitials(
                    selectedRecipient.firstName,
                    selectedRecipient.lastName,
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {selectedRecipient.firstName} {selectedRecipient.lastName}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {selectedRecipient.email}
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                <Check className="h-3 w-3" />
                Selected
              </div>
            </div>
          </SurfaceCard>

          <div className="py-6 text-center">
            <p className="text-5xl font-bold text-foreground">
              ${amountInput || "0"}{" "}
              <span className="text-2xl text-primary">Flex</span>
            </p>
            {student && numericAmount > student.flexBalance ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Not enough balance to pay this amount. You can still request it.
              </p>
            ) : numericAmount > 0 && numericAmount < 5 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Min. 5 Flex to send or request
              </p>
            ) : null}
          </div>

          <div className="mb-4">
            <input
              type="text"
              placeholder="What’s this for?"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {submitError && !showPinAlert ? (
            <StateNotice tone="error" className="mb-4">
              {submitError}
            </StateNotice>
          ) : null}

          <div className="mt-auto">
            <NumPad
              value={amountInput}
              onChange={setAmountInput}
              maxValue={student?.flexBalance}
            />
            <div className="mx-auto grid w-full max-w-md gap-3 py-4 sm:grid-cols-2">
              <Button
                variant="outline"
                onClick={() => void handleRequest()}
                disabled={!isRequestAmountValid || isSubmitting}
                className="w-full rounded-full py-4 text-base font-semibold"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Requesting...
                  </span>
                ) : (
                  <>
                    <ArrowDownLeft className="h-4 w-4" /> Request
                  </>
                )}
              </Button>
              <Button
                onClick={goToConfirm}
                disabled={!isPayAmountValid || isSubmitting}
                className="w-full rounded-full py-4 text-base font-semibold"
              >
                <Send className="h-4 w-4" /> Send
              </Button>
            </div>
          </div>
        </div>
        {showPinAlert ? (
          <PinConfirmationAlert
            amountInput={amountInput}
            enteredPin={enteredPin}
            isSubmitting={isSubmitting}
            note={note}
            onCancel={cancelTransaction}
            onConfirm={() => void handlePay()}
            onPinComplete={setEnteredPin}
            pinResetKey={pinResetKey}
            recipient={selectedRecipient}
            submitError={submitError}
          />
        ) : null}
      </MobileLayout>
    );
  }

  if (step === "result" && selectedRecipient && completedAction) {
    const isPay = completedAction === "pay";

    return (
      <MobileLayout showNav>
        <div className="mx-auto flex h-full w-full max-w-3xl flex-1 flex-col items-center px-4 pt-10 pb-6 sm:px-6 lg:px-8">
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
              {isPay ? "Payment complete" : "Request sent"}
            </p>
            <h2 className="mb-1 text-center text-2xl font-bold text-foreground">
              {isPay ? "Payment sent" : "Request sent"}
            </h2>
            <p className="mb-8 text-center text-sm text-muted-foreground">
              ${amountInput} Flex {isPay ? "sent to" : "requested from"}{" "}
              {selectedRecipient.firstName} {selectedRecipient.lastName}
            </p>
          </div>

          {isPay && result ? (
            <SurfaceCard
              className="mb-4 w-full text-center animate-fade-in-up"
              style={{ animationDelay: "350ms", animationFillMode: "both" }}
            >
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                New Balance
              </p>
              <p className="text-3xl font-bold text-foreground">
                ${result.senderBalance.toFixed(2)}{" "}
                <span className="text-lg text-primary">Flex</span>
              </p>
            </SurfaceCard>
          ) : null}

          <div
            className="mb-8 grid w-full gap-3 animate-fade-in-up sm:grid-cols-2"
            style={{ animationDelay: "500ms", animationFillMode: "both" }}
          >
            <SurfaceCard className="flex items-center gap-3 rounded-xl p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {getInitials(
                  selectedRecipient.firstName,
                  selectedRecipient.lastName,
                )}
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Recipient
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {selectedRecipient.firstName} {selectedRecipient.lastName}
                </p>
              </div>
            </SurfaceCard>
            <SurfaceCard className="rounded-xl p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-primary" />
                <p className="text-sm font-semibold text-foreground">
                  {isPay ? "Completed" : "Request sent"}
                </p>
              </div>
            </SurfaceCard>
          </div>

          <div className="mt-auto w-full max-w-md space-y-3">
            <Button
              onClick={() => navigate("/dashboard")}
              className="w-full rounded-full py-6 text-base font-semibold"
            >
              Back to Home
            </Button>
            <button
              onClick={resetFlow}
              className="w-full text-sm font-medium text-primary hover:underline"
            >
              Start another transfer
            </button>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return null;
}
