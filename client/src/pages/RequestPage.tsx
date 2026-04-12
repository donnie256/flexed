import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Check, Loader2 } from "lucide-react";
import { MobileLayout } from "../components/layout/MobileLayout";
import { UserAvatar } from "../components/UserAvatar";
import { NumPad } from "../components/NumPad";
import { Button } from "../components/ui/Button";
import { getInitials } from "../lib/utils";

// Visual-only placeholder — request flow has no backend support yet.
// Users see the full UI but no real data is sent.

type MockFriend = {
  id: string;
  name: string;
  initials: string;
};

const MOCK_FRIENDS: MockFriend[] = [
  { id: "1", name: "Alex Kim", initials: "AK" },
  { id: "2", name: "Jordan Lee", initials: "JL" },
  { id: "3", name: "Sam Rivera", initials: "SR" },
  { id: "4", name: "Casey Park", initials: "CP" },
];

type Step = "friend" | "amount" | "success";

export function RequestPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("friend");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MockFriend | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [isSending, setIsSending] = useState(false);

  const filtered = MOCK_FRIENDS.filter((f) =>
    f.name.toLowerCase().includes(query.toLowerCase()),
  );

  function handleSelect(f: MockFriend) {
    setSelected(f);
    setStep("amount");
  }

  function handleRequest() {
    if (!selected || isSending) return;
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setStep("success");
    }, 1000);
  }

  if (step === "friend") {
    return (
      <MobileLayout
        title="Request Flex"
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
        showNav
      >
        <div className="flex flex-col gap-4 px-4 pt-4 pb-4">
          <p className="text-sm text-muted-foreground">
            Request Flex from a friend
          </p>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Name, @username, or phone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-3">
              Frequent
            </p>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {MOCK_FRIENDS.slice(0, 5).map((f) => (
                <UserAvatar
                  key={f.id}
                  initials={f.initials}
                  name={f.name.split(" ")[0]}
                  size="sm"
                  onClick={() => handleSelect(f)}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-3">
              All Contacts
            </p>
            <div className="flex flex-col gap-2">
              {filtered.map((f) => (
                <button
                  key={f.id}
                  onClick={() => handleSelect(f)}
                  className="flex items-center gap-3 p-3 rounded-xl bg-card hover:bg-secondary/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                    {f.initials}
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {f.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  if (step === "amount" && selected) {
    return (
      <MobileLayout
        title="Flexed"
        rightSlot={
          <button onClick={() => navigate("/dashboard")} className="p-1">
            <X className="w-5 h-5 text-foreground" />
          </button>
        }
      >
        <div className="flex-1 flex flex-col pt-4">
          <div className="flex items-center gap-3 px-4 mb-2">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
              {selected.initials}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Requesting from {selected.name}
              </p>
              <p className="text-[10px] text-muted-foreground">
                They'll receive a notification
              </p>
            </div>
          </div>

          <div className="text-center py-6">
            <p className="text-5xl font-bold text-foreground">
              {amountInput || "0"}{" "}
              <span className="text-2xl text-primary">Flex</span>
            </p>
          </div>

          <div className="px-4 mb-4">
            <input
              type="text"
              placeholder="Add a note (e.g. Lunch at dining hall)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-card rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:border-primary focus:outline-none"
            />
          </div>

          <div className="mt-auto">
            <NumPad value={amountInput} onChange={setAmountInput} />
            <div className="px-4 py-4">
              <Button
                onClick={handleRequest}
                disabled={!amountInput || parseFloat(amountInput) <= 0 || isSending}
                className="w-full py-6 rounded-xl text-base font-semibold press-scale"
              >
                {isSending ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Requesting...
                  </span>
                ) : (
                  "Request"
                )}
              </Button>
            </div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  if (step === "success" && selected) {
    return (
      <MobileLayout showNav>
        <div className="flex-1 flex flex-col items-center px-4 pt-10 pb-4">
          <div className="w-24 h-24 rounded-full border-4 border-primary bg-background flex items-center justify-center mb-4 animate-bounce-in">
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
            <div className="bg-primary/20 rounded-full px-3 py-1 mb-4 mx-auto w-fit">
              <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                Sent
              </p>
            </div>
            <h2 className="text-xl font-bold text-foreground text-center mb-2">
              Request sent to {selected.name}
            </h2>
            <p className="text-sm text-muted-foreground text-center mb-8">
              They'll receive a notification and can send you Flex directly.
            </p>
          </div>

          <div
            className="w-full flex gap-3 mb-8 animate-fade-in-up"
            style={{ animationDelay: "400ms", animationFillMode: "both" }}
          >
            <div className="flex-1 bg-card rounded-xl p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                {selected.initials}
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Recipient
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {selected.name}
                </p>
              </div>
            </div>
            <div className="flex-1 bg-card rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                Amount
              </p>
              <p className="text-lg font-bold text-foreground mt-1">
                {amountInput}{" "}
                <span className="text-sm text-primary">Flex</span>
              </p>
            </div>
          </div>

          <div className="mt-auto w-full space-y-3">
            <Button
              onClick={() => navigate("/dashboard")}
              className="w-full py-6 rounded-xl text-base font-semibold press-scale"
            >
              Back to Home
            </Button>
            <button
              onClick={() => navigate("/activity")}
              className="w-full text-sm text-primary font-medium hover:underline"
            >
              View Transaction History
            </button>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return null;
}
