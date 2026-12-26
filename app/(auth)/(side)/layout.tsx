import { DecorativeCirclesSVG } from "@/assets/svgs/decorative-circles";

import { PhoneUtilityRow } from "../../utility-controls";

export default function AuthSideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-surface-role="background"
      className="bg-background grid h-dvh xl:grid-cols-[1fr_30rem]"
    >
      <div className="grid min-h-0 grid-rows-[auto_1fr]">
        <PhoneUtilityRow />
        <main className="content-grid content-center items-center [--content-max-width:37rem]">
          {children}
        </main>
      </div>
      <section className="bg-primary grid h-full content-center justify-items-center gap-16 px-15 text-center text-white max-xl:hidden">
        <h2 className="font-display text-5xl font-bold">
          Your Cohort is waiting
        </h2>
        <figure className="size-70">
          <DecorativeCirclesSVG />
        </figure>
        <p>
          Classes, conversations and support. <br /> All in one shared place.
        </p>
      </section>
    </div>
  );
}
