import type { ComponentProps } from "react";

/**
 * Roblox Plus symbol: one rounded line drawing a hexagon that turns into a "P" (traced from the
 * logo the client sent; Roblox Plus is a Roblox Corporation trademark, used here only to label the
 * product). Drawn in currentColor like the Lucide icons, so it follows the text colour.
 * The line width is fixed on the path (part of the shape), so a `strokeWidth` prop has no effect.
 */
export function RobloxPlusIcon(props: ComponentProps<"svg">) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 652 702" fill="none" {...props}>
      <path
        d="M78 545 Q24 514 24 470 L24 232 Q24 188 62 166 L287 46 Q325 24 363 46 L590 166 Q628 188 628 232 L628 470 Q628 514 590 536 L363 656 Q325 678 287 656 L226 621 Q201 606 201 578 L201 250 Q201 225 226 225 L426 225 Q451 225 451 250 L451 426 Q451 451 426 451 L327 451"
        stroke="currentColor"
        strokeWidth={48}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
