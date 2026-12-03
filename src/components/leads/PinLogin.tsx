import { useState } from "react";
import { Lock } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { unlock } from "@/lib/leads/pin";

export function PinLogin({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const submit = async (value = pin) => {
    setChecking(true);
    try {
      if (await unlock(value)) onUnlock();
      else { setError(true); setPin(""); }
    } catch { setError(true); setPin(""); } finally { setChecking(false); }
  };
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-secondary/40 px-4">
      <div className="mb-8"><Logo /></div>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="w-full max-w-sm rounded-2xl border bg-card p-8 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary"><Lock className="size-5" /></span>
        <h1 className="mt-4 font-display text-xl font-bold">Lead Inbox</h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter your 4-digit PIN to continue</p>
        <div className="mt-6 flex justify-center">
          <InputOTP maxLength={4} value={pin} aria-label="PIN" autoFocus inputMode="numeric"
            onChange={(v) => { setPin(v); setError(false); if (v.length === 4) void submit(v); }}>
            <InputOTPGroup>{[0, 1, 2, 3].map((i) => <InputOTPSlot key={i} index={i} className="size-12 text-lg" />)}</InputOTPGroup>
          </InputOTP>
        </div>
        <p className="mt-3 h-5 text-sm text-destructive">{error ? "Incorrect PIN. Try again." : ""}</p>
        <Button type="submit" className="mt-2 w-full" disabled={pin.length < 4 || checking}>{checking ? "Checking…" : "Unlock"}</Button>
      </form>
    </div>
  );
}
