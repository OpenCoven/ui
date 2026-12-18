import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@opencoven/ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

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
import { labScenes as scenes, labSets } from "./lab-scenes";

function sceneIndexFromLocation() {
  return Math.max(
    0,
    scenes.findIndex((scene) => `#${scene.id}` === window.location.hash),
  );
}

function replaceSceneHash(index: number) {
  const hash = `#${scenes[index]!.id}`;
  if (window.location.hash !== hash) {
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}${hash}`,
    );
  }
}

function Lab({ density }: { density: "default" | "compact" }) {
  const [activeIndex, setActiveIndex] = useState(sceneIndexFromLocation);
  const {
    attach: attachFullScreen,
    active: isFullScreen,
    toggle: toggleFullScreen,
  } = useFullScreen<HTMLElement>();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const scene = scenes[activeIndex]!;
  const SceneIcon = scene.icon;
  const navigate = (offset: number) =>
    setActiveIndex((index) => (index + offset + scenes.length) % scenes.length);

  useEffect(() => {
    const onHashChange = () => {
      const index = sceneIndexFromLocation();
      setActiveIndex(index);
      replaceSceneHash(index);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => replaceSceneHash(activeIndex), [activeIndex]);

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
      aria-label="Component scenes"
      aria-roledescription="carousel"
    >
      <header className="lab-scene-header">
        <div className="lab-scene-heading">
          <span className="lab-scene-icon">
            <SceneIcon aria-hidden="true" />
          </span>
          <div>
            <h2>{scene.title}</h2>
            <p>
              <span className="lab-scene-set">{scene.set}</span>
              {" · "}
              {scene.subtitle}
            </p>
          </div>
        </div>
        <div className="lab-carousel-controls">
          <span className="numeric" role="status" aria-atomic="true">
            <span className="sr-only">
              {scene.title}, {scene.set} set, block{" "}
            </span>
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(scenes.length).padStart(2, "0")}
          </span>
          <Button
            variant="outline"
            aria-label="Previous scene"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft />
          </Button>
          <Button
            variant="outline"
            aria-label="Next scene"
            onClick={() => navigate(1)}
          >
            <ArrowRight />
          </Button>
          <FullScreenButton
            title="the Lab"
            active={isFullScreen}
            onToggle={toggleFullScreen}
          />
        </div>
      </header>
      <Tabs
        value={scene.id}
        onValueChange={(value) => {
          const index = scenes.findIndex((item) => item.id === value);
          if (index !== -1) setActiveIndex(index);
        }}
        className="lab-carousel"
      >
        <div
          className="lab-carousel__viewport"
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
              navigate(dx < 0 ? 1 : -1);
          }}
        >
          {scenes.map((item) => (
            <TabsContent
              key={item.id}
              value={item.id}
              keepMounted
              hidden={item.id !== scene.id}
              className="lab-scene-panel"
            >
              <div className="assembled-lab__stage" data-scene={item.id}>
                <div className="lab-scene-surface">{views[item.id]}</div>
              </div>
            </TabsContent>
          ))}
        </div>
        <div className="assembled-lab__nav">
          <TabsList
            className="assembled-lab__tabs"
            aria-label="Choose a block"
            activateOnFocus
          >
            {labSets.map((set) => {
              const blocks = scenes.filter((item) => item.set === set);
              return (
                <div
                  key={set}
                  role="presentation"
                  className="lab-set"
                  data-active={scene.set === set || undefined}
                  style={{ "--lab-set-size": blocks.length } as CSSProperties}
                >
                  <span className="lab-set__name" aria-hidden="true">
                    {set}
                  </span>
                  <div role="presentation" className="lab-set__tabs">
                    {blocks.map((item) => (
                      <TabsTrigger
                        key={item.id}
                        value={item.id}
                        data-scene-id={item.id}
                      >
                        <item.icon aria-hidden="true" />
                        <span>{item.title}</span>
                      </TabsTrigger>
                    ))}
                  </div>
                </div>
              );
            })}
          </TabsList>
        </div>
      </Tabs>
      <footer className="lab-footer">
        <span>Interactive examples · Swipe or use the tabs</span>
        <a href={`/#${scene.source}`}>
          View in library <ArrowRight aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}

export { Lab };
