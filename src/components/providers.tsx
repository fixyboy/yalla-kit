"use client";

import { ThemeProvider } from "next-themes";
import { Direction } from "radix-ui";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CrispChat } from "@/components/crisp-chat";

/**
 * Client-side providers. Direction.Provider makes all Radix primitives
 * (dropdowns, dialogs, tooltips…) position and animate correctly in RTL.
 * ThemeProvider drives dark mode via the .dark class (see globals.css);
 * the <html> element needs suppressHydrationWarning for it.
 */
export function Providers({
  dir,
  children,
}: {
  dir: "ltr" | "rtl";
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <Direction.Provider dir={dir}>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
        <CrispChat />
      </Direction.Provider>
    </ThemeProvider>
  );
}
