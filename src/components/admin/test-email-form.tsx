"use client";
import { useState } from "react";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TestEmailForm() {
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      });
      setResult(await res.json().catch(() => ({ ok: false, error: "Unexpected response" })));
    } catch {
      setResult({ ok: false, error: "Couldn’t reach the server" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <p className="text-muted-foreground">
        Send a test to an address that isn’t yours, such as a friend’s, to check that clients receive email.
      </p>
      <div className="flex gap-2">
        <Input type="email" required value={to} onChange={(e) => setTo(e.target.value)} placeholder="someone@example.com" />
        <Button type="submit" disabled={loading} className="shrink-0">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send test email"}
        </Button>
      </div>
      {result?.ok && (
        <p className="flex items-center gap-1.5 text-moss"><CheckCircle2 className="h-4 w-4" /> Sent. Check that inbox (and spam).</p>
      )}
      {result && !result.ok && (
        <p className="flex items-start gap-1.5 text-destructive"><XCircle className="h-4 w-4 mt-0.5 shrink-0" /> Not sent: {result.error}</p>
      )}
    </form>
  );
}
