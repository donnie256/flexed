import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AcceptRequestPinModal } from "../components/requests/AcceptRequestPinModal";
import { MobileLayout } from "../components/layout/MobileLayout";
import { PageIntro } from "../components/ui/PageIntro";
import { Skeleton } from "../components/ui/Skeleton";
import { StateNotice } from "../components/ui/StateNotice";
import { SurfaceCard } from "../components/ui/SurfaceCard";
import { useAuth } from "../context/AuthContext";
import { ApiError, api } from "../lib/api";
import {
  type AcceptPaymentRequestResponse,
  type PendingPaymentRequest,
  type PendingRequestsSummary,
} from "../lib/requests";
import { formatRelativeTime } from "../lib/utils";

type HistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  note: string | null;
  createdAt: string;
};

const tabs = ["All", "Sent", "Received", "Pending"] as const;
type Tab = (typeof tabs)[number];

function getApiErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    return parsed.error ?? fallback;
  } catch {
    return fallback;
  }
}

export function ActivityPage() {
  const { student, refresh } = useAuth();
  const location = useLocation();
  const initialTab = (location.state as { tab?: Tab } | null)?.tab ?? "All";
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [pendingRequests, setPendingRequests] = useState<PendingRequestsSummary>({
    sent: [],
    received: [],
  });
  const [loadingPending, setLoadingPending] = useState(true);
  const [activeRequest, setActiveRequest] = useState<PendingPaymentRequest | null>(
    null,
  );
  const [pinResetKey, setPinResetKey] = useState(0);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  async function loadHistory() {
    try {
      const data = await api.get<{ history: HistoryEntry[] }>(
        "/api/transfers/history?limit=20",
      );
      setHistory(data.history);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function loadPendingRequests() {
    try {
      const data = await api.get<PendingRequestsSummary>(
        "/api/transfers/requests/pending",
      );
      setPendingRequests(data);
    } catch {
      setPendingRequests({ sent: [], received: [] });
    } finally {
      setLoadingPending(false);
    }
  }

  async function refreshActivityData() {
    await Promise.all([loadHistory(), loadPendingRequests()]);
  }

  useEffect(() => {
    void Promise.all([loadHistory(), loadPendingRequests()]);
  }, []);

  const filtered = history.filter((tx) => {
    if (activeTab === "All") return true;
    if (activeTab === "Sent") return tx.type === "sent";
    if (activeTab === "Pending") return false;
    return tx.type === "received";
  });

  const totalSent = history
    .filter((entry) => entry.type === "sent")
    .reduce((sum, entry) => sum + entry.amount, 0);
  const totalReceived = history
    .filter((entry) => entry.type === "received")
    .reduce((sum, entry) => sum + entry.amount, 0);

  async function handleReject(requestId: string) {
    setRequestError(null);

    try {
      await api.post<{ ok: true }>(`/api/transfers/requests/${requestId}/reject`);
      await loadPendingRequests();
    } catch (error) {
      setRequestError(
        getApiErrorMessage(error, "The request could not be rejected."),
      );
    }
  }

  async function handleAccept(pin: string) {
    if (!activeRequest || pin.length !== 4 || requestSubmitting) {
      return;
    }

    setRequestSubmitting(true);
    setRequestError(null);

    try {
      await api.post<AcceptPaymentRequestResponse>(
        `/api/transfers/requests/${activeRequest.id}/accept`,
        { pin },
      );
      setRequestSuccess(true);
      void Promise.all([refresh(), refreshActivityData()]);
      setTimeout(() => {
        setActiveRequest(null);
        setRequestSuccess(false);
      }, 2000);
    } catch (error) {
      setRequestError(
        getApiErrorMessage(error, "The request could not be accepted."),
      );
      setPinResetKey((current) => current + 1);
    } finally {
      setRequestSubmitting(false);
    }
  }

  function openAcceptModal(request: PendingPaymentRequest) {
    setActiveRequest(request);
    setPinResetKey((current) => current + 1);
    setRequestError(null);
  }

  function closeAcceptModal() {
    if (requestSubmitting) {
      return;
    }

    setActiveRequest(null);
    setPinResetKey((current) => current + 1);
    setRequestError(null);
  }

  return (
    <MobileLayout title="Activity" showNav>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="History"
          title="Activity"
          description="Review your Flex transfers and pending requests."
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all press-scale ${
                activeTab === tab
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-foreground hover:bg-secondary/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "Pending" ? (
          <SurfaceCard>
            <div className="mb-4">
              <p className="text-sm font-semibold text-foreground">
                Pending Requests
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Requests stay here until they are accepted, rejected, or expire.
              </p>
            </div>

            {requestError && !activeRequest ? (
              <StateNotice tone="error" className="mb-4">
                {requestError}
              </StateNotice>
            ) : null}

            {loadingPending ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2].map((item) => (
                  <div
                    key={item}
                    className="space-y-2 rounded-xl bg-background/60 p-3"
                  >
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ))}
              </div>
            ) : pendingRequests.sent.length === 0 &&
              pendingRequests.received.length === 0 ? (
              <StateNotice>No pending requests right now.</StateNotice>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Received
                  </p>
                  {pendingRequests.received.length === 0 ? (
                    <StateNotice>No incoming requests.</StateNotice>
                  ) : (
                    pendingRequests.received.map((request) => (
                      <div
                        key={request.id}
                        className="rounded-xl bg-background/60 p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {request.counterpartyName}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {request.counterpartyEmail}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-bold text-foreground">
                            ${request.amount.toFixed(2)}
                          </p>
                        </div>
                        <p className="mt-2 text-xs text-foreground/80">
                          for{" "}
                          <span className="font-semibold text-foreground">
                            {request.reason}
                          </span>
                        </p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {formatRelativeTime(request.createdAt)}
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button
                            onClick={() => openAcceptModal(request)}
                            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => void handleReject(request.id)}
                            className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Sent
                  </p>
                  {pendingRequests.sent.length === 0 ? (
                    <StateNotice>No outgoing requests.</StateNotice>
                  ) : (
                    pendingRequests.sent.map((request) => (
                      <div
                        key={request.id}
                        className="rounded-xl bg-background/60 p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {request.counterpartyName}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {request.counterpartyEmail}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-bold text-foreground">
                            ${request.amount.toFixed(2)}
                          </p>
                        </div>
                        <p className="mt-2 text-xs text-foreground/80">
                          for{" "}
                          <span className="font-semibold text-foreground">
                            {request.reason}
                          </span>
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-3">
                          <p className="text-[10px] text-muted-foreground">
                            {formatRelativeTime(request.createdAt)}
                          </p>
                          <span className="rounded-full bg-secondary/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Pending
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </SurfaceCard>
        ) : loadingHistory ? (
          <SurfaceCard className="flex flex-col gap-2">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="flex items-center justify-between rounded-xl bg-background/60 p-3"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-44" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16 shrink-0" />
              </div>
            ))}
          </SurfaceCard>
        ) : filtered.length === 0 ? (
          <StateNotice>No transactions yet.</StateNotice>
        ) : (
          <SurfaceCard className="flex flex-col gap-2">
            {filtered.map((entry, index) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl bg-background/60 p-3 animate-slide-up"
                style={{ animationDelay: `${index * 50}ms`, opacity: 0 }}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary">
                    {entry.type === "sent" ? "↑" : "↓"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {entry.type === "sent"
                        ? `You sent ${entry.counterpartyName}`
                        : `${entry.counterpartyName} sent you`}
                    </p>
                    <div className="mt-1 space-y-1">
                      {entry.note ? (
                        <p className="text-xs text-foreground/80">
                          for{" "}
                          <span className="font-semibold text-foreground">
                            {entry.note}
                          </span>
                        </p>
                      ) : null}
                      <p className="text-[10px] text-muted-foreground">
                        {formatRelativeTime(entry.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
                <p
                  className={`text-sm font-bold ${
                    entry.type === "received"
                      ? "text-primary"
                      : "text-destructive/80"
                  }`}
                >
                  {entry.type === "received" ? "+" : "-"}$
                  {entry.amount.toFixed(2)} Flex
                </p>
              </div>
            ))}
          </SurfaceCard>
        )}

        {activeTab !== "Pending" && history.length > 0 ? (
          <div className={`mt-2 grid gap-3 ${activeTab === "All" ? "sm:grid-cols-2" : "max-w-xs mx-auto w-full"}`}>
            {activeTab !== "Received" ? (
              <SurfaceCard className="rounded-xl p-4 text-center">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Flex Sent
                </p>
                <p className="text-xl font-bold text-foreground">
                  ${totalSent.toFixed(2)}{" "}
                  <span className="text-xs text-primary">Flex</span>
                </p>
              </SurfaceCard>
            ) : null}
            {activeTab !== "Sent" ? (
              <SurfaceCard className="rounded-xl p-4 text-center">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Flex Received
                </p>
                <p className="text-xl font-bold text-foreground">
                  ${totalReceived.toFixed(2)}{" "}
                  <span className="text-xs text-primary">Flex</span>
                </p>
              </SurfaceCard>
            ) : null}
          </div>
        ) : null}
      </div>

      {activeRequest && student ? (
        <AcceptRequestPinModal
          currentBalance={student.flexBalance}
          isSubmitting={requestSubmitting}
          isSuccess={requestSuccess}
          onCancel={closeAcceptModal}
          onConfirm={(pin) => void handleAccept(pin)}
          pinResetKey={pinResetKey}
          request={activeRequest}
          submitError={requestError}
        />
      ) : null}
    </MobileLayout>
  );
}
