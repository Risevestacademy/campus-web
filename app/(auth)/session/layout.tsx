import { PhoneUtilityRow } from "../../utility-controls";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-surface-role="background"
      className="bg-background grid h-dvh grid-rows-[auto_1fr]"
    >
      <PhoneUtilityRow />
      <main className="content-grid content-center items-center [--content-max-width:37rem]">
        {children}
      </main>
    </div>
  );
}
