// Dashboard example — the "logged in" screen of your app.
// "use client" means this page runs in the browser: it uses useState and
// the shared task list (Zustand store). Copy this page for each new screen.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTaskStore } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase";

export default function DashboardPage() {
  const { tasks, addTask, removeTask } = useTaskStore();
  const [draft, setDraft] = useState("");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <Link href="/" className="flex items-center gap-1 text-sm text-zinc-500 hover:underline">
        <ArrowLeft className="size-4" /> Back to landing page
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Your working screen. The list below is shared app state (Zustand) —
          add a task here and it stays until you reload.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Database status</CardTitle>
          <CardDescription>
            Supabase = your online database. It connects when you add keys.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm">
            {isSupabaseConfigured
              ? "✅ Supabase is configured — you can now save data to the cloud."
              : "⚠️ Supabase is not configured yet — copy .env.example to .env.local and add your keys (5-minute job, see README)."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hackathon checklist</CardTitle>
          <CardDescription>{tasks.length} tasks — add your own below.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) {
                addTask(draft.trim());
                setDraft("");
              }
            }}
          >
            <Input
              placeholder="e.g. Record the demo video"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="New task"
            />
            <Button type="submit">
              <Plus className="size-4" /> Add
            </Button>
          </form>
          <ul className="flex flex-col divide-y">
            {tasks.map((task, i) => (
              <li key={`${task}-${i}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>{task}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${task}`}
                  onClick={() => removeTask(i)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
