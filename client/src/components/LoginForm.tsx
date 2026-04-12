import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { Button } from "./ui/Button";

type SchoolOption = {
  domainExample: string;
  name: string;
};

type LoginFormProps = {
  schools: SchoolOption[];
};

type LoginResponse = {
  ok: boolean;
  redirectTo: string;
};

export function LoginForm({ schools }: LoginFormProps) {
  const navigate = useNavigate();
  const [selectedSchoolName, setSelectedSchoolName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSchool = useMemo(
    () => schools.find((school) => school.name === selectedSchoolName) ?? null,
    [schools, selectedSchoolName],
  );

  const emailPlaceholder = useMemo(() => {
    return selectedSchool?.domainExample ?? "name@school.edu";
  }, [selectedSchool]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const schoolName = String(formData.get("schoolName") ?? "");
    const email = String(formData.get("email") ?? "");

    try {
      const result = await api.post<LoginResponse>("/api/auth/login", {
        schoolName,
        email,
      });

      navigate(result.redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        try {
          const body = JSON.parse(err.message) as { redirectTo?: string };

          if (body.redirectTo) {
            navigate(body.redirectTo, { replace: true });
            return;
          }
        } catch {
          // Unparseable body — fall through
        }
      }

      navigate("/auth/error?code=authentication-failed", { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="schoolName"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            School
          </label>
          <input
            id="schoolName"
            name="schoolName"
            type="text"
            list="us-schools"
            value={selectedSchoolName}
            onChange={(event) => setSelectedSchoolName(event.target.value)}
            placeholder="Start typing your school name"
            className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            required
          />
          <datalist id="us-schools">
            {schools.map((school) => (
              <option key={school.name} value={school.name} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            School Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={emailPlaceholder}
            className="w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            required
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-full py-4 text-base font-semibold"
      >
        {isSubmitting ? "Continuing..." : "Continue"}
      </Button>
    </form>
  );
}
