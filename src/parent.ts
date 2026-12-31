import type { ParentRole } from "./model.js";

export function isParentRole(value: unknown): value is ParentRole {
  return value === "A" || value === "B";
}

export const otherParent = (role: ParentRole): ParentRole => (role === "A" ? "B" : "A");
