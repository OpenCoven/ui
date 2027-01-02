import {
  AppFrame,
  Button,
  cn,
  FrameBar,
  FrameBody,
  FrameMain,
  FramePanel,
  FrameScroll,
  FrameToggle,
  NavTree,
  type NavTreeGroup,
  Skeleton,
  Switch,
} from "@opencoven/ui";
import { Bell, Keyboard, Palette, Settings, Shield, X } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Board, type LayoutProps } from "./sample";

const sections: NavTreeGroup[] = [
  {
    id: "sections",
    items: [
      { id: "notices", label: "Notices", icon: <Bell /> },
      { id: "appearance", label: "Appearance", icon: <Palette /> },
      { id: "keyboard", label: "Keyboard", icon: <Keyboard /> },
      { id: "access", label: "Access", icon: <Shield /> },
    ],
  },
];

const choices = [
  ["A run finishes", "Tell me when the work is done."],
  ["A run needs me", "Tell me when a familiar is waiting."],
  ["Spending nears its limit", "Tell me at eighty per cent."],
] as const;

export function SettingsDialogLayout({
  loading,
  className,
  ...frame
}: LayoutProps) {
  const [open, setOpen] = useState(true);
  const [section, setSection] = useState("notices");
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    // The page is still out of reach until this has rendered.
    requestAnimationFrame(() => opener.current?.focus());
  }

  return (
    <div className={cn("relative isolate h-full overflow-hidden", className)}>
      <div className="h-full" inert={open}>
        <AppFrame {...frame}>
          <FrameBar>
            <span className="min-w-0 flex-1 truncate font-medium">Runs</span>
            <Button
              ref={opener}
              variant="outline"
              onClick={() => {
                setOpen(true);
                requestAnimationFrame(() => dialog.current?.focus());
              }}
            >
              <Settings aria-hidden="true" />
              Settings
            </Button>
          </FrameBar>
          <FrameScroll label="Runs">
            <Board loading={loading} />
          </FrameScroll>
        </AppFrame>
      </div>
      {open ? (
        <div className="absolute inset-0 z-30 grid place-items-center p-4">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--oc-backdrop)]"
            onClick={close}
          />
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative h-full max-h-[28rem] w-full max-w-[46rem] overflow-hidden rounded-[var(--radius-3)] border border-border shadow-[var(--elevation-2)] outline-hidden"
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              event.stopPropagation();
              close();
            }}
          >
            {/* The same frame, one size down: its sidebar folds away first. */}
            <AppFrame landmarks={false}>
              <FrameBody>
                <FramePanel
                  id="sections"
                  label="Sections"
                  defaultWidth={190}
                  drawerBelow={520}
                >
                  <div className="min-h-0 flex-1 overflow-y-auto p-2">
                    <NavTree
                      label="Settings"
                      groups={sections}
                      current={section}
                      onSelect={setSection}
                      loading={loading}
                    />
                  </div>
                </FramePanel>
                <FrameMain>
                  <FrameBar>
                    <FrameToggle panel="sections" label="Sections" />
                    <h3
                      id={titleId}
                      className="m-0 min-w-0 flex-1 truncate text-sm font-medium"
                    >
                      Settings
                    </h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close settings"
                      className="pointer-coarse:size-11"
                      onClick={close}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </FrameBar>
                  <FrameScroll label="Notices" className="px-4">
                    {choices.map(([title, detail], index) => (
                      <div
                        key={title}
                        className="flex min-h-18 items-center gap-4 border-b border-border py-3 last:border-0"
                      >
                        <div className="grid min-w-0 flex-1 gap-0.5">
                          {loading ? (
                            <>
                              <Skeleton strong className="my-1 w-2/5" />
                              <Skeleton className="my-1 w-3/5" />
                            </>
                          ) : (
                            <>
                              <span className="font-medium">{title}</span>
                              <span className="text-xs text-muted-foreground">
                                {detail}
                              </span>
                            </>
                          )}
                        </div>
                        <Switch
                          aria-label={title}
                          defaultChecked={index < 2}
                          disabled={loading}
                        />
                      </div>
                    ))}
                  </FrameScroll>
                </FrameMain>
              </FrameBody>
            </AppFrame>
          </div>
        </div>
      ) : null}
    </div>
  );
}
