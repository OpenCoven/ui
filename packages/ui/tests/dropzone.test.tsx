import { fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";

import { Dropzone, UploadPanel, type UploadPanelFile } from "../src";

const file = (name: string) => new File(["x"], name, { type: "text/plain" });
const zone = () =>
  document.querySelector<HTMLLabelElement>('[data-slot="dropzone"]')!;
const filledCells = () =>
  document.querySelectorAll('[data-slot="dropzone-cells"] [data-filled]')
    .length;

describe("dropzone", () => {
  it("is a labelled file input the keyboard can reach", async () => {
    const { container } = render(
      <Dropzone label="Drop files" caption="or click" onFiles={() => {}} />,
    );
    const input = screen.getByLabelText("Drop files");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("tabindex", "0");
    expect(zone()).toHaveTextContent("or click");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("hands over chosen files and lets the same one be chosen again", () => {
    const onFiles = vi.fn();
    render(<Dropzone label="Drop files" multiple onFiles={onFiles} />);
    const input = screen.getByLabelText<HTMLInputElement>("Drop files");
    const chosen = [file("a.txt"), file("b.txt")];
    fireEvent.change(input, { target: { files: chosen } });
    expect(onFiles).toHaveBeenCalledWith(chosen);
    expect(input.value).toBe("");
  });

  it("shows it is being dragged over, and takes what is dropped", () => {
    const onFiles = vi.fn();
    render(<Dropzone label="Drop files" multiple onFiles={onFiles} />);
    fireEvent.dragEnter(zone());
    // Moving onto a child must not end the drag.
    fireEvent.dragEnter(zone());
    fireEvent.dragLeave(zone());
    expect(zone()).toHaveAttribute("data-dragging");
    fireEvent.dragLeave(zone());
    expect(zone()).not.toHaveAttribute("data-dragging");

    fireEvent.dragEnter(zone());
    const dropped = [file("a.txt"), file("b.txt")];
    const event = fireEvent.drop(zone(), { dataTransfer: { files: dropped } });
    // The browser is stopped from opening the file itself.
    expect(event).toBe(false);
    expect(onFiles).toHaveBeenCalledWith(dropped);
    expect(zone()).not.toHaveAttribute("data-dragging");
  });

  it("takes one file unless several are allowed, and none when disabled", () => {
    const onFiles = vi.fn();
    const { rerender } = render(<Dropzone label="Drop" onFiles={onFiles} />);
    fireEvent.drop(zone(), {
      dataTransfer: { files: [file("a.txt"), file("b.txt")] },
    });
    expect(onFiles.mock.calls[0]![0]).toHaveLength(1);

    rerender(<Dropzone label="Drop" disabled onFiles={onFiles} />);
    fireEvent.dragEnter(zone());
    fireEvent.drop(zone(), { dataTransfer: { files: [file("c.txt")] } });
    expect(onFiles).toHaveBeenCalledOnce();
    expect(zone()).not.toHaveAttribute("data-dragging");
    expect(screen.getByLabelText("Drop")).toBeDisabled();
  });

  it("fills its cells with progress and hides them without it", () => {
    const { rerender } = render(<Dropzone label="Drop" onFiles={() => {}} />);
    expect(document.querySelector('[data-slot="dropzone-cells"]')).toBeNull();
    rerender(<Dropzone label="Drop" progress={0.42} onFiles={() => {}} />);
    expect(filledCells()).toBe(4);
    rerender(<Dropzone label="Drop" progress={7} onFiles={() => {}} />);
    expect(filledCells()).toBe(10);
    rerender(
      <Dropzone label="Drop" progress={Number.NaN} onFiles={() => {}} />,
    );
    expect(filledCells()).toBe(0);
  });
});

const files: UploadPanelFile[] = [
  {
    id: "report",
    name: "October report.pdf",
    evidence: [{ label: "size", value: "1.8 MB" }],
    state: "running",
    status: "40% · uploading",
    progress: 40,
  },
  { id: "draft", name: "Draft.docx", state: "stored", status: "Stored" },
  {
    id: "footage",
    name: "footage.mov",
    state: "refused",
    status: "Refused · over 50 MB",
  },
];

describe("upload panel", () => {
  it("starts with a headline and no list or footer", async () => {
    const { container } = render(
      <UploadPanel
        title="Upload files"
        constraints="≤ 50 MB each"
        headline="Drop your files here"
        files={[]}
        onFiles={() => {}}
        onClearFinished={() => {}}
        summary="0 files"
      />,
    );
    expect(
      screen.getByRole("region", { name: "Upload files" }),
    ).toHaveTextContent("≤ 50 MB each");
    expect(screen.getByText("Drop your files here")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(screen.queryByRole("list", { name: "Files" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear finished" })).toBeNull();
    expect(filledCells()).toBe(0);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("lists each file with its evidence, state and progress", async () => {
    const { container } = render(
      <UploadPanel
        title="Upload files"
        headline="Uploading 1 of 3"
        files={files}
        onFiles={() => {}}
        summary="3 files · 74 MB total"
      />,
    );
    const rows = within(
      screen.getByRole("list", { name: "Files" }),
    ).getAllByRole("listitem");
    expect(rows.map((row) => row.getAttribute("data-state"))).toEqual([
      "running",
      "stored",
      "refused",
    ]);
    expect(rows[0]).toHaveTextContent("size1.8 MB");
    expect(
      within(rows[0]!).getByRole("progressbar", {
        name: "Uploading October report.pdf",
      }),
    ).toHaveAttribute("aria-valuenow", "40");
    expect(within(rows[1]!).queryByRole("progressbar")).toBeNull();
    expect(rows[2]).toHaveTextContent("Refused · over 50 MB");
    expect(screen.getByText("3 files · 74 MB total")).toBeInTheDocument();
    // One running at 40% and one stored; the refused file is not counted.
    expect(filledCells()).toBe(7);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("removes a file, clears finished ones, and passes chosen files on", () => {
    const onRemove = vi.fn();
    const onClearFinished = vi.fn();
    const onFiles = vi.fn();
    const { rerender } = render(
      <UploadPanel
        title="Upload files"
        headline="Uploading"
        files={files}
        onFiles={onFiles}
        onRemove={onRemove}
        onClearFinished={onClearFinished}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove Draft.docx" }));
    expect(onRemove).toHaveBeenCalledWith("draft");
    fireEvent.click(screen.getByRole("button", { name: "Clear finished" }));
    expect(onClearFinished).toHaveBeenCalledOnce();

    const chosen = [file("a.txt")];
    fireEvent.change(screen.getByLabelText("Choose files"), {
      target: { files: chosen },
    });
    expect(onFiles).toHaveBeenCalledWith(chosen);

    rerender(
      <UploadPanel
        title="Upload files"
        headline="Uploading"
        files={files.slice(0, 1)}
        onFiles={onFiles}
        onClearFinished={onClearFinished}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Clear finished" }),
    ).toBeDisabled();
  });
});
