import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const chromePath = process.env.CHROME_PATH;
const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const outputDir = path.resolve(
  process.env.MOBILE_OUTPUT_DIR ?? "artifacts/mobile-quality",
);
const port = Number(process.env.MOBILE_CHROME_PORT ?? 9233);
const cases = [
  {
    name: "mobile-320-dark",
    width: 320,
    scheme: "dark",
    legacyDensity: "default",
  },
  {
    name: "mobile-375-light",
    width: 375,
    scheme: "light",
    legacyDensity: "compact",
  },
  {
    name: "mobile-390-dark",
    width: 390,
    scheme: "dark",
    legacyDensity: "default",
  },
  {
    name: "mobile-430-light",
    width: 430,
    scheme: "light",
    legacyDensity: "default",
  },
  {
    name: "mobile-390-dark-rtl",
    width: 390,
    scheme: "dark",
    legacyDensity: "compact",
    rtl: true,
  },
  {
    name: "mobile-390-dark-text-200",
    width: 390,
    scheme: "dark",
    legacyDensity: "default",
    textScale: 2,
  },
  {
    name: "mobile-320-dark-text-200",
    width: 320,
    scheme: "dark",
    legacyDensity: "default",
    textScale: 2,
  },
  {
    name: "mobile-430-dark-text-200",
    width: 430,
    scheme: "dark",
    legacyDensity: "default",
    textScale: 2,
  },
  {
    name: "mobile-320-dark-wide-display",
    width: 320,
    scheme: "dark",
    legacyDensity: "default",
    textScale: 2,
    wideDisplayFont: true,
  },
];

if (!chromePath) throw new Error("CHROME_PATH is required");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitForPageTarget = async (url, timeoutMs = 30_000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((entry) => entry.type === "page");
        if (page?.webSocketDebuggerUrl) return page;
        lastError = new Error("Chrome has not exposed a page target");
      } else {
        lastError = new Error(`${response.status} ${response.statusText}`);
      }
    } catch (error) {
      lastError = error;
    }
    await sleep(150);
  }

  throw new Error(`Chrome page target unavailable: ${lastError}`);
};
const profile = await mkdtemp(path.join(tmpdir(), "opencoven-mobile-quality-"));
await mkdir(outputDir, { recursive: true });

const chromeOutput = [];
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-component-update",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  {
    stdio: ["ignore", "pipe", "pipe"],
  },
);

chrome.stdout.on("data", (chunk) => chromeOutput.push(String(chunk)));
chrome.stderr.on("data", (chunk) => chromeOutput.push(String(chunk)));

let socket;
try {
  const target = await waitForPageTarget(`http://127.0.0.1:${port}/json/list`);

  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id) {
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      clearTimeout(waiter.timeout);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result ?? {});
      return;
    }

    for (const handler of listeners.get(message.method) ?? []) {
      handler(message.params ?? {});
    }
  });

  const rejectPending = (error) => {
    for (const waiter of pending.values()) {
      clearTimeout(waiter.timeout);
      waiter.reject(error);
    }
    pending.clear();
  };

  socket.addEventListener(
    "close",
    () => rejectPending(new Error("Chrome DevTools connection closed")),
    { once: true },
  );
  socket.addEventListener(
    "error",
    () => rejectPending(new Error("Chrome DevTools connection failed")),
    { once: true },
  );

  const on = (method, handler) => {
    const handlers = listeners.get(method) ?? [];
    handlers.push(handler);
    listeners.set(method, handlers);

    return () => {
      listeners.set(
        method,
        (listeners.get(method) ?? []).filter(
          (candidate) => candidate !== handler,
        ),
      );
    };
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) {
        reject(new Error("Chrome DevTools connection is not open"));
        return;
      }

      const requestId = ++id;
      const timeout = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`${method} timed out`));
      }, 15_000);
      pending.set(requestId, { resolve, reject, timeout });
      socket.send(JSON.stringify({ id: requestId, method, params }));
    });

  const waitForEvent = (method, timeoutMs = 15_000) =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        removeListener();
        reject(new Error(`Timed out waiting for ${method}`));
      }, timeoutMs);
      const removeListener = on(method, (params) => {
        clearTimeout(timeout);
        removeListener();
        resolve(params);
      });
    });

  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });

    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ??
          result.exceptionDetails.text,
      );
    }

    return result.result?.value;
  };

  const waitForRender = async (selector, timeoutMs = 15_000) => {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      if (
        await evaluate(
          `Boolean(document.querySelector(${JSON.stringify(selector)}))`,
        )
      ) {
        return;
      }
      await sleep(100);
    }

    throw new Error(`Timed out waiting for ${selector}`);
  };

  const navigate = async (url) => {
    const loaded = waitForEvent("Page.loadEventFired");
    const response = await send("Page.navigate", { url });
    if (response.errorText) {
      throw new Error(`Navigation failed: ${response.errorText}`);
    }
    await loaded;
    await waitForRender("#specimen-main");
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });

  const results = [];

  for (const scenario of cases) {
    console.log(`Reviewing ${scenario.name}`);
    await send("Emulation.setDeviceMetricsOverride", {
      width: scenario.width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: true,
      screenWidth: scenario.width,
      screenHeight: 900,
    });
    // Touch targets grow for a coarse pointer, so review them as a phone would.
    await send("Emulation.setTouchEmulationEnabled", {
      enabled: true,
      maxTouchPoints: 1,
    });

    await navigate(new URL("/", baseUrl).href);
    // The app writes its own scheme once mounted, so let that settle first.
    await evaluate(
      "new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
    );
    await evaluate(`(() => {
      localStorage.setItem("coven-ui:scheme", ${JSON.stringify(scenario.scheme)});
      localStorage.setItem("coven-ui:density", ${JSON.stringify(scenario.legacyDensity)});
    })()`);
    await navigate(new URL("/", baseUrl).href);

    await evaluate(`(() => {
      document.documentElement.dir = ${JSON.stringify(
        scenario.rtl ? "rtl" : "ltr",
      )};
      document.documentElement.style.fontSize = ${JSON.stringify(
        scenario.textScale ? `${scenario.textScale * 100}%` : "",
      )};
      if (${Boolean(scenario.wideDisplayFont)}) {
        document.documentElement.style.setProperty("--oc-font-display", "ui-monospace, monospace");
        document.documentElement.style.setProperty("--font-editorial", "ui-monospace, monospace");
      }
    })()`);

    const shell = await evaluate(`(async () => {
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );

      const root = document.documentElement;
      const topbar = document.querySelector(".specimen-topbar");
      const topbarControls = [
        ...document.querySelectorAll(
          ".sidebar-control, .specimen-topbar__title, .repository-control, .scheme-control",
        ),
      ];
      const rect = (element) => element?.getBoundingClientRect();
      const label = (element) =>
        element
          ? [
              element.tagName.toLowerCase(),
              element.id ? "#" + element.id : "",
              ...[...element.classList]
                .slice(0, 3)
                .map((name) => "." + name),
            ].join("")
          : null;
      const overflowingElements = [...document.querySelectorAll("body *")]
        .map((element) => {
          const bounds = rect(element);
          const overflow = bounds
            ? Math.max(0, -bounds.left, bounds.right - root.clientWidth)
            : 0;
          return {
            label: label(element),
            parent: label(element.parentElement),
            left: bounds?.left ?? null,
            right: bounds?.right ?? null,
            width: bounds?.width ?? null,
            overflow,
            parentOverflowX: element.parentElement
              ? getComputedStyle(element.parentElement).overflowX
              : null,
          };
        })
        .filter(({ overflow }) => overflow > 1)
        .sort((left, right) => right.overflow - left.overflow)
        .slice(0, 20);
      const initialScrollY = scrollY;
      document.querySelector(".skip-link")?.click();
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const skipNavigation = {
        focused: document.activeElement?.id === "specimen-main",
        hash: location.hash,
        scrollY,
      };
      scrollTo(0, initialScrollY);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const tiles = [...document.querySelectorAll(".specimen-tile")];

      return {
        viewport: root.clientWidth,
        fixedSizing: root.dataset.density === "compact" &&
          !document.querySelector('.density-control, [aria-label="Display density"]'),
        documentOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
        // The rail waits in a sheet, so the topbar is the only chrome above the page.
        chromeBottom: rect(topbar)?.bottom ?? 0,
        railInPage: Boolean(document.querySelector(".specimen-rail__nav")),
        firstContentTop: rect(document.querySelector(".catalog"))?.top ?? null,
        headingWordLines: (() => {
          const heading = document.querySelector("h1");
          let start = 0;
          return heading.textContent.split(" ").map(word => {
            const range = document.createRange();
            range.setStart(heading.firstChild, start);
            range.setEnd(heading.firstChild, start + word.length);
            start += word.length + 1;
            return range.getClientRects().length;
          });
        })(),
        maxTopbarControlViewportOverflow: Math.max(
          0,
          ...topbarControls.map((control) => {
            const bounds = rect(control);
            return bounds
              ? Math.max(0, -bounds.left, bounds.right - root.clientWidth)
              : 0;
          }),
        ),
        railControlHeight: rect(document.querySelector(".sidebar-control"))?.height ?? 0,
        pageIds: tiles.map((tile) => tile.getAttribute("href").slice(1)),
        minTileHeight: tiles.length
          ? Math.min(...tiles.map((tile) => rect(tile).height))
          : null,
        direction: root.dir,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        skipNavigation,
        overflowingElements,
      };
    })()`);

    // The rail opens as a sheet, lists every page, and closes once a page is chosen.
    await evaluate(`document.querySelector(".sidebar-control").click()`);
    await waitForRender('[data-mobile="true"] .specimen-rail__nav');
    const railSheet = await evaluate(`(async () => {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const root = document.documentElement;
      const sheet = document.querySelector('[data-mobile="true"]');
      // Measure the sheet at rest, not part-way through sliding in.
      await Promise.allSettled(
        sheet.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
      const nav = sheet.querySelector(".specimen-rail__nav");
      const links = [...nav.querySelectorAll("a")];
      const clipped = (element) =>
        Math.max(0, element.scrollWidth - element.clientWidth);
      const bounds = sheet.getBoundingClientRect();
      return {
        targets: links.map((link) => link.getAttribute("href").slice(1)),
        minLinkHeight: Math.min(...links.map((link) => link.getBoundingClientRect().height)),
        maxLinkContentOverflow: Math.max(0, ...links.map(clipped)),
        maxLinkViewportOverflow: Math.max(
          0,
          ...links.map((link) => {
            const box = link.getBoundingClientRect();
            return Math.max(0, -box.left, box.right - root.clientWidth);
          }),
        ),
        navOverflow: clipped(nav),
        sheetViewportOverflow: Math.max(0, -bounds.left, bounds.right - root.clientWidth),
        documentOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
      };
    })()`);
    const railTargetId = railSheet.targets[1];
    await evaluate(
      `document.querySelector('[data-mobile="true"] .specimen-rail__nav a[href=${JSON.stringify(`#${railTargetId}`)}]').click()`,
    );
    await waitForRender(`#${railTargetId}.specimen-card`);
    const railNavigation = await evaluate(`(async () => {
      const deadline = Date.now() + 5000;
      while (document.querySelector('[data-mobile="true"]') && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const card = document.querySelector(".specimen-card").getBoundingClientRect();
      const topbar = document.querySelector(".specimen-topbar").getBoundingClientRect();
      return {
        hash: location.hash,
        sheetClosed: !document.querySelector('[data-mobile="true"]'),
        scrollY,
        targetClearance: card.top - Math.max(0, topbar.bottom),
      };
    })()`);

    const pages = [];
    for (const id of shell.pageIds) {
      await evaluate(`location.hash = ${JSON.stringify(`#${id}`)}`);
      await waitForRender(`#${id}.specimen-card`);
      pages.push(
        await evaluate(`(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const root = document.documentElement;
        const cards = [...document.querySelectorAll(".specimen-card")];
        const card = cards[0];
        const stages = [...card.querySelectorAll(".specimen-stage")];
        const tabRoots = [...card.querySelectorAll(':scope > [data-slot="tabs"]')];
        const lists = tabRoots
          .map((tabs) => tabs.querySelector(':scope > [data-slot="tabs-list"]'))
          .filter(Boolean);
        const panels = tabRoots
          .map((tabs) => tabs.querySelector(':scope > [data-slot="tabs-content"]'))
          .filter(Boolean);
        const tabs = lists.flatMap((list) => [...list.querySelectorAll('[role="tab"]')]);
        const transcript = card.querySelector('[data-slot="transcript-turn"]');
        const session = card.querySelector('[data-slot="session-header"]');
        const sessionTitle = session?.querySelector("strong");
        const clipped = (element) =>
          element ? Math.max(0, element.scrollWidth - element.clientWidth) : 0;
        const rect = (element) => element?.getBoundingClientRect();
        const heading = card.querySelector("h1");
        let start = 0;
        return {
          id: card.id,
          cardCount: cards.length,
          documentOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
          cardTop: rect(card).top,
          scrollY,
          headingWordLines: heading.textContent.split(" ").map((word) => {
            const range = document.createRange();
            range.setStart(heading.firstChild, start);
            range.setEnd(heading.firstChild, start + word.length);
            start += word.length + 1;
            return range.getClientRects().length;
          }),
          tabRootCount: tabRoots.length,
          tabListCount: lists.length,
          activePanelCount: panels.length,
          tabHeights: tabs.map((tab) => rect(tab).height),
          viewTabCount: card.querySelectorAll(".specimen-view-tabs [role=tab]").length,
          stateFooterCount: card.querySelectorAll(".specimen-states").length,
          pagerLinkHeights: [...card.querySelectorAll(".specimen-pager a")].map((link) => rect(link).height),
          cardOverflow: clipped(card),
          clippedStages: stages.filter((stage) => clipped(stage) > 1).map((stage) => ({
            id: card.id,
            overflow: clipped(stage),
            children: [...stage.querySelectorAll("*")].filter((child) => clipped(child) > 1).map((child) => ({
              slot: child.dataset.slot,
              tag: child.tagName,
              text: child.textContent.slice(0, 80),
              overflow: clipped(child),
            })),
          })),
          stageOverflow: Math.max(0, ...stages.map(clipped)),
          tabRootOverflow: Math.max(0, ...tabRoots.map(clipped)),
          tabListOverflow: Math.max(0, ...lists.map(clipped)),
          tabTargetContentOverflow: Math.max(0, ...tabs.map(clipped)),
          stackedTabs: lists.every((list, index) => {
            const listRect = rect(list);
            const panelRect = rect(panels[index]);
            return listRect && panelRect && panelRect.top >= listRect.bottom - 1;
          }),
          fullWidthTabs: lists.every((list, index) => {
            const listRect = rect(list);
            const rootRect = rect(tabRoots[index]);
            return listRect && rootRect && Math.abs(listRect.width - rootRect.width) <= 1;
          }),
          transcriptOverflow: clipped(transcript),
          sessionOverflow: clipped(session),
          sessionTitleEllipsized: sessionTitle
            ? getComputedStyle(sessionTitle).textOverflow === "ellipsis"
            : null,
        };
      })()`),
      );
    }
    await evaluate(`location.hash = "#library-overview"`);
    await waitForRender("#library-overview");

    const where = (test) => pages.filter(test).map(({ id }) => id);
    const tabHeights = pages.flatMap((page) => page.tabHeights);
    const pagerLinkHeights = pages.flatMap((page) => page.pagerLinkHeights);
    const measurement = {
      ...shell,
      railSheet,
      railNavigation,
      pageCount: pages.length,
      documentOverflow: Math.max(
        shell.documentOverflow,
        railSheet.documentOverflow,
        ...pages.map((page) => page.documentOverflow),
      ),
      overflowingPages: where((page) => page.documentOverflow > 1),
      maxCardTop: Math.max(...pages.map((page) => page.cardTop)),
      pagesOpenedBelowTop: where((page) => page.scrollY !== 0),
      brokenHeadings: where((page) =>
        page.headingWordLines.some((lines) => lines !== 1),
      ),
      incompletePages: where(
        (page) =>
          page.cardCount !== 1 ||
          page.tabRootCount !== 1 ||
          page.tabListCount !== 1 ||
          page.activePanelCount !== 1 ||
          page.tabHeights.length !== 2 ||
          page.viewTabCount !== 2 ||
          page.stateFooterCount !== 1,
      ),
      clippedCards: pages
        .filter((page) => page.cardOverflow > 1)
        .map((page) => ({ id: page.id, overflow: page.cardOverflow })),
      clippedStages: pages.flatMap((page) => page.clippedStages),
      maxCardOverflow: Math.max(0, ...pages.map((page) => page.cardOverflow)),
      maxStageOverflow: Math.max(0, ...pages.map((page) => page.stageOverflow)),
      maxTabRootOverflow: Math.max(
        0,
        ...pages.map((page) => page.tabRootOverflow),
      ),
      maxTabListOverflow: Math.max(
        0,
        ...pages.map((page) => page.tabListOverflow),
      ),
      maxTabTargetContentOverflow: Math.max(
        0,
        ...pages.map((page) => page.tabTargetContentOverflow),
      ),
      minTabHeight: tabHeights.length > 0 ? Math.min(...tabHeights) : null,
      minPagerLinkHeight:
        pagerLinkHeights.length > 0 ? Math.min(...pagerLinkHeights) : null,
      unstackedTabs: where((page) => !page.stackedTabs),
      narrowTabs: where((page) => !page.fullWidthTabs),
      transcriptOverflow: Math.max(
        0,
        ...pages.map((page) => page.transcriptOverflow),
      ),
      sessionOverflow: Math.max(
        0,
        ...pages.map((page) => page.sessionOverflow),
      ),
      sessionTitleEllipsized: pages.some((page) => page.sessionTitleEllipsized),
    };

    const failures = [];
    if (!measurement.fixedSizing) {
      failures.push("expected fixed compact sizing without controls or labels");
    }
    if (
      measurement.railInPage ||
      measurement.pageIds.length === 0 ||
      JSON.stringify(railSheet.targets) !==
        JSON.stringify(["library-overview", ...measurement.pageIds]) ||
      railSheet.minLinkHeight < 44 ||
      measurement.railControlHeight < 44 ||
      railNavigation.hash !== `#${railTargetId}` ||
      !railNavigation.sheetClosed
    ) {
      failures.push(
        `mobile rail sheet failed: ${JSON.stringify({ railInPage: measurement.railInPage, railControlHeight: measurement.railControlHeight, railSheet, railNavigation })}`,
      );
    }
    if (measurement.minTileHeight === null || measurement.minTileHeight < 44) {
      failures.push(
        `overview tile ${measurement.minTileHeight ?? "missing"}px < 44px`,
      );
    }
    if (measurement.incompletePages.length > 0) {
      failures.push(
        `pages without one card, its Preview/Source and code tabs, and a state footer: ${measurement.incompletePages.join(", ")}`,
      );
    }
    if (
      shell.headingWordLines.some((lines) => lines !== 1) ||
      measurement.brokenHeadings.length > 0
    ) {
      failures.push(
        `page heading breaks inside a word: ${["overview", ...measurement.brokenHeadings].join(", ")}`,
      );
    }
    if (measurement.documentOverflow > 1) {
      failures.push(
        `document overflow ${measurement.documentOverflow}px on ${measurement.overflowingPages.join(", ") || "the overview"}: ${measurement.overflowingElements
          .map(({ label, overflow }) => `${label} (${overflow}px)`)
          .join(", ")}`,
      );
    }
    if (
      railSheet.maxLinkViewportOverflow > 1 ||
      railSheet.sheetViewportOverflow > 1
    ) {
      failures.push(
        `rail sheet viewport overflow ${Math.max(railSheet.maxLinkViewportOverflow, railSheet.sheetViewportOverflow)}px`,
      );
    }
    if (railSheet.navOverflow > 1) {
      failures.push(`rail navigation overflow ${railSheet.navOverflow}px`);
    }
    if (railSheet.maxLinkContentOverflow > 1) {
      failures.push(
        `rail link content overflow ${railSheet.maxLinkContentOverflow}px`,
      );
    }
    if (measurement.maxTopbarControlViewportOverflow > 1) {
      failures.push(
        `topbar control viewport overflow ${measurement.maxTopbarControlViewportOverflow}px`,
      );
    }
    if (
      !measurement.skipNavigation.focused ||
      measurement.skipNavigation.hash !== ""
    ) {
      failures.push(
        `skip link failed: ${JSON.stringify(measurement.skipNavigation)}`,
      );
    }
    if (
      railNavigation.targetClearance < 0 ||
      railNavigation.targetClearance > 64 ||
      measurement.pagesOpenedBelowTop.length > 0
    ) {
      failures.push(
        `page does not open at its top: clearance ${railNavigation.targetClearance}px, scrolled ${measurement.pagesOpenedBelowTop.join(", ") || "none"}`,
      );
    }
    if (!scenario.textScale && measurement.chromeBottom > 200) {
      failures.push(
        `mobile shell chrome ends at ${measurement.chromeBottom}px`,
      );
    }
    if (
      !scenario.textScale &&
      (measurement.firstContentTop === null ||
        measurement.firstContentTop > 640 ||
        measurement.maxCardTop > 640)
    ) {
      failures.push(
        `content starts at ${measurement.firstContentTop ?? "missing"}px on the overview and up to ${measurement.maxCardTop}px on a page`,
      );
    }
    if (measurement.maxCardOverflow > 1) {
      failures.push(
        `card overflow: ${JSON.stringify(measurement.clippedCards)}`,
      );
    }
    if (measurement.maxStageOverflow > 1) {
      failures.push(
        `stage overflow: ${JSON.stringify(measurement.clippedStages)}`,
      );
    }
    if (measurement.maxTabRootOverflow > 1) {
      failures.push(`tab-root overflow ${measurement.maxTabRootOverflow}px`);
    }
    if (!scenario.textScale && measurement.maxTabListOverflow > 1) {
      failures.push(`tab-list overflow ${measurement.maxTabListOverflow}px`);
    }
    if (measurement.maxTabTargetContentOverflow > 1) {
      failures.push(
        `tab target content overflow ${measurement.maxTabTargetContentOverflow}px`,
      );
    }
    if (measurement.minTabHeight === null || measurement.minTabHeight < 44) {
      failures.push(
        `tab target ${measurement.minTabHeight ?? "missing"}px < 44px`,
      );
    }
    if (
      measurement.minPagerLinkHeight === null ||
      measurement.minPagerLinkHeight < 44
    ) {
      failures.push(
        `pager link ${measurement.minPagerLinkHeight ?? "missing"}px < 44px`,
      );
    }
    if (measurement.unstackedTabs.length > 0) {
      failures.push(
        `card tabs are not stacked above their active panels: ${measurement.unstackedTabs.join(", ")}`,
      );
    }
    if (measurement.narrowTabs.length > 0) {
      failures.push(
        `card tab lists do not consume the mobile content width: ${measurement.narrowTabs.join(", ")}`,
      );
    }
    if (measurement.transcriptOverflow > 1) {
      failures.push(`transcript overflow ${measurement.transcriptOverflow}px`);
    }
    if (measurement.sessionOverflow > 1) {
      failures.push(`session header overflow ${measurement.sessionOverflow}px`);
    }
    if (measurement.sessionTitleEllipsized) {
      failures.push("session title is ellipsized on mobile");
    }
    if (!measurement.reducedMotion) {
      failures.push("reduced-motion media query was not active");
    }
    if (scenario.rtl && measurement.direction !== "rtl") {
      failures.push("RTL direction was not applied");
    }

    const image = await send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    const screenshot = `${scenario.name}.png`;
    await writeFile(
      path.join(outputDir, screenshot),
      Buffer.from(image.data, "base64"),
    );
    results.push({ ...scenario, measurement, failures, screenshot });
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    passed: results.every((entry) => entry.failures.length === 0),
    results,
  };
  await writeFile(
    path.join(outputDir, "summary.json"),
    `${JSON.stringify(summary, null, 2)}\n`,
  );
  await writeFile(
    path.join(outputDir, "README.md"),
    [
      "# OpenCoven UI mobile quality review",
      "",
      `Result: **${summary.passed ? "PASS" : "FAIL"}**`,
      "",
      "| Scenario | Width | Document overflow | Stage overflow | Min tab target | Result |",
      "|---|---:|---:|---:|---:|---|",
      ...results.map(
        (entry) =>
          `| ${entry.name} | ${entry.width}px | ${entry.measurement.documentOverflow}px | ${entry.measurement.maxStageOverflow}px | ${entry.measurement.minTabHeight}px | ${entry.failures.length ? entry.failures.join("; ") : "PASS"} |`,
      ),
      "",
    ].join("\n"),
  );

  if (!summary.passed) {
    throw new Error(
      results
        .flatMap((entry) =>
          entry.failures.map((failure) => `${entry.name}: ${failure}`),
        )
        .join("\n"),
    );
  }
} catch (error) {
  await writeFile(
    path.join(outputDir, "chrome.log"),
    `${chromeOutput.join("")}\n`,
  );
  throw error;
} finally {
  socket?.close();
  chrome.kill();
  await new Promise((resolve) => {
    if (chrome.exitCode !== null) {
      resolve();
      return;
    }
    const timeout = setTimeout(resolve, 2000);
    chrome.once("exit", () => {
      clearTimeout(timeout);
      resolve();
    });
  });
  let profileRemoved = false;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(profile, { recursive: true, force: true });
      profileRemoved = true;
      break;
    } catch {
      await sleep(100 * (attempt + 1));
    }
  }
  if (!profileRemoved) {
    console.warn(`Unable to remove temporary Chrome profile: ${profile}`);
  }
}
