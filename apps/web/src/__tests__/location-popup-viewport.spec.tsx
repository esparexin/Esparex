// @vitest-environment jsdom
import { afterAll, beforeAll, afterEach, describe, it, expect, vi } from "vitest";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as locationService from "@/lib/location/locationService";
import { useUnifiedLocationDetection } from "@/hooks/useUnifiedLocationDetection";
import type { Location } from "@esparex/contracts";
import { LocationSelectorPanel } from "@/components/location/components/LocationSelectorPanel";
import { LocationResultsList } from "@/components/location/components/LocationResultsList";
import { clearRecentLocations, readRecentLocations, rememberLocation } from "@/context/hooks/locationStorage.helpers";
import { useLocationActionHandlers } from "@/context/hooks/useLocationActionHandlers";
import { useLocationNavigation } from "@/components/location/UseLocationNavigation";
import type { useLocationPicker } from "@/components/location/useLocationPicker";

vi.mock("@esparex/ui", () => ({
  cn: (...classes: unknown[]) => classes.filter(Boolean).join(" "),
  Input: React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>((props, ref) => <input ref={ref} {...props} />),
  Spinner: () => null, Search: () => null, Target: () => null, X: () => null,
  MapPin: () => null, Check: () => null, AlertCircle: () => null, RefreshCw: () => null,
  Button: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props} />,
}));
vi.mock("@/lib/api/client", () => ({ apiClient: { patch: vi.fn() } }));

beforeAll(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterAll(() => vi.unstubAllGlobals());

let root: Root | undefined;
let container: HTMLDivElement;
function mount(element: React.ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(element));
}
afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  container?.remove();
  vi.restoreAllMocks();
});
const selected: Location = {
  id: "507f1f77bcf86cd799439011", locationId: "507f1f77bcf86cd799439011",
  name: "Central", city: "Central", state: "State One", country: "India",
  display: "Central, District One, State One", level: "city",
  coordinates: { type: "Point", coordinates: [79.4, 16.5] }, isActive: true, isPopular: false,
};
const selectionState = { ...selected, source: "manual" as const, formattedAddress: selected.display };
const resultsProps = {
  query: "Central", showSkeleton: false, searchError: null, retryCount: 0,
  locations: [selected], selectedIndex: -1, onRetry: vi.fn(), onSelect: vi.fn(),
};
import { focusSheetInput } from "@/hooks/useVisualViewport";
import fs from "fs";
import path from "path";

describe("Location Popup Mobile Viewport & Focus Governance", () => {
  it("enforces safe focus and viewport padding invariants in LocationSelectorPanel", () => {
    const panelPath = path.resolve(__dirname, "../components/location/components/LocationSelectorPanel.tsx");
    const content = fs.readFileSync(panelPath, "utf-8");

    // 1. Must NOT have raw autoFocus on <Input> (prevents WebKit off-screen animation jump)
    expect(content).not.toMatch(/<Input[^>]*autoFocus/);

    // 2. Must assign id="location-selector-search-input" for controlled onOpenAutoFocus targeting
    expect(content).toContain('id="location-selector-search-input"');

    // 3. Must NOT have env(safe-area-inset-top) on bottom sheet header
    expect(content).not.toContain("env(safe-area-inset-top)");
  });

  it("focuses only the opening sheet input without scrolling or stealing fallback focus", () => {
    mount(<div><input role="combobox" /><section><input role="combobox" /></section></div>);
    const scope = container.querySelector("section")!;
    const input = scope.querySelector("input")!;
    const focus = vi.spyOn(input, "focus");
    scope.addEventListener("opening", focusSheetInput);
    const open = () => scope.dispatchEvent(new Event("opening", { cancelable: true }));
    expect(open()).toBe(false);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(input);
    input.disabled = true;
    expect(open()).toBe(true);
    expect(focus).toHaveBeenCalledTimes(1);
  });
});


describe("Location picker canonical selection", () => {
  it("highlights literal matches while preserving the full label and selected identity", () => {
    const area = { ...selected, display: "Old Guntur, Guntur, Andhra Pradesh" };
    const onSelect = vi.fn();
    mount(<LocationResultsList {...resultsProps} locations={[area]} query="GuNtUr" onSelect={onSelect} />);
    const option = container.querySelector<HTMLButtonElement>('[role="option"]')!;
    expect(option.textContent).toBe(area.display);
    expect(Array.from(option.querySelectorAll("strong"), node => node.textContent)).toEqual(["Guntur", "Guntur"]);
    act(() => option.click());
    expect(onSelect).toHaveBeenCalledWith(area);
  });

  it("does not interpret search punctuation as a regular expression", () => {
    mount(<LocationResultsList {...resultsProps} query="C.n" />);
    expect(container.querySelector("strong")).toBeNull();
  });

  it("retains five real choices by canonical identity and expires manual history", () => {
    clearRecentLocations();
    const now = Date.now();
    const place = (index: number) => ({ ...selected, locationId: selected.id.slice(0, -1) + index });
    for (let index = 0; index < 6; index++) rememberLocation(place(index), now);
    rememberLocation({ ...place(2), display: "Central, State Two" }, now);
    rememberLocation({ ...place(0), isActive: false }, now);
    const recent = readRecentLocations(now);
    expect(recent.map(item => item.locationId)).toEqual([2, 5, 4, 3, 1].map(index => place(index).locationId));
    expect(recent[0]?.display).toBe("Central, State Two");
    expect(readRecentLocations(now + 31 * 86400000)).toEqual([]);
    clearRecentLocations();
    expect(readRecentLocations(now)).toEqual([]);
  });

  it("offers no hardcoded city buttons before a search", () => {
    mount(<LocationResultsList {...resultsProps} query="" />);
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(0);
    expect(container.textContent).toContain("Search for your city");
  });

  it("displays the API label and distinguishes identically named cities by ID", () => {
    const other = { ...selected, id: "507f1f77bcf86cd799439012", locationId: "507f1f77bcf86cd799439012", state: "State Two", display: "Central, State Two" };
    mount(<LocationResultsList {...resultsProps} locations={[selected, other]} selectedLocation={selectionState} />);
    const options = container.querySelectorAll('[role="option"]');
    expect(options[0]?.textContent).toBe(selected.display);
    expect(options[0]?.getAttribute("aria-selected")).toBe("true");
    expect(options[1]?.getAttribute("aria-selected")).toBe("false");
    act(() => (options[1] as HTMLButtonElement).click());
    expect(resultsProps.onSelect).toHaveBeenLastCalledWith(other);
  });

  it("retains canonical display, identity, and coordinates when persisting a selection", () => {
    const dependencies: Parameters<typeof useLocationActionHandlers>[0] = {
      setLocation: vi.fn(), setStatus: vi.fn(), setDetectError: vi.fn(),
      persistPromptDismissed: vi.fn(), writeStoredLocation: vi.fn(), clearStoredLocation: vi.fn(),
      logAnalytics: vi.fn(), autoDetectedRef: { current: false },
    };
    function SelectionHarness() {
      const actions = useLocationActionHandlers(dependencies);
      return <button onClick={() => actions.setManualLocation(selected)}>Select</button>;
    }
    mount(<SelectionHarness />);
    act(() => container.querySelector("button")?.click());
    expect(dependencies.setLocation).toHaveBeenCalledWith(expect.objectContaining({
      display: selected.display, locationId: selected.locationId, coordinates: selected.coordinates,
    }));
    expect(dependencies.writeStoredLocation).toHaveBeenCalledWith(expect.objectContaining({ display: selected.display }));
  });

  it("discards a delayed GPS result once manual selection cancels detection", async () => {
    const onSuccess = vi.fn();
    const result = { location: { ...selectionState, source: "auto" as const }, source: "auto" as const };
    vi.spyOn(locationService, "detectPreciseLocationGenerator").mockImplementation(async function* () {
      yield "requesting_gps" as const;
      return result;
    });
    function DetectionHarness() {
      const { detect, cancel } = useUnifiedLocationDetection({ onSuccess });
      return <button onClick={() => {
        void detect();
        cancel();
      }}>Choose manually</button>;
    }
    mount(<DetectionHarness />);
    await act(async () => { container.querySelector("button")?.click(); });
    expect(locationService.detectPreciseLocationGenerator).toHaveBeenCalledOnce();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("offers GPS only when the manual search is empty, including during pending requests", () => {
    const panel = (query: string, isSearching: boolean, active = false) => (
      <LocationSelectorPanel active={active} selectedIndex={-1} isDetecting={false} handlePanelDetect={vi.fn()}
        query={query} setQuery={vi.fn()} isSearching={isSearching} handleClearQuery={vi.fn()}>
        <span>Results</span>
      </LocationSelectorPanel>
    );
    mount(panel("", false));
    expect(container.textContent).toContain("Use Current Location");
    for (const query of ["", "g", "guntur"]) {
      act(() => root?.render(panel(query, query === "guntur", true)));
      expect(container.textContent).not.toContain("Use Current Location");
    }
    act(() => root?.render(panel("", true, true)));
    expect(container.textContent).not.toContain("Use Current Location");
    act(() => root?.render(panel("", false)));
    expect(container.textContent).toContain("Use Current Location");
  });

  it("handles panel keyboard events once and names the search input", () => {
    const onKeyDown = vi.fn();
    mount(<LocationSelectorPanel selectedIndex={-1} isDetecting={false} handlePanelDetect={vi.fn()}
      query="" setQuery={vi.fn()} isSearching={false} handleClearQuery={vi.fn()} onKeyDown={onKeyDown}>
      <span>Results</span>
    </LocationSelectorPanel>);
    const input = container.querySelector("input");
    expect(input?.getAttribute("aria-label")).toBe("Search city, area or district");
    act(() => input?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("closes an empty picker with Escape and bounds keyboard selection to visible results", () => {
    const onClose = vi.fn();
    const handleSelect = vi.fn();
    const setSelectedIndex = vi.fn();
    const pickerState: ReturnType<typeof useLocationPicker> = {
      isPanel: true, isOpen: true, hasSelection: false, query: "", selectedIndex: 5,
      onClose, handleSelect, setSelectedIndex, location: selectionState,
      onLocationSelect: undefined, error: undefined, disabled: false, className: undefined,
      selectedLabel: "", setSelectedLabel: vi.fn(), setHasSelection: vi.fn(),
      setQuery: vi.fn(), setIsOpen: vi.fn(), inputRef: { current: null }, manuallyClearedRef: { current: false },
      searchApi: {
        suggestions: undefined, locations: [], setLocations: vi.fn(), isSearching: false, setIsSearching: vi.fn(),
        searchError: null, setSearchError: vi.fn(), showSkeleton: false, isDetecting: false,
        detectFeedback: null, setDetectFeedback: vi.fn(), successFeedback: null,
        retryCount: 0, handleRetry: vi.fn(), handleDetect: vi.fn(async () => undefined), clearSearchSession: vi.fn(),
      },
    };
    function NavigationHarness() {
      const { handleKeyDown } = useLocationNavigation(pickerState);
      return <input aria-label="Navigation test" onKeyDown={handleKeyDown} />;
    }
    mount(<NavigationHarness />);
    const pressKey = (key: string) => act(() => container.querySelector("input")?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true }),
    ));
    pressKey("Escape");
    expect(onClose).toHaveBeenCalledOnce();
    pickerState.query = "Central";
    pickerState.searchApi.locations = Array.from({ length: 9 }, () => selected);
    act(() => root?.render(<NavigationHarness />));
    pressKey("End");
    expect(setSelectedIndex).toHaveBeenLastCalledWith(5);
    pressKey("Enter");
    expect(handleSelect).toHaveBeenLastCalledWith(selected);
  });
});
