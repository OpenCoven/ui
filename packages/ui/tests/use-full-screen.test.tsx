import { act, renderHook } from "@testing-library/react";

import { useFullScreen } from "../../../apps/specimens/src/use-full-screen";

const root = document.documentElement;

function stubBrowser() {
  let resolve!: () => void;
  const exitFullscreen = vi.fn(() => {
    setFullScreen(null);
    return Promise.resolve();
  });
  const setFullScreen = (value: Element | null) =>
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value,
    });
  root.requestFullscreen = vi.fn(
    () =>
      new Promise<void>((done) => {
        resolve = () => {
          setFullScreen(root);
          done();
        };
      }),
  );
  document.exitFullscreen = exitFullscreen;
  setFullScreen(null);
  return { exitFullscreen, grant: () => act(async () => resolve()) };
}

afterEach(() => {
  Reflect.deleteProperty(root, "requestFullscreen");
  Reflect.deleteProperty(document, "exitFullscreen");
  Reflect.deleteProperty(document, "fullscreenElement");
});

it("lets go of the browser when the user leaves before it said yes", async () => {
  const browser = stubBrowser();
  const { result } = renderHook(() => useFullScreen<HTMLDivElement>());
  act(() => result.current.toggle());
  expect(result.current.active).toBe(true);
  act(() => result.current.toggle());
  expect(result.current.active).toBe(false);
  await browser.grant();
  expect(browser.exitFullscreen).toHaveBeenCalledOnce();
});

it("leaves full screen when the page goes away", async () => {
  const browser = stubBrowser();
  const { result, unmount } = renderHook(() => useFullScreen<HTMLDivElement>());
  act(() => result.current.toggle());
  await browser.grant();
  expect(browser.exitFullscreen).not.toHaveBeenCalled();
  unmount();
  expect(browser.exitFullscreen).toHaveBeenCalledOnce();
});
