// Zustand = a tiny, simple way to share data between pages/components.
// No setup, no boilerplate: call useTaskStore() anywhere and you get the same list.
import { create } from "zustand";

type TaskStore = {
  tasks: string[];
  addTask: (task: string) => void;
  removeTask: (index: number) => void;
};

export const useTaskStore = create<TaskStore>()((set) => ({
  tasks: ["Sketch the idea (30 min)", "Build the main screen", "Deploy to Vercel"],
  addTask: (task) =>
    set((state) => ({ tasks: [...state.tasks, task] })),
  removeTask: (index) =>
    set((state) => ({ tasks: state.tasks.filter((_, i) => i !== index) })),
}));
