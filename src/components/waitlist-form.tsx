// A small interactive form, kept separate so the landing page can stay fast.
// "use client" means: this bit runs in the browser (it uses useState).
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check } from "lucide-react";

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return joined ? (
    <p className="flex items-center gap-2 text-sm font-medium text-green-600">
      <Check className="size-4" /> You&apos;re on the list — see you at demo time.
    </p>
  ) : (
    <form
      className="flex w-full max-w-md gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (email.trim()) setJoined(true);
      }}
    >
      <Input
        type="email"
        required
        placeholder="you@hackathon.dev"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-label="Email address"
      />
      <Button type="submit">Join waitlist</Button>
    </form>
  );
}
