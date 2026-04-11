"use server";

import { createSupabaseServerClient } from "@/lib/supabase";
import { setPin } from "@/lib/user-security";

export async function savePinAction(pin: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated.");
  }

  await setPin(user.id, pin);
}
