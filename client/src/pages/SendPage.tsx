import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Check, Search, Loader2 } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { UserAvatar } from "../components/UserAvatar";
import { NumPad } from "../components/NumPad";
import { PinInput } from "../components/PinInput";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { ApiError, api } from "../lib/api";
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
    createdAt: string;
  };
  senderBalance: number;
};

type Step = "recipient" | "amount" | "confirm" | "result";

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

export function SendPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("recipient");
  const [topFriends, setTopFriends] = useState<Recipient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Recipient[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(
    null,
  );
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [enteredPin, setEnteredPin] = useState("");
  const [pinResetKey, setPinResetKey] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SendResponse | null>(null);
  const requestIdRef = useRef(createRequestId());

  const numericAmount = parseFloat(amountInput) || 0;
  const isAmountValid =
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

  function selectRecipient(r: Recipient) {
    setSelectedRecipient(r);
    setSubmitError(null);
    setStep("amount");
  }

  function goToConfirm() {
    if (!isAmountValid) return;
    setEnteredPin("");
    setPinResetKey((k) => k + 1);
    setSubmitError(null);
    setStep("confirm");
  }

  async function handleSend() {
    if (!selectedRecipient || enteredPin.length !== 4 || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.post<SendResponse>("/api/transfers/send", {
        recipientId: selectedRecipient.id,
        amount: numericAmount,
        pin: enteredPin,
        requestId: requestIdRef.current,
      });

      setResult(response);
      setStep("result");
      await refresh();
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setSubmitError(msg);
      // Reset PIN on error so user can re-enter
      setEnteredPin("");
      setPinResetKey((k) => k + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetFlow() {
    setStep("recipient");
    setSelectedRecipient(null);
    setAmountInput("");
    setNote("");
    setEnteredPin("");
    setSubmitError(null);
    setResult(null);
    requestIdRef.current = createRequestId();
  }

  // ── Recipient step ──────────────────────────────────────────────────────────
  if (step === "recipient") {
    const displayList = normalizedSearch ? searchResults : topFriends;

    return (
      <MobileLayout
        title="Send Flex"
        showBack
        backTo="/dashboard"
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="flex flex-col gap-4 px-4 pt-4 pb-4">
          <p className="text-sm text-muted-foreground">
            Send Flex to a friend
          </p>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Name or email"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {/* Frequent */}
          {!normalizedSearch && topFriends.length > 0 && (
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-3">
                Frequent
              </p>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {topFriends.slice(0, 5).map((f) => (
                  <UserAvatar
                    key={f.id}
                    initials={getInitials(f.firstName, f.lastName)}
                    name={f.firstName}
                    size="sm"
                    onClick={() => selectRecipient(f)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* List */}
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-3">
              {normalizedSearch ? "Results" : "All Contacts"}
            </p>
            {searchLoading ? (
              <p className="text-sm text-muted-foreground">Searching...</p>
            ) : displayList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {normalizedSearch ? "No results found." : "No contacts available."}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {displayList.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => selectRecipient(r)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm flex-shrink-0">
                      {getInitials(r.firstName, r.lastName)}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-foreground">
                        {r.firstName} {r.lastName}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {r.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </MobileLayout>
    );
  }

  // ── Amount step ─────────────────────────────────────────────────────────────
  if (step === "amount" && selectedRecipient) {
    return (
      <MobileLayout
        title="Enter Amount"
        showBack
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="flex-1 flex flex-col pt-4">
          {/* Recipient */}
          <div className="flex items-center gap-3 px-4 mb-2">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
              {getInitials(
                selectedRecipient.firstName,
                selectedRecipient.lastName,
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Sending to {selectedRecipient.firstName}{" "}
                {selectedRecipient.lastName}
              </p>
              <p className="text-[10px] text-muted-foreground">
                Balance: {student?.flexBalance.toFixed(2)} Flex
              </p>
            </div>
          </div>

          {/* Amount display */}
          <div className="text-center py-6">
            <p className="text-5xl font-bold text-foreground">
              {amountInput || "0"}{" "}
              <span className="text-2xl text-primary">Flex</span>
            </p>
            {numericAmount > 0 && numericAmount < 5 && (
              <p className="text-xs text-destructive mt-1">
                Minimum send amount is 5 Flex
              </p>
            )}
            {student && numericAmount > student.flexBalance && (
              <p className="text-xs text-destructive mt-1">
                Insufficient balance
              </p>
            )}
          </div>

          {/* Note */}
          <div className="px-4 mb-4">
            <input
              type="text"
              placeholder="Add a note (e.g. Coffee run)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-card rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:border-primary focus:outline-none"
            />
          </div>

          {/* NumPad */}
          <div className="mt-auto">
            <NumPad
              value={amountInput}
              onChange={setAmountInput}
              maxValue={student?.flexBalance}
            />
            <div className="px-4 py-4">
              <Button
                onClick={goToConfirm}
                disabled={!isAmountValid}
                className="w-full py-6 rounded-xl text-base font-semibold press-scale"
              >
                Review Transfer
              </Button>
            </div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  // ── Confirm step ────────────────────────────────────────────────────────────
  if (step === "confirm" && selectedRecipient) {
    return (
      <MobileLayout
        title="Confirm Transfer"
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="flex-1 flex flex-col px-4 pt-6 pb-4">
          {/* Recipient */}
          <div className="flex flex-col items-center gap-2 mb-6">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
                {getInitials(
                  selectedRecipient.firstName,
                  selectedRecipient.lastName,
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                <Check className="w-3 h-3 text-primary-foreground" />
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
              Sending to
            </p>
            <p className="text-lg font-bold text-foreground">
              {selectedRecipient.firstName} {selectedRecipient.lastName}
            </p>
          </div>

          {/* Amount card */}
          <div className="bg-card rounded-2xl p-5 mb-4 text-center">
            <p className="text-4xl font-bold text-foreground">
              {amountInput}{" "}
              <span className="text-xl text-primary">Flex</span>
            </p>
            {note && (
              <div className="mt-3 inline-flex items-center gap-1 bg-secondary/50 rounded-full px-3 py-1">
                <span className="text-xs text-foreground">{note}</span>
              </div>
            )}
          </div>

          {/* PIN entry */}
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <p className="text-xs text-muted-foreground text-center">
              Enter your 4-digit PIN to confirm
            </p>
            <PinInput
              key={pinResetKey}
              onComplete={(p) => setEnteredPin(p)}
            />
            {submitError && (
              <p className="text-xs text-destructive font-medium text-center">
                {submitError}
              </p>
            )}
          </div>

          {/* CTA */}
          <div className="mt-auto pt-4">
            <Button
              onClick={() => void handleSend()}
              disabled={enteredPin.length !== 4 || isSubmitting}
              className="w-full py-6 rounded-xl text-base font-semibold press-scale"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                </span>
              ) : (
                "Send Now"
              )}
            </Button>
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              By sending, you agree to Flexed terms of use
            </p>
          </div>
        </div>
      </MobileLayout>
    );
  }

  // ── Result step ─────────────────────────────────────────────────────────────
  if (step === "result" && selectedRecipient && result) {
    return (
      <MobileLayout showNav>
        <div className="flex-1 flex flex-col items-center px-4 pt-10 pb-4">
          {/* Checkmark */}
          <div className="w-24 h-24 rounded-full border-4 border-primary bg-background flex items-center justify-center mb-6 animate-bounce-in">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
              <Check
                className="w-8 h-8 text-primary-foreground"
                strokeWidth={3}
              />
            </div>
          </div>

          <div
            className="animate-fade-in-up"
            style={{ animationDelay: "200ms", animationFillMode: "both" }}
          >
            <h2 className="text-2xl font-bold text-foreground mb-1 text-center">
              Sent successfully!
            </h2>
            <p className="text-sm text-muted-foreground mb-8 text-center">
              {amountInput} Flex sent to {selectedRecipient.firstName}{" "}
              {selectedRecipient.lastName}
            </p>
          </div>

          {/* New balance */}
          <div
            className="w-full bg-card rounded-2xl p-5 mb-4 text-center animate-fade-in-up"
            style={{ animationDelay: "350ms", animationFillMode: "both" }}
          >
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">
              New Balance
            </p>
            <p className="text-3xl font-bold text-foreground">
              {result.senderBalance.toFixed(2)}{" "}
              <span className="text-lg text-primary">Flex</span>
            </p>
          </div>

          {/* Info cards */}
          <div
            className="w-full flex gap-3 mb-8 animate-fade-in-up"
            style={{ animationDelay: "500ms", animationFillMode: "both" }}
          >
            <div className="flex-1 bg-card rounded-xl p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                {getInitials(
                  selectedRecipient.firstName,
                  selectedRecipient.lastName,
                )}
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Recipient
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {selectedRecipient.firstName} {selectedRecipient.lastName}
                </p>
              </div>
            </div>
            <div className="flex-1 bg-card rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                Status
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <p className="text-sm font-semibold text-foreground">
                  Completed
                </p>
              </div>
            </div>
          </div>

          {/* CTAs */}
          <div className="mt-auto w-full space-y-3">
            <Button
              onClick={() => navigate("/dashboard")}
              className="w-full py-6 rounded-xl text-base font-semibold press-scale"
            >
              Back to Home
            </Button>
            <button
              onClick={resetFlow}
              className="w-full text-sm text-primary font-medium hover:underline"
            >
              Send Again
            </button>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return null;
}
