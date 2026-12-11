"use client";

import { useState, useTransition } from "react";
import { CheckIcon, CopyIcon, KeyRoundIcon, Loader2Icon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createApiKeyAction, revokeApiKeyAction, setApiKeyRateLimitAction } from "@/app/actions/api-keys";
import { RATE_LIMIT_CHOICES } from "@/lib/api/limits";
import { formatDate } from "@/lib/dashboard/format";
import type { ApiKeySummary } from "@/lib/api/keys";

/** Lists the user's API keys and creates or revokes them. A new key is shown once, in a dialog. */
export function ApiKeysCard({ initialKeys }: { initialKeys: ApiKeySummary[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [revoking, setRevoking] = useState<string | null>(null);

  const create = () =>
    start(async () => {
      const res = await createApiKeyAction(name);
      if (!res.ok) return void toast.error(res.error);
      setKeys((k) => [res.summary, ...k]);
      setNewKey(res.key);
      setCopied(false);
    });

  const revoke = (id: string) => {
    if (!window.confirm("Revoke this key? Anything using it, such as a connected Jira site, stops working at once.")) return;
    setRevoking(id);
    start(async () => {
      const res = await revokeApiKeyAction(id);
      setRevoking(null);
      if (!res.ok) return void toast.error(res.error);
      setKeys((k) => k.filter((x) => x.id !== id));
      toast.success("Key revoked.");
    });
  };

  const setLimit = (id: string, perMinute: number) => {
    const before = keys.find((k) => k.id === id)?.rateLimit;
    setKeys((k) => k.map((x) => (x.id === id ? { ...x, rateLimit: perMinute } : x)));
    start(async () => {
      const res = await setApiKeyRateLimitAction(id, perMinute);
      if (res.ok) return void toast.success(`Limit set to ${perMinute} requests a minute.`);
      setKeys((k) => k.map((x) => (x.id === id && before != null ? { ...x, rateLimit: before } : x)));
      toast.error(res.error);
    });
  };

  const copy = async () => {
    if (!newKey) return;
    await navigator.clipboard.writeText(newKey);
    setCopied(true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">API keys</CardTitle>
        <CardDescription>
          Connect other tools to Phanera. A key acts as your account, so keep it private. Each key starts at 30 requests a
          minute; raise it for busy integrations.{" "}
          <Link href="/integrations" className="underline underline-offset-4 hover:text-foreground">See integrations</Link>
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name" maxLength={60} aria-label="Key name" />
          <Button type="submit" disabled={pending || !name.trim()} className="shrink-0">
            {pending && !revoking ? <Loader2Icon className="animate-spin" /> : <PlusIcon />} Create key
          </Button>
        </form>
        {keys.length === 0 ? (
          <p className="text-muted-foreground">No keys yet.</p>
        ) : (
          <ul className="grid gap-2">
            {keys.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-4 border-b border-border pb-2 last:border-0 last:pb-0">
                <div className="grid gap-0.5">
                  <span className="flex items-center gap-2 font-medium"><KeyRoundIcon className="size-3.5 text-muted-foreground" />{k.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {k.prefix}… · created {formatDate(k.createdAt)} · {k.lastUsedAt ? `last used ${formatDate(k.lastUsedAt)}` : "never used"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <select
                    aria-label={`Requests a minute for ${k.name}`}
                    title="Requests a minute this key may make"
                    className="h-8 rounded-lg border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    value={k.rateLimit}
                    disabled={pending}
                    onChange={(e) => setLimit(k.id, Number(e.target.value))}
                  >
                    {(RATE_LIMIT_CHOICES as readonly number[]).includes(k.rateLimit) ? null : <option value={k.rateLimit}>{k.rateLimit} / min</option>}
                    {RATE_LIMIT_CHOICES.map((n) => (
                      <option key={n} value={n}>{n} / min</option>
                    ))}
                  </select>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={pending} onClick={() => revoke(k.id)}>
                    {revoking === k.id && <Loader2Icon className="animate-spin" />} Revoke
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <Dialog open={newKey != null} onOpenChange={(open) => !open && setNewKey(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Copy your new key</DialogTitle>
            <DialogDescription>This is the only time it is shown. If you lose it, revoke it and create a new one.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input readOnly value={newKey ?? ""} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" aria-label="New API key" />
            <Button onClick={copy} className="shrink-0">{copied ? <CheckIcon /> : <CopyIcon />}{copied ? "Copied" : "Copy"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
