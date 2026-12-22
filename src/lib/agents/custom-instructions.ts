import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { z } from "zod";
import { ClaudeRefusalError, generateStructured } from "@/lib/claude/client";
import { customInstructionsPrompt } from "@/lib/claude/prompts";
import { env } from "@/lib/env";

/**
 * Custom instructions: free text from a Startup customer ("log in with x / y, then…"), split
 * into a task and named details before any persona runs.
 *
 * Passwords never reach the personas. They see `{{password}}`, and the browser code swaps in
 * the real value, only in a password box and only on the site under test. At rest everything
 * is encrypted, and it is removed from the database as soon as the test starts.
 */
export type CustomField = { name: string; value: string; secret: boolean };
export type CustomInstructions = { instructions: string; fields: CustomField[] };

export class CustomInstructionsError extends Error {}

const ParsedSchema = z.object({
  refused: z.string().nullable().describe("Null if acceptable. Otherwise one short sentence, addressed to the customer, saying what isn't allowed."),
  instructions: z.string().describe("What the personas should do, max 120 words, with every supplied value replaced by its {{name}}"),
  fields: z.array(
    z.object({
      name: z.string().describe("Short snake_case name, e.g. username, email, password, company"),
      value: z.string().describe("The value, copied exactly from the text"),
      secret: z.boolean().describe("True for passwords, passphrases and PINs"),
    }),
  ),
});

/** Card numbers are refused before the text is sent anywhere. */
export function containsCardNumber(text: string): boolean {
  for (const m of text.matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) {
    const digits = m[0].replace(/\D/g, "");
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      let d = Number(digits[digits.length - 1 - i]);
      if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
      sum += d;
    }
    if (sum % 10 === 0) return true;
  }
  return false;
}

/** Checks the model's reading of the text; nothing it returns is trusted as is. */
export function finaliseParsed(raw: string, parsed: z.infer<typeof ParsedSchema>): CustomInstructions {
  if (parsed.refused) throw new CustomInstructionsError(`These instructions can't be used: ${parsed.refused.slice(0, 200)}`);
  if (parsed.fields.length > 12) throw new CustomInstructionsError("Use at most 12 form details.");
  const names = new Set<string>();
  const fields = parsed.fields.map((f) => {
    let name = f.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30) || "detail";
    for (let n = 2; names.has(name); n++) name = `${name.replace(/_\d+$/, "")}_${n}`;
    names.add(name);
    // A value the customer didn't write is a misreading, not something to type into their site.
    if (!f.value || f.value.length > 200 || !raw.includes(f.value)) {
      throw new CustomInstructionsError("We couldn't read those details. Put each one on its own line, like “password: …”.");
    }
    return { name, value: f.value, secret: f.secret || /pass|pin$|secret/.test(name) };
  });
  // Brackets go so the text can't close the tag it is quoted in.
  const instructions = redactor(fields, (f) => `{{${f.name}}}`)(parsed.instructions).replace(/[<>]/g, " ").slice(0, 1500).trim();
  if (!instructions) throw new CustomInstructionsError("Tell the personas what to do, for example “Log in and create a project”.");
  return { instructions, fields };
}

/** Turns the customer's free text into a task and named details, or refuses it. */
export async function parseCustomInstructions(raw: string, site: { domain: string; url: string }): Promise<CustomInstructions> {
  if (containsCardNumber(raw)) throw new CustomInstructionsError("Don't include card numbers. Personas never make payments.");
  let parsed: z.infer<typeof ParsedSchema>;
  try {
    parsed = await generateStructured({
      schema: ParsedSchema,
      system: customInstructionsPrompt.system,
      content: `Website under test: ${site.domain}\n\n<customer_text>\n${raw.replace(/<\/?customer_text>/gi, " ")}\n</customer_text>`,
      effort: "low",
      maxTokens: 4000,
      timeoutMs: 40_000,
      maxRetries: 1,
    });
  } catch (e) {
    if (e instanceof ClaudeRefusalError) throw new CustomInstructionsError("These instructions can't be used: they look unsafe. Describe what a normal visitor would do on your site.");
    // The original error could quote the text, passwords included.
    throw new CustomInstructionsError("We couldn't process your custom instructions. Try again, or reword them.");
  }
  const custom = finaliseParsed(raw, parsed);
  if (custom.fields.some((f) => f.secret) && !site.url.startsWith("https:")) {
    throw new CustomInstructionsError("Passwords can only be used on https websites.");
  }
  return custom;
}

/** Returns a function that replaces every secret value (plain or URL-encoded) in a string. */
export function redactor(fields: CustomField[], label: (f: CustomField) => string = () => "[hidden]") {
  const rules = fields
    .filter((f) => f.secret)
    .sort((a, b) => b.value.length - a.value.length)
    .flatMap((f) =>
      [...new Set([f.value, encodeURIComponent(f.value), encodeURIComponent(f.value).replace(/%20/g, "+")])].map((v) => ({
        // Whole tokens only, so a password like "test" doesn't blank out half the report.
        re: new RegExp(`(?<![A-Za-z0-9])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`, "g"),
        with: label(f),
      })),
    );
  return (text: string) => rules.reduce((s, r) => s.replace(r.re, () => r.with), text);
}

/** Swaps `{{name}}` for its value. Reports whether a secret was used, and any unknown name. */
export function fillPlaceholders(text: string, fields: CustomField[]) {
  let secret = false;
  let unknown: string | null = null;
  const value = text.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, name: string) => {
    const f = fields.find((x) => x.name === name.toLowerCase());
    if (!f) {
      unknown = name;
      return "";
    }
    secret ||= f.secret;
    return f.value;
  });
  return { value, secret, unknown: unknown as string | null };
}

// ---- Encryption at rest (AES-256-GCM, bound to the owner's account) ----------
const key = () => Buffer.from(hkdfSync("sha256", env.customInstructionsSecret(), "phanera", "custom-instructions-v1", 32));

export function sealCustom(custom: CustomInstructions, userId: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(userId));
  const body = Buffer.concat([c.update(JSON.stringify(custom), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

export function openCustom(sealed: string, userId: string): CustomInstructions {
  const b = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12), { authTagLength: 16 });
  d.setAAD(Buffer.from(userId));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as CustomInstructions;
}
