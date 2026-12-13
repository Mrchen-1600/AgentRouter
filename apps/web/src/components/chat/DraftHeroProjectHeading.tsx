import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { useDomainI18n } from "~/i18n";
import { chatMessages } from "~/i18n/domains/chat";
import { observeResize } from "~/lib/observeResize";

export function DraftHeroProjectHeading({
  children,
  projectName,
}: {
  children: ReactNode;
  projectName: string;
}) {
  const { t } = useDomainI18n(chatMessages);
  const containerRef = useRef<HTMLDivElement>(null);
  const inlineRef = useRef<HTMLSpanElement>(null);
  const [fitsInline, setFitsInline] = useState(false);

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- measures the heading against its container via ResizeObserver to choose inline or stacked layout
  useLayoutEffect(() => {
    const container = containerRef.current;
    const inline = inlineRef.current;
    if (!container || !inline) return;

    // Measure the full inline heading independently of its current layout, so
    // moving the name below it cannot make the fit check oscillate.
    const update = () =>
      setFitsInline(
        inline.getBoundingClientRect().width <= container.getBoundingClientRect().width,
      );
    update();
    return observeResize([container, inline], update);
  }, []);

  return (
    <div ref={containerRef} className="group/draft-hero relative w-full" data-inline={fitsInline}>
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden"
      >
        <span
          ref={inlineRef}
          className="flex w-max items-baseline gap-2 whitespace-nowrap font-normal text-3xl tracking-tight"
        >
          <span>{t("draftHero.whatShouldWeBuildIn")}</span>
          <span>
            <span className="font-medium">{projectName}</span>
            {t("draftHero.questionMark")}
          </span>
        </span>
      </span>
      <h1 className="flex w-full flex-col items-center justify-center gap-2 text-center font-semibold text-2xl tracking-tight sm:text-3xl lg:group-data-[inline=true]/draft-hero:flex-row">
        <span className="nebula-hero-title max-w-full lg:group-data-[inline=true]/draft-hero:shrink-0 [@media(max-height:28rem)]:sr-only">
          {t("draftHero.whatShouldWeBuild")}
          <span className="lg:group-data-[inline=true]/draft-hero:hidden">
            {t("draftHero.questionMark")}
          </span>
          <span className="hidden lg:group-data-[inline=true]/draft-hero:inline">
            {t("draftHero.inConnector")}
          </span>
        </span>
        <span className="flex min-w-0 max-w-full items-baseline justify-center text-base font-medium tracking-normal text-foreground lg:group-data-[inline=true]/draft-hero:text-3xl lg:group-data-[inline=true]/draft-hero:tracking-tight">
          <span className="min-w-0">{children}</span>
          <span className="nebula-hero-title hidden shrink-0 lg:group-data-[inline=true]/draft-hero:inline [@media(max-height:28rem)]:hidden!">
            {t("draftHero.questionMark")}
          </span>
        </span>
      </h1>
    </div>
  );
}
