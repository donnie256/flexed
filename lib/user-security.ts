import bcrypt from "bcryptjs";

import { createSupabaseAdminClient } from "@/lib/supabase";

const PIN_SALT_ROUNDS = 12;
const PIN_PATTERN = /^\d{4}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertValidUserId(userId: string): void {
  if (!UUID_PATTERN.test(userId)) {
    throw new Error("userId must be a valid UUID from auth.users.");
  }
}

function assertValidPin(pin: string): void {
  if (!PIN_PATTERN.test(pin)) {
    throw new Error("PIN must be exactly 4 numeric digits.");
  }
}

export async function setPin(userId: string, pin: string): Promise<void> {
  assertValidUserId(userId);
  assertValidPin(pin);

  const supabase = createSupabaseAdminClient();
  const pinHash = await bcrypt.hash(pin, PIN_SALT_ROUNDS);
  const { error } = await supabase.from("user_security").upsert(
    {
      pin_hash: pinHash,
      user_id: userId,
    },
    {
      onConflict: "user_id",
    },
  );

  if (error) {
    throw new Error(`Failed to store transaction PIN hash: ${error.message}`);
  }
}

export async function getPinHash(userId: string): Promise<string | null> {
  assertValidUserId(userId);

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("user_security")
    .select("pin_hash")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load transaction PIN hash: ${error.message}`);
  }

  return data?.pin_hash ?? null;
}
