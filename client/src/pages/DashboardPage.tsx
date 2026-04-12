import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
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
import { formatRelativeTime, getInitials } from "../lib/utils";

type Friend = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolName: string;
};

type HistoryEntry = {
  id: string;
  type: "sent" | "received";
  amount: number;
  counterpartyName: string;
  note: string | null;
  createdAt: string;
};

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

export function DashboardPage() {
  const { student, refresh } = useAuth();
  const navigate = useNavigate();
  const [topFriends, setTopFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState<HistoryEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [pendingRequests, setPendingRequests] = useState<PendingPaymentRequest[]>(
    [],
  );
  const [pendingLoading, setPendingLoading] = useState(true);
  const [activeRequest, setActiveRequest] = useState<PendingPaymentRequest | null>(
    null,
  );
  const [pinResetKey, setPinResetKey] = useState(0);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  async function loadTopFriends() {
    try {
      const data = await api.get<{ friends: Friend[] }>("/api/transfers/top-friends");
      setTopFriends(data.friends);
    } catch {
      setTopFriends([]);
    } finally {
      setFriendsLoading(false);
    }
  }

  async function loadRecentActivity() {
    try {
      const data = await api.get<{ history: HistoryEntry[] }>(
        "/api/transfers/history?limit=6",
      );
      setRecentActivity(data.history);
    } catch {
      setRecentActivity([]);
    } finally {
      setActivityLoading(false);
    }
  }

  async function loadPendingRequests() {
    try {
      const data = await api.get<PendingRequestsSummary>(
        "/api/transfers/requests/pending",
      );
      setPendingRequests(data.received);
    } catch {
      setPendingRequests([]);
    } finally {
      setPendingLoading(false);
    }
  }

  async function refreshDashboardData() {
    await Promise.all([loadRecentActivity(), loadPendingRequests()]);
  }

  useEffect(() => {
    void Promise.all([loadTopFriends(), loadRecentActivity(), loadPendingRequests()]);
  }, []);

  if (!student) return null;

  async function handleReject(requestId: string) {
    setRequestError(null);

    try {
      await api.post<{ ok: true }>(`/api/transfers/requests/${requestId}/reject`);
      await refreshDashboardData();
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
      void Promise.all([refresh(), refreshDashboardData()]);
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
    <MobileLayout showNav>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-6 pt-3 sm:px-6 lg:px-8">
        <PageIntro
          eyebrow="Overview"
          title={`Hi, ${student.firstName}`}
          description="Send Flex, manage requests, and track your activity."
        />

        <SurfaceCard className="bg-primary text-primary-foreground">
          <div className="flex items-center gap-4">
            <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-primary-foreground/16 text-xl font-bold text-primary-foreground">
              {getInitials(student.firstName, student.lastName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-primary-foreground/80">
                Available balance
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight">
                ${student.flexBalance.toFixed(2)}{" "}
                <span className="text-base font-semibold">Flex</span>
              </p>
              <p className="mt-1 text-xs text-primary-foreground/80">
                {student.firstName} {student.lastName} · {student.schoolName}
              </p>
            </div>
          </div>
        </SurfaceCard>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            {(pendingLoading || pendingRequests.length > 0 || requestError) && (
              <SurfaceCard>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Pending Requests
                    </p>
                  </div>
                  {!pendingLoading && pendingRequests.length > 1 ? (
                    <button
                      onClick={() => navigate("/activity", { state: { tab: "Pending" } })}
                      className="shrink-0 text-sm font-semibold text-primary hover:underline"
                    >
                      View all ({pendingRequests.length})
                    </button>
                  ) : null}
                </div>

                {requestError && !activeRequest ? (
                  <StateNotice tone="error" className="mb-3">
                    {requestError}
                  </StateNotice>
                ) : null}

                {pendingLoading ? (
                  <div className="rounded-xl bg-background/60 p-3">
                    <div className="space-y-2">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-40" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {pendingRequests.slice(0, 1).map((request) => (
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
                    ))}
                  </div>
                )}
              </SurfaceCard>
            )}

            <SurfaceCard>
              <div className="mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Top Friends
                </p>
              </div>
              {friendsLoading ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3].map((item) => (
                    <div key={item} className="flex items-center gap-3 p-3">
                      <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-44" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : topFriends.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {topFriends.map((friend) => (
                    <button
                      key={friend.id}
                      onClick={() => navigate("/send", { state: { recipient: friend } })}
                      className="flex items-center gap-3 rounded-xl bg-background/60 p-3 text-left transition-colors hover:bg-secondary/50"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {getInitials(friend.firstName, friend.lastName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {friend.firstName} {friend.lastName}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {friend.email}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              ) : (
                <StateNotice>
                  No frequent contacts yet. Start a transfer to build your top
                  friends list.
                </StateNotice>
              )}
            </SurfaceCard>
          </div>

          <SurfaceCard>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Recent Activity
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your latest sent and received transfers.
                </p>
              </div>
              {recentActivity.length >= 6 ? (
                <button
                  onClick={() => navigate("/activity")}
                  className="shrink-0 text-sm font-semibold text-primary hover:underline"
                >
                  View all
                </button>
              ) : null}
            </div>
            {activityLoading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-xl bg-background/60 p-3"
                  >
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-44" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="ml-4 h-4 w-16 shrink-0" />
                  </div>
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <StateNotice>
                No transactions yet. Your activity will appear here after your
                first transfer.
              </StateNotice>
            ) : (
              <div className="flex flex-col gap-2">
                {recentActivity.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl bg-background/60 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">
                        {entry.type === "sent"
                          ? `You sent ${entry.counterpartyName}`
                          : `${entry.counterpartyName} sent you`}
                      </p>
                      <div className="mt-1 space-y-1">
                        {entry.note ? (
                          <p className="truncate text-xs text-foreground/80">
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
                    <p
                      className={`ml-4 shrink-0 text-sm font-bold ${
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
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>

      {activeRequest ? (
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
