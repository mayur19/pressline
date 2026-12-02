// Loading budgets/budgets.json and judging a measurement against it.

import { readFile } from "node:fs/promises";

export interface Budget {
  readonly id: string;
  readonly title: string;
  readonly workload: string;
  readonly metric: string;
  readonly op: ">=" | "<=";
  readonly target: number;
  readonly task: string;
}

export async function loadBudgets(path = "budgets/budgets.json"): Promise<Budget[]> {
  const raw = JSON.parse(await readFile(path, "utf8")) as { budgets: Budget[] };
  for (const b of raw.budgets) {
    if (b.op !== ">=" && b.op !== "<=") throw new Error(`${b.id}: op must be >= or <=`);
    if (!(typeof b.target === "number" && b.target > 0)) throw new Error(`${b.id}: target must be a positive number`);
  }
  return raw.budgets;
}

export function meets(b: Budget, value: number): boolean {
  return b.op === ">=" ? value >= b.target : value <= b.target;
}
