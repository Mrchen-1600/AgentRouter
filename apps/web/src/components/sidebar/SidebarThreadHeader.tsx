import { BookOpenIcon, FolderPlusIcon, SearchIcon, SquarePenIcon, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { cn } from "~/lib/utils";
import { useDomainI18n } from "../../i18n";
import { sidebarMessages } from "../../i18n/domains/sidebar";
import { Button } from "../ui/button";
import { Kbd } from "../ui/kbd";
import { SidebarInput, SidebarMenuButton } from "../ui/sidebar";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";

export interface SidebarThreadHeaderProps {
  hasProjects: boolean;
  projectScope: ReactNode;
  onOpenKnowledge?: () => void;
  knowledgeActive?: boolean;
  pendingKnowledgeProposalCount?: number;
  onNewProject: () => void;
  onNewThread: (event: ReactMouseEvent) => void;
  newThreadDisabled: boolean;
  newThreadShortcutLabel: string | null | undefined;
  newThreadInProjectShortcutLabel: string | null | undefined;
  showNewThreadInProjectHint: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
  isSearching: boolean;
  searchResultCount: number;
  activeSearchResultIndex: number;
  onClearSearch: () => void;
}

export function SidebarThreadHeader({
  hasProjects,
  projectScope,
  onOpenKnowledge,
  knowledgeActive = false,
  pendingKnowledgeProposalCount = 0,
  onNewProject,
  onNewThread,
  newThreadDisabled,
  newThreadShortcutLabel,
  newThreadInProjectShortcutLabel,
  showNewThreadInProjectHint,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  onSearchKeyDown,
  isSearching,
  searchResultCount,
  activeSearchResultIndex,
  onClearSearch,
}: SidebarThreadHeaderProps) {
  const { t } = useDomainI18n(sidebarMessages);
  const resultsVisible = isSearching && searchResultCount > 0;
  // Shrinking results can remove the active option; never leave aria-activedescendant pointing at it.
  const activeResultExists = resultsVisible && activeSearchResultIndex < searchResultCount;
  const newThreadLabel = newThreadShortcutLabel
    ? t("header.newThreadWithShortcut", { shortcut: newThreadShortcutLabel })
    : t("header.newThread");
  const newThreadInCurrentProjectHint = newThreadInProjectShortcutLabel
    ? t("header.newThreadInCurrentProjectHintWithShortcut", {
        shortcut: newThreadInProjectShortcutLabel,
      })
    : t("header.newThreadInCurrentProjectHint");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <div className="flex h-8.5 min-w-0 flex-1 items-center gap-2 rounded-lg bg-sidebar-control-surface px-2.5 py-1.5 text-sm font-normal text-sidebar-muted-foreground transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-within:bg-sidebar-row-active focus-within:text-sidebar-foreground focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring/40">
          <SearchIcon className="size-3.5 shrink-0 text-(--sidebar-icon-color)" />
          <SidebarInput
            ref={searchInputRef}
            nativeInput
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.currentTarget.value)}
            onKeyDown={onSearchKeyDown}
            placeholder={t("header.searchPlaceholder")}
            aria-label={t("header.searchAriaLabel")}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={resultsVisible}
            aria-controls={resultsVisible ? "sidebar-thread-search-results" : undefined}
            aria-activedescendant={
              activeResultExists
                ? `sidebar-thread-search-result-${activeSearchResultIndex}`
                : undefined
            }
            className="min-w-0 flex-1"
          />
          {isSearching ? (
            <Button
              type="button"
              size="icon-micro"
              variant="ghost-muted"
              className="shrink-0"
              aria-label={t("header.clearSearch")}
              onClick={() => {
                onClearSearch();
                searchInputRef.current?.focus();
              }}
            >
              <XIcon className="size-3" />
            </Button>
          ) : null}
        </div>
        {hasProjects ? <div className="flex shrink-0 items-center">{projectScope}</div> : null}
      </div>

      <nav aria-label={t("header.newThread")} className="flex flex-col gap-0.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={t("header.newThread")}
                disabled={newThreadDisabled}
                onClick={onNewThread}
                className="flex h-8.5 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-normal text-sidebar-foreground/85 outline-none transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45"
              />
            }
          >
            <SquarePenIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-sidebar-muted-foreground"
            />
            <span className="min-w-0 flex-1 truncate">{t("header.newThread")}</span>
            {newThreadShortcutLabel ? (
              <Kbd aria-hidden="true" className="shrink-0">
                {newThreadShortcutLabel}
              </Kbd>
            ) : null}
          </TooltipTrigger>
          <TooltipPopup side="right">
            {showNewThreadInProjectHint ? (
              <span className="flex flex-col gap-0.5">
                <span>{newThreadLabel}</span>
                <span className="text-muted-foreground">{newThreadInCurrentProjectHint}</span>
              </span>
            ) : (
              newThreadLabel
            )}
          </TooltipPopup>
        </Tooltip>

        {onOpenKnowledge ? (
          <button
            type="button"
            aria-current={knowledgeActive ? "page" : undefined}
            onClick={onOpenKnowledge}
            className={cn(
              "relative flex h-8.5 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              knowledgeActive
                ? "bg-sidebar-row-active font-medium text-sidebar-foreground shadow-2xs before:pointer-events-none before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-foreground"
                : "font-normal text-sidebar-foreground/85 hover:bg-sidebar-row-hover hover:text-sidebar-foreground",
            )}
          >
            <BookOpenIcon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0",
                knowledgeActive ? "text-sidebar-foreground" : "text-sidebar-muted-foreground",
              )}
            />
            <span className="min-w-0 flex-1 truncate">{t("header.knowledge")}</span>
            {pendingKnowledgeProposalCount > 0 ? (
              <span className="shrink-0 rounded-full bg-warning-surface px-2 py-0.5 text-2xs font-semibold tabular-nums text-warning-foreground">
                {t("header.pendingReviewCount", { count: pendingKnowledgeProposalCount })}
              </span>
            ) : null}
          </button>
        ) : null}

        {!hasProjects ? (
          <button
            type="button"
            onClick={onNewProject}
            className="flex h-8.5 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-normal text-sidebar-foreground/85 outline-none transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <FolderPlusIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-sidebar-muted-foreground"
            />
            <span className="min-w-0 flex-1 truncate">{t("header.addProject")}</span>
          </button>
        ) : null}
      </nav>
    </div>
  );
}

export function SidebarHeaderIconButton({
  label,
  tooltip = label,
  className,
  children,
  ...rest
}: {
  label: string;
  tooltip?: ReactNode;
  className?: string | undefined;
  children?: ReactNode;
} & Omit<
  ComponentProps<typeof SidebarMenuButton>,
  "children" | "className" | "tooltip" | "isActive" | "aria-label"
>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <SidebarMenuButton
            size="icon"
            type="button"
            aria-label={label}
            {...rest}
            className={cn("relative size-7 shrink-0", className)}
          />
        }
      >
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 size-[max(100%,3rem)] -translate-1/2 pointer-fine:hidden"
        />
      </TooltipTrigger>
      <TooltipPopup side="top">{tooltip}</TooltipPopup>
    </Tooltip>
  );
}
