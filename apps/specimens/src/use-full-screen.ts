import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Lets one element fill the screen without moving it in the page, so the
 * component inside keeps its state. The element covers the window, and the
 * browser is asked to go full screen around it where that is allowed.
 * Menus and dialogs opened from inside still appear on top.
 */
function useFullScreen<Target extends HTMLElement>() {
  const [element, setElement] = useState<Target | null>(null);
  const browserFullScreen = useRef(false);
  const [active, setActive] = useState(false);

  // Whether the user still wants full screen. A request can resolve after
  // they have already left, and then the browser must be let go of.
  const wanted = useRef(false);

  const leaveBrowserFullScreen = useCallback(() => {
    if (browserFullScreen.current && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    browserFullScreen.current = false;
  }, []);

  const exit = useCallback(() => {
    wanted.current = false;
    setActive(false);
    leaveBrowserFullScreen();
  }, [leaveBrowserFullScreen]);

  const enter = useCallback(() => {
    wanted.current = true;
    setActive(true);
    const root = document.documentElement;
    if (typeof root.requestFullscreen !== "function") return;
    root.requestFullscreen().then(
      () => {
        browserFullScreen.current = true;
        if (!wanted.current) leaveBrowserFullScreen();
      },
      // Embedded previews often refuse. Filling the window is enough there.
      () => {},
    );
  }, [leaveBrowserFullScreen]);

  // Leaving the page, for example with Back, also leaves full screen.
  useEffect(
    () => () => {
      wanted.current = false;
      leaveBrowserFullScreen();
    },
    [leaveBrowserFullScreen],
  );

  useEffect(() => {
    if (!active || !element) return;

    // Everything outside the element is taken out of reach, not just covered.
    const silenced: Element[] = [];
    for (
      let node: Element = element;
      node.parentElement && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && !sibling.hasAttribute("inert")) {
          sibling.setAttribute("inert", "");
          silenced.push(sibling);
        }
      }
    }

    const onFullScreenChange = () => {
      if (browserFullScreen.current && !document.fullscreenElement) {
        browserFullScreen.current = false;
        wanted.current = false;
        setActive(false);
      }
    };
    // An open menu or source view claims Escape first; this takes the next one.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) exit();
    };
    document.addEventListener("fullscreenchange", onFullScreenChange);
    document.addEventListener("keydown", onKeyDown);
    document.documentElement.setAttribute("data-full-screen", "");
    return () => {
      document.removeEventListener("fullscreenchange", onFullScreenChange);
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.removeAttribute("data-full-screen");
      for (const sibling of silenced) sibling.removeAttribute("inert");
    };
  }, [active, element, exit]);

  return { attach: setElement, active, toggle: active ? exit : enter };
}

export { useFullScreen };
