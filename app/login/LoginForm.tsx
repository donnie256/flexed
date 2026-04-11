"use client";

import { useMemo, useState } from "react";
import { startLoginAction } from "./actions";

type SchoolOption = {
  domainExample: string;
  name: string;
};

type LoginFormProps = {
  schools: SchoolOption[];
};

export function LoginForm({ schools }: LoginFormProps) {
  const [selectedSchoolName, setSelectedSchoolName] = useState("");

  const emailPlaceholder = useMemo(() => {
    return (
      schools.find((school) => school.name === selectedSchoolName)?.domainExample ??
      "name@school.edu"
    );
  }, [schools, selectedSchoolName]);

  return (
    <form action={startLoginAction} className="space-y-4">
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
        className="inline-flex items-center justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white"
      >
        Continue
      </button>
    </form>
  );
}
