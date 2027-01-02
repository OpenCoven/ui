import {
  SegmentedControl,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@opencoven/ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { CodeSnippet } from "./code-snippet";
import { ComponentPreview } from "./component-preview";
import { layouts, layoutSources } from "./layouts";

type Width = "wide" | "tablet" | "phone";

const widths = [
  { value: "wide", label: "Wide" },
  { value: "tablet", label: "Tablet" },
  { value: "phone", label: "Phone" },
] as const;

const parts = ["app-frame", "nav-tree", "pane-split"];

/** One layout at a chosen width, with its source and the parts it needs. */
function LayoutPage({
  layoutId,
  breadcrumb,
}: {
  layoutId: string;
  breadcrumb: ReactNode;
}) {
  const [width, setWidth] = useState<Width>("wide");
  const [loading, setLoading] = useState(false);
  const index = layouts.findIndex(({ id }) => id === layoutId);
  const layout = layouts[index]!;
  const previous = layouts[index - 1];
  const next = layouts[index + 1];
  const { Component } = layout;
  const source = layoutSources[`./${layout.id}.tsx`] ?? "";
  const headingId = `${layout.id}-title`;
  // The frame brings pane-split with it; name it only where a layout uses it.
  const needed = parts.filter(
    (part) => part !== "pane-split" || source.includes("PaneSplit"),
  );

  return (
    <article
      className="specimen-card"
      id={layout.id}
      aria-labelledby={headingId}
      tabIndex={-1}
    >
      <header className="specimen-card__header">
        {breadcrumb}
        <div className="specimen-card__meta">
          <h1 className="specimen-card__title" id={headingId}>
            {layout.title}
          </h1>
        </div>
        <p className="specimen-card__description">{layout.description}</p>
      </header>
      <ComponentPreview
        source={source}
        title={layout.title}
        filename={`${layout.id}.tsx`}
        stageClassName="layout-stage"
        meta={
          <div className="layout-controls">
            <SegmentedControl
              aria-label="Preview width"
              density="compact"
              className="layout-controls__width"
              options={widths}
              value={width}
              onValueChange={setWidth}
            />
            <Switch
              density="compact"
              checked={loading}
              onCheckedChange={setLoading}
            >
              Loading
            </Switch>
          </div>
        }
      >
        <div className="layout-window" data-width={width}>
          <Component loading={loading} landmarks={false} />
        </div>
      </ComponentPreview>
      <Tabs defaultValue="install">
        <TabsList
          variant="line"
          className="specimen-code-tabs"
          aria-label={`${layout.title} code`}
        >
          <TabsTrigger value="install">Install the parts</TabsTrigger>
          <TabsTrigger value="sample">Sample content</TabsTrigger>
        </TabsList>
        <TabsContent value="install" className="specimen-documentation">
          <CodeSnippet
            code={`pnpm dlx shadcn@latest add ${needed
              .map((part) => `"https://ui.opencoven.ai/r/${part}.json"`)
              .join(" ")}`}
            language="bash"
            label={`Install the parts of ${layout.title}`}
          />
        </TabsContent>
        <TabsContent value="sample" className="specimen-documentation">
          {["sample.tsx", "sample-data.tsx"].map((name) => (
            <CodeSnippet
              key={name}
              code={layoutSources[`./${name}`] ?? ""}
              language="typescript"
              label={name}
            />
          ))}
        </TabsContent>
      </Tabs>
      <nav className="specimen-pager" aria-label="More layouts">
        {previous ? (
          <a href={`#${previous.id}`} rel="prev">
            <ArrowLeft aria-hidden="true" />
            <span>
              <small>Previous</small>
              {previous.title}
            </span>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a href={`#${next.id}`} rel="next">
            <span>
              <small>Next</small>
              {next.title}
            </span>
            <ArrowRight aria-hidden="true" />
          </a>
        ) : null}
      </nav>
    </article>
  );
}

const drawn = { width: 960, height: 600 };

/** The layout itself, small and out of reach: a picture that cannot go stale. */
function LayoutMiniature({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const layout = layouts.find((item) => item.id === id);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      if (element.clientWidth) setScale(element.clientWidth / drawn.width);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!layout) return null;
  const { Component } = layout;
  return (
    <div ref={box} className="layout-miniature" aria-hidden="true" inert>
      <div style={{ ...drawn, transform: `scale(${scale})` }}>
        <Component loading landmarks={false} />
      </div>
    </div>
  );
}

export { LayoutMiniature, LayoutPage };
