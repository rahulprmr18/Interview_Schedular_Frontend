import { createContext, useContext } from "react";
import type { Interview } from "@/lib/types";

export interface ShellValue {
  openInterview: (interview: Interview) => void;
  newInterview: (start?: Date, end?: Date) => void;
  openPalette: () => void;
}

export const ShellContext = createContext<ShellValue | null>(null);

export const useShell = () => {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside the app layout");
  return ctx;
};
