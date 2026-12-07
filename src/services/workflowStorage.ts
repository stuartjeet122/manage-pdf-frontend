import { browserStorage } from "./browserStorage";

export type SavedWorkflow = {
  id: string;
  name: string;
  steps: string[];
  updatedAt: number;
};

export const workflowStorage = {
  list(): SavedWorkflow[] {
    const value = browserStorage.getItem<SavedWorkflow[]>("saved-workflows");
    if (!Array.isArray(value)) return [];
    return value.filter((workflow) => typeof workflow.id === "string" && typeof workflow.name === "string" && Array.isArray(workflow.steps));
  },

  save(name: string, steps: string[]) {
    const workflows = this.list();
    workflows.unshift({ id: crypto.randomUUID(), name: name.trim() || "Untitled workflow", steps: [...steps], updatedAt: Date.now() });
    browserStorage.setItem("saved-workflows", workflows.slice(0, 20));
  },

  remove(id: string) {
    browserStorage.setItem("saved-workflows", this.list().filter((workflow) => workflow.id !== id));
  },
};
