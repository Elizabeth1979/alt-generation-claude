import { act, fireEvent } from "@testing-library/react";
import React from "react";
import { hydrateRoot, type Root } from "react-dom/client";

import { ThemeProvider } from "../app/components/theme-provider";
import { Navigation } from "../app/components/ui/navigation";

const { renderToString } = jest.requireActual<typeof import("react-dom/server")>(
  "react-dom/server.node"
);

const STORAGE_KEY = "test-theme";

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey={STORAGE_KEY}>
      <Navigation />
    </ThemeProvider>
  );
}

function serverMarkup() {
  window.localStorage.clear();
  return renderToString(<App />);
}

function mockSystemTheme(initiallyDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mediaQuery = {
    matches: initiallyDark,
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: jest.fn(
      (_event: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.add(listener);
      }
    ),
    removeEventListener: jest.fn(
      (_event: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.delete(listener);
      }
    ),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: jest.fn(),
  };
  window.matchMedia = jest.fn().mockReturnValue(mediaQuery);

  return {
    setDark(isDark: boolean) {
      mediaQuery.matches = isDark;
      const event = { matches: isDark, media: mediaQuery.media } as MediaQueryListEvent;
      listeners.forEach((listener) => listener(event));
    },
  };
}

async function hydrateWithStoredValue(value: string | null) {
  const container = document.createElement("div");
  container.innerHTML = serverMarkup();
  document.body.appendChild(container);

  if (value !== null) window.localStorage.setItem(STORAGE_KEY, value);

  let root: Root;
  await act(async () => {
    root = hydrateRoot(container, <App />);
  });

  return { container, root: root! };
}

describe("ThemeProvider and Navigation hydration", () => {
  let consoleError: jest.SpyInstance;
  const roots: Root[] = [];

  beforeEach(() => {
    mockSystemTheme(false);
    document.documentElement.classList.remove("light", "dark");
    window.localStorage.clear();
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    for (const root of roots.splice(0)) {
      act(() => root.unmount());
    }
    document.body.innerHTML = "";
    window.localStorage.clear();
    consoleError.mockRestore();
  });

  it.each([
    ["dark", "dark", "Switch to light theme"],
    ["light", "light", "Switch to dark theme"],
    ["system", "light", "Switch to dark theme"],
  ])(
    "hydrates a stored %s theme without errors",
    async (storedTheme, appliedTheme, toggleName) => {
      const { container, root } = await hydrateWithStoredValue(storedTheme);
      roots.push(root);

      expect(document.documentElement.classList.contains(appliedTheme)).toBe(true);
      expect(
        container.querySelector(`button[aria-label="${toggleName}"]`)
      ).not.toBeNull();
      expect(consoleError).not.toHaveBeenCalled();
    }
  );

  it.each([
    [false, "light", "dark", "moon"],
    [true, "dark", "light", "sun"],
  ])(
    "resolves a stored system theme when the dark preference is %s",
    async (isDark, currentTheme, nextTheme, icon) => {
      mockSystemTheme(isDark);
      const { container, root } = await hydrateWithStoredValue("system");
      roots.push(root);

      const toggle = container.querySelector(
        `button[aria-label="Switch to ${nextTheme} theme"]`
      ) as HTMLButtonElement;
      expect(document.documentElement.classList.contains(currentTheme)).toBe(true);
      expect(toggle).not.toBeNull();
      expect(toggle.querySelector(`.lucide-${icon}`)).not.toBeNull();

      fireEvent.click(toggle);

      expect(document.documentElement.classList.contains(nextTheme)).toBe(true);
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe(nextTheme);
    }
  );

  it("updates the resolved system theme when the media-query preference changes", async () => {
    const systemTheme = mockSystemTheme(false);
    const { container, root } = await hydrateWithStoredValue("system");
    roots.push(root);

    expect(
      container.querySelector('button[aria-label="Switch to dark theme"] .lucide-moon')
    ).not.toBeNull();

    act(() => systemTheme.setDark(true));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(
      container.querySelector('button[aria-label="Switch to light theme"] .lucide-sun')
    ).not.toBeNull();

    act(() => systemTheme.setDark(false));

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(
      container.querySelector('button[aria-label="Switch to dark theme"] .lucide-moon')
    ).not.toBeNull();
  });

  it("falls back to the default theme for an invalid stored value", async () => {
    const { container, root } = await hydrateWithStoredValue("sepia");
    roots.push(root);

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("sepia")).toBe(false);
    expect(
      container.querySelector('button[aria-label="Switch to dark theme"]')
    ).not.toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("falls back without hydration errors when localStorage cannot be read", async () => {
    const container = document.createElement("div");
    container.innerHTML = serverMarkup();
    document.body.appendChild(container);
    const getItem = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new DOMException("Access denied", "SecurityError");
      });

    let root: Root;
    try {
      await act(async () => {
        root = hydrateRoot(container, <App />);
      });
      roots.push(root!);
    } finally {
      getItem.mockRestore();
    }

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(
      container.querySelector('button[aria-label="Switch to dark theme"]')
    ).not.toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("still changes themes when localStorage cannot be written", async () => {
    const { container, root } = await hydrateWithStoredValue("light");
    roots.push(root);
    const setItem = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Access denied", "SecurityError");
      });

    try {
      fireEvent.click(
        container.querySelector(
          'button[aria-label="Switch to dark theme"]'
        ) as HTMLButtonElement
      );
    } finally {
      setItem.mockRestore();
    }

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
