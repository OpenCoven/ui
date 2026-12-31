import { buttonVariants } from "@opencoven/ui";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { type ReactNode, useRef } from "react";

import { ComposerDemo, RunRailDemo } from "./block-demos";
import {
  ActionsBlock,
  CardsBlock,
  ContextBlock,
  DashboardBlock,
  GalleryBlock,
  MessagesBlock,
} from "./lab-blocks";
import { FullScreenButton } from "./full-screen-button";
import { useFullScreen } from "./use-full-screen";
import { type LabSceneId, labScenes as scenes } from "./lab-scenes";

/**
 * One block at a time, chosen from the side rail and named by the address.
 * Every block stays mounted, so stepping away never loses a draft.
 */
function Lab({
  sceneId,
  breadcrumb,
  density,
}: {
  sceneId: LabSceneId;
  breadcrumb?: ReactNode;
  density: "default" | "compact";
}) {
  const {
    attach: attachFullScreen,
    active: isFullScreen,
    toggle: toggleFullScreen,
  } = useFullScreen<HTMLElement>();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = scenes.findIndex((item) => item.id === sceneId);
  const scene = scenes[activeIndex]!;
  const neighbour = (offset: number) =>
    scenes[(activeIndex + offset + scenes.length) % scenes.length]!;

  const views = {
    composer: <ComposerDemo density={density} />,
    messages: <MessagesBlock />,
    actions: <ActionsBlock />,
    cards: <CardsBlock />,
    dashboard: <DashboardBlock />,
    "run-rail": <RunRailDemo density={density} />,
    context: <ContextBlock />,
    gallery: <GalleryBlock />,
  };

  return (
    <section
      ref={attachFullScreen}
      data-full-screen={isFullScreen || undefined}
      className="assembled-lab"
      id="assembled-lab"
      aria-labelledby="lab-scene-title"
    >
      <header className="lab-scene-header">
        <div className="lab-scene-heading">
          {breadcrumb}
          <h1 className="specimen-card__title" id="lab-scene-title">
            {scene.title}
          </h1>
          <p className="specimen-card__description">{scene.subtitle}</p>
        </div>
        <div className="lab-scene-controls">
          <a className="specimen-lab-link" href={`/#${scene.source}`}>
            View in library <ArrowUpRight aria-hidden="true" />
          </a>
          <nav aria-label="More blocks">
            <a
              className={buttonVariants({ variant: "outline" })}
              href={`#${neighbour(-1).id}`}
              rel="prev"
              aria-label={`Previous block: ${neighbour(-1).title}`}
              title={neighbour(-1).title}
            >
              <ArrowLeft aria-hidden="true" />
            </a>
            <a
              className={buttonVariants({ variant: "outline" })}
              href={`#${neighbour(1).id}`}
              rel="next"
              aria-label={`Next block: ${neighbour(1).title}`}
              title={neighbour(1).title}
            >
              <ArrowRight aria-hidden="true" />
            </a>
          </nav>
          <FullScreenButton
            title="the Lab"
            active={isFullScreen}
            onToggle={toggleFullScreen}
          />
        </div>
      </header>
      <div
        className="lab-viewport"
        onPointerDown={(event) => {
          pointerStart.current = null;
          if (
            event.pointerType !== "touch" ||
            (event.target instanceof Element &&
              event.target.closest(
                "button, input, textarea, a, summary, pre, code, [role=tab]",
              ))
          )
            return;
          pointerStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          pointerStart.current = null;
        }}
        onPointerUp={(event) => {
          const start = pointerStart.current;
          pointerStart.current = null;
          if (!start || window.getSelection()?.toString()) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
            window.location.hash = neighbour(dx < 0 ? 1 : -1).id;
        }}
      >
        {scenes.map((item) => (
          <div
            key={item.id}
            hidden={item.id !== scene.id}
            className="lab-scene-panel"
            data-scene={item.id}
          >
            <div className="assembled-lab__stage">
              <div className="lab-scene-surface">{views[item.id]}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export { Lab };
