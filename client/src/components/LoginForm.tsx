import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";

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

  const emailPlaceholder = useMemo(() => {
    return (
      schools.find((school) => school.name === selectedSchoolName)
        ?.domainExample ?? "name@school.edu"
    );
  }, [schools, selectedSchoolName]);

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
        // Server returned redirectTo in the error body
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
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor="schoolName"
          className="block text-sm font-medium text-slate-900"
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
          placeholder="Start typing your school"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          required
        />
        <datalist id="us-schools">
          {schools.map((school) => (
            <option key={school.name} value={school.name} />
          ))}
        </datalist>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-900"
        >
          School Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={emailPlaceholder}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          required
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {isSubmitting ? "Continuing..." : "Continue"}
      </button>
    </form>
  );
}
