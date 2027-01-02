import { Button, SearchField } from "@opencoven/ui";
import {
  FlaskConical,
  LayoutGrid,
  PanelsTopLeft,
  SearchX,
  X,
} from "lucide-react";
import type { RefObject } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "./components/ui/sidebar";

type SidebarGroupEntry = {
  title: string;
  items: { id: string; title: string }[];
};

const surfaces = {
  library: {
    title: "Library",
    href: "/",
    icon: LayoutGrid,
    noun: "component",
    overviewId: "library-overview",
    emptyHint: "Try a component like Composer, or a state like running.",
  },
  lab: {
    title: "Lab",
    href: "/lab",
    icon: FlaskConical,
    noun: "block",
    overviewId: "lab-overview",
    emptyHint: "Try a block like Dashboard, or a set like Composer.",
  },
  layouts: {
    title: "Layouts",
    href: "/layouts",
    icon: PanelsTopLeft,
    noun: "layout",
    overviewId: "layouts-overview",
    emptyHint: "Try a layout like Inspector, or a part like drawer.",
  },
} as const;

type Surface = keyof typeof surfaces;

const capitalized = (word: string) => word[0]!.toUpperCase() + word.slice(1);

/**
 * The site's side rail, laid out like shadcn's dashboard-01 `AppSidebar`:
 * brand in the header, grouped menus in the content, package in the footer.
 * The Library lists components in it, the Lab blocks and Layouts whole windows,
 * all the same way.
 */
function AppSidebar({
  groups,
  total,
  resultCount,
  activeId,
  surface,
  query,
  onQueryChange,
  searchRef,
}: {
  groups: SidebarGroupEntry[];
  total: number;
  resultCount: number;
  activeId: string;
  surface: Surface;
  query: string;
  onQueryChange: (query: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const { setOpenMobile } = useSidebar();
  const isSearching = query.trim().length > 0;
  const { noun, overviewId, emptyHint } = surfaces[surface];
  const firstMatch = groups.find((group) => group.items.length)?.items[0];
  const closeMobile = () => setOpenMobile(false);

  function clearSearch() {
    onQueryChange("");
    searchRef.current?.focus();
  }

  return (
    <Sidebar variant="inset" className="specimen-rail">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={
                <a
                  href="/"
                  className="specimen-brand"
                  aria-label="OpenCoven UI home"
                />
              }
            >
              <span className="specimen-brand__mark" aria-hidden="true">
                <span />
              </span>
              <span>OpenCoven UI</span>
            </SidebarMenuButton>
            <SidebarMenuBadge
              className="numeric"
              title={`${total} ${noun}s`}
              aria-hidden="true"
            >
              {total}
            </SidebarMenuBadge>
          </SidebarMenuItem>
        </SidebarMenu>
        <nav className="surface-switcher" aria-label="Specimen surfaces">
          {Object.entries(surfaces).map(([id, { title, href, icon: Icon }]) => (
            <a
              key={id}
              href={href}
              aria-current={surface === id ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              {title}
            </a>
          ))}
        </nav>
        <div
          role="search"
          aria-label={`${capitalized(noun)} search`}
          className="specimen-search"
        >
          <SearchField
            ref={searchRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape" && query) {
                event.preventDefault();
                // Clearing is the whole of this press: keep it from also
                // dismissing the sheet the rail sits in on small screens.
                event.stopPropagation();
                clearSearch();
              }
              if (event.key === "Enter" && isSearching && firstMatch) {
                event.preventDefault();
                window.location.assign(`#${firstMatch.id}`);
                closeMobile();
              }
            }}
            aria-label={`Search ${noun}s`}
            aria-controls="component-navigation"
            aria-keyshortcuts="Control+K Meta+K"
            placeholder={`Search ${noun}s…`}
            shortcut={query ? undefined : "⌘K"}
          />
          {query ? (
            <Button
              variant="ghost"
              className="catalog-clear-search"
              aria-label="Clear search"
              title="Clear search"
              onClick={clearSearch}
            >
              <X aria-hidden="true" />
            </Button>
          ) : null}
        </div>
        <p
          role="status"
          aria-label="Search results"
          className={isSearching ? "catalog-results__count" : "sr-only"}
        >
          {isSearching
            ? `${resultCount} ${resultCount === 1 ? "result" : "results"}`
            : `All ${total} ${noun}s`}
        </p>
      </SidebarHeader>
      <SidebarContent>
        <nav
          id="component-navigation"
          className="specimen-rail__nav"
          aria-label={`${capitalized(noun)} navigation`}
        >
          <SidebarGroup className="specimen-rail__group">
            <SidebarGroupLabel>Get started</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu aria-label="Get started">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeId === overviewId}
                    render={
                      <a
                        href={`#${overviewId}`}
                        aria-current={
                          activeId === overviewId ? "page" : undefined
                        }
                        onClick={closeMobile}
                      />
                    }
                  >
                    <span>Overview</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {groups.map(({ title, items }) =>
            items.length ? (
              <SidebarGroup
                className="specimen-rail__group"
                data-group={title}
                key={title}
              >
                <SidebarGroupLabel>
                  {title}
                  <span className="numeric" aria-hidden="true">
                    {items.length}
                  </span>
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu aria-label={title}>
                    {items.map((item) => (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={activeId === item.id}
                          render={
                            <a
                              href={`#${item.id}`}
                              aria-current={
                                activeId === item.id ? "page" : undefined
                              }
                              onClick={closeMobile}
                            />
                          }
                        >
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ) : null,
          )}
        </nav>
        {resultCount === 0 ? (
          <div className="catalog-empty">
            <span className="catalog-empty__mark" aria-hidden="true">
              <SearchX />
            </span>
            <h2>No matches found</h2>
            <p>{emptyHint}</p>
          </div>
        ) : null}
      </SidebarContent>
      <SidebarFooter>
        <div className="specimen-rail__package">
          <span className="specimen-kicker numeric">Install</span>
          <code className="numeric">@opencoven/ui</code>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export { AppSidebar, type SidebarGroupEntry, type Surface };
