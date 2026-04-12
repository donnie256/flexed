import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError, api } from "../lib/api";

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
    requestId: string;
    senderId: string;
    recipientId: string;
    amount: number;
    createdAt: string;
    type: "SEND";
  };
  senderBalance: number;
  recipientBalance: number;
};

type PageStep = "recipient" | "amount" | "pin" | "result";

function createRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `send-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getApiErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "Transfer could not be completed.";
  }

  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    return parsed.error ?? "Transfer could not be completed.";
  } catch {
    return "Transfer could not be completed.";
  }
}

export function SendPage() {
  const { refresh } = useAuth();
  const [step, setStep] = useState<PageStep>("recipient");
  const [topFriends, setTopFriends] = useState<Recipient[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Recipient[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [pin, setPin] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [requestMessage, setRequestMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SendResponse | null>(null);

  useEffect(() => {
    api
      .get<{ friends: Recipient[] }>("/api/transfers/top-friends")
      .then((data) => {
        setTopFriends(data.friends);
        setFriendsError(null);
      })
      .catch(() => {
        setFriendsError("Top friends could not be loaded.");
      })
      .finally(() => {
        setFriendsLoading(false);
      });
  }, []);

  const normalizedSearch = useMemo(() => search.trim(), [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!normalizedSearch) {
        setSearchResults([]);
        setSearchError(null);
        setSearchLoading(false);
        return;
      }

      setSearchLoading(true);
      setSearchError(null);

      api
        .get<{ recipients: Recipient[] }>(
          `/api/transfers/search?q=${encodeURIComponent(normalizedSearch)}`,
        )
        .then((data) => {
          setSearchResults(data.recipients);
        })
        .catch(() => {
          setSearchError("Search could not be completed.");
          setSearchResults([]);
        })
        .finally(() => {
          setSearchLoading(false);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [normalizedSearch]);

  const searchStateMessage = useMemo(() => {
    if (searchError) {
      return searchError;
    }

    if (searchLoading) {
      return "Searching students...";
    }

    if (!normalizedSearch) {
      return "No results found.";
    }

    if (searchResults.length === 0) {
      return "No results found.";
    }

    return null;
  }, [normalizedSearch, searchError, searchLoading, searchResults.length]);

  function resetFlow() {
    setStep("recipient");
    setSelectedRecipient(null);
    setAmountInput("");
    setPin("");
    setSubmitError(null);
    setRequestMessage(null);
    setResult(null);
  }

  async function submitTransfer() {
    if (!selectedRecipient) {
      return;
    }

    const amount = Number(amountInput);

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.post<SendResponse>("/api/transfers/send", {
        recipientId: selectedRecipient.id,
        amount,
        pin,
        requestId: createRequestId(),
      });

      setResult(response);
      setPin("");
      setStep("result");
      await refresh();
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-6 py-12">
      <header className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-slate-500 uppercase">
          FLEXED Pay / Request Test
        </p>
        <h1 className="text-3xl font-semibold text-slate-950">
          Send or Request Flex
        </h1>
        <p className="text-sm text-slate-600">
          Minimal test-only flow for recipient selection, amount entry, PIN
          confirmation, and transfer execution.
        </p>
      </header>

      {step === "recipient" ? (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <div className="space-y-2">
            <label
              htmlFor="recipient-search"
              className="block text-sm font-medium text-slate-900"
            >
              Search recipients
            </label>
            <input
              id="recipient-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <h2 className="text-sm font-medium text-slate-900">Search results</h2>
              {searchStateMessage ? (
                <p className="text-sm text-slate-600">{searchStateMessage}</p>
              ) : (
                searchResults.map((recipient) => (
                  <button
                    key={recipient.id}
                    type="button"
                    onClick={() => {
                      setSelectedRecipient(recipient);
                      setSubmitError(null);
                      setRequestMessage(null);
                      setStep("amount");
                    }}
                    className="block w-full rounded-md border border-slate-300 px-4 py-3 text-left hover:border-slate-500"
                  >
                    <p className="text-sm font-medium text-slate-950">
                      {recipient.firstName} {recipient.lastName}
                    </p>
                    <p className="text-sm text-slate-600">{recipient.email}</p>
                    <p className="text-xs text-slate-500">{recipient.schoolName}</p>
                  </button>
                ))
              )}
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-medium text-slate-900">Top friends</h2>
              {friendsLoading ? (
                <p className="text-sm text-slate-600">Loading top friends...</p>
              ) : friendsError ? (
                <p className="text-sm text-rose-600">{friendsError}</p>
              ) : topFriends.length > 0 ? (
                topFriends.map((friend) => (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => {
                      setSelectedRecipient(friend);
                      setSubmitError(null);
                      setRequestMessage(null);
                      setStep("amount");
                    }}
                    className="block w-full rounded-md border border-slate-300 px-4 py-3 text-left hover:border-slate-500"
                  >
                    <p className="text-sm font-medium text-slate-950">
                      {friend.firstName} {friend.lastName}
                    </p>
                    <p className="text-sm text-slate-600">{friend.email}</p>
                    <p className="text-xs text-slate-500">{friend.schoolName}</p>
                  </button>
                ))
              ) : (
                <p className="text-sm text-slate-600">No top friends available.</p>
              )}
            </div>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
          >
            Back to Dashboard
          </Link>
        </section>
      ) : null}

      {step === "amount" && selectedRecipient ? (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-950">Enter amount</h2>
            <p className="text-sm text-slate-600">
              {selectedRecipient.firstName} {selectedRecipient.lastName}
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="send-amount"
              className="block text-sm font-medium text-slate-900"
            >
              Amount
            </label>
            <input
              id="send-amount"
              type="number"
              min="5"
              step="0.01"
              value={amountInput}
              onChange={(event) => setAmountInput(event.target.value)}
              placeholder="5.00"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <p className="text-xs text-slate-500">Minimum send amount is 5 Flex dollars.</p>
          </div>

          {requestMessage ? (
            <p className="text-sm text-slate-600">{requestMessage}</p>
          ) : null}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setRequestMessage(null);
                setStep("recipient");
              }}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                setRequestMessage(
                  "Request flow is being handled separately and is not implemented on this branch.",
                );
              }}
              disabled={!amountInput.trim()}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 disabled:opacity-60"
            >
              Request
            </button>
            <button
              type="button"
              onClick={() => {
                setRequestMessage(null);
                setStep("pin");
              }}
              disabled={!amountInput.trim()}
              className="inline-flex items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              Send
            </button>
          </div>
        </section>
      ) : null}

      {step === "pin" && selectedRecipient ? (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-950">Confirm with PIN</h2>
            <p className="text-sm text-slate-600">
              Sending ${Number(amountInput || 0).toFixed(2)} to{" "}
              {selectedRecipient.firstName} {selectedRecipient.lastName}
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="send-pin" className="block text-sm font-medium text-slate-900">
              Transaction PIN
            </label>
            <input
              id="send-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="0000"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {submitError ? <p className="text-sm text-rose-600">{submitError}</p> : null}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep("amount")}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => void submitTransfer()}
              disabled={isSubmitting || pin.length !== 4}
              className="inline-flex items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {isSubmitting ? "Sending..." : "Send Money"}
            </button>
          </div>
        </section>
      ) : null}

      {step === "result" && selectedRecipient && result ? (
        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-950">
              {result.duplicated ? "Transfer already processed" : "Transfer complete"}
            </h2>
            <p className="text-sm text-slate-600">
              ${result.transfer.amount.toFixed(2)} sent to {selectedRecipient.firstName}{" "}
              {selectedRecipient.lastName}.
            </p>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-slate-500">Your balance</dt>
              <dd className="text-base text-slate-950">
                ${result.senderBalance.toFixed(2)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-slate-500">Transfer ID</dt>
              <dd className="text-base text-slate-950">{result.transfer.id}</dd>
            </div>
          </dl>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={resetFlow}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
            >
              Send Another
            </button>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white"
            >
              Back to Dashboard
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
