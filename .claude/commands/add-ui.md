---
description: Add shadcn/ui component(s) and make them RTL-safe
---

Add the following shadcn/ui component(s): $ARGUMENTS

1. Run `pnpm dlx shadcn@latest add $ARGUMENTS -y`
2. Run `pnpm lint`. If the RTL guard flags physical direction classes in the generated files, convert them to logical properties (`ml-`→`ms-`, `pl-`→`ps-`, `left-`→`start-`, `text-left`→`text-start`, `rounded-l-`→`rounded-s-`, `border-l-`→`border-s-`, and the right/end equivalents).
3. Check the component for direction-sensitive icons (chevrons, arrows) - add `rtl:rotate-180` where the icon implies reading direction.
4. Run `pnpm verify` and confirm it passes.
5. Show a short usage example of the new component(s).
