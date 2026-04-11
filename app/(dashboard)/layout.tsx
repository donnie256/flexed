import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/auth/sessions";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const student = await getCurrentStudent();

  if (!student) {
    redirect("/login");
  }

  return children;
}
