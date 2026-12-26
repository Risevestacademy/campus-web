import { PrivacyChoicesButton } from "@/core/analytics/consent";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

// A page with its own theme and Privacy choices controls marks their host with
// data-theme-toggle-host, and the root pair steps aside: at every width for a
// bare attribute (the campus rail), below md only for "phone".
const PHONE_UTILITY_HOST = {
  "data-theme-toggle-host": "phone",
} as const;

// The root pair, for every route without a host. From md up it floats in the
// bottom-left corner. Below md a fixed control would sit on content, so the
// pair is a row at the end of the page that takes its own space.
export function RootUtilityControls() {
  return (
    <div className="flex gap-2 p-3 md:contents max-md:[:root:has([data-theme-toggle-host=phone])_&]:hidden [:root:has([data-theme-toggle-host]:not([data-theme-toggle-host=phone]))_&]:hidden">
      <ThemeToggle className="md:fixed md:bottom-3 md:left-3 md:z-50" />
      {/* Below the consent notice's layer, which covers it while open. */}
      <PrivacyChoicesButton className="md:fixed md:bottom-16 md:left-3 md:z-30" />
    </div>
  );
}

// The same pair as a row in the page's own layout, on phones only.
export function PhoneUtilityRow() {
  return (
    <div
      {...PHONE_UTILITY_HOST}
      className="flex justify-end gap-2 p-3 md:hidden"
    >
      <ThemeToggle />
      <PrivacyChoicesButton />
    </div>
  );
}
