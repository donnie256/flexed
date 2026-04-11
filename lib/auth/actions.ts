"use server";

import { redirect } from "next/navigation";
import { logoutCurrentSession } from "./sessions";

export async function logoutAction() {
  await logoutCurrentSession();
  redirect("/login");
}
