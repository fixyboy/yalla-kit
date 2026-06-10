"use client";

import { Direction } from "radix-ui";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * Client-side providers. Direction.Provider makes all Radix primitives
 * (dropdowns, dialogs, tooltips…) position and animate correctly in RTL.
 */
export function Providers({
  dir,
  children,
}: {
  dir: "ltr" | "rtl";
  children: React.ReactNode;
}) {
  return (
    <Direction.Provider dir={dir}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </Direction.Provider>
  );
}
