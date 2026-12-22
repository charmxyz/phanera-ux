"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { CONTACT_EMAIL } from "@/lib/contact";
import { createAdminClient } from "@/lib/supabase/admin";

const ContactInput = z.object({
  fullName: z.string().trim().min(1, "Enter your full name.").max(120, "Keep your name under 120 characters."),
  email: z.string().trim().toLowerCase().max(254, "Enter a valid email address.").email("Enter a valid email address."),
  message: z.string().trim().min(1, "Enter a message.").max(5000, "Keep your message under 5,000 characters."),
  consent: z.literal(true, "Please agree to be contacted so we can reply."),
});

export type ContactResult = { ok: true } | { ok: false; error: string };

// Simple per-instance throttle, like the one for sign-in links.
const recent = new Map<string, number>();
const COOLDOWN_MS = 30_000;

/** Saves a message from the public /contact form. */
export async function sendContactMessage(input: {
  fullName: string;
  email: string;
  message: string;
  consent: boolean;
}): Promise<ContactResult> {
  const parsed = ContactInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { fullName, email, message, consent } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const last = recent.get(ip);
  if (last && now - last < COOLDOWN_MS) {
    return { ok: false, error: "Please wait a moment before sending another message." };
  }

  const failed = { ok: false as const, error: `Your message could not be sent. Please email us at ${CONTACT_EMAIL}.` };
  try {
    const { error } = await createAdminClient()
      .from("contact_messages")
      .insert({ full_name: fullName, email, message, consent_to_contact: consent });
    if (error) {
      console.error("[contact] insert failed", error.message);
      return failed;
    }
  } catch (e) {
    console.error("[contact] insert failed", e instanceof Error ? e.message : e);
    return failed;
  }
  if (recent.size > 5000) recent.clear();
  recent.set(ip, now);
  return { ok: true };
}
