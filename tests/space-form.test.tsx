import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SpaceList } from "@/components/spaces/space-list";
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

it("shows the remaining trimmed length and enables creation at 20 characters", async () => {
  const send = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: { slug: "ai-builders" } }),
    });
  vi.stubGlobal("fetch", send);
  try {
    render(<SpaceList initialSpaces={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Create Space" }));
    const dialog = within(screen.getByRole("dialog"));
    const submit = dialog.getByRole("button", { name: "Create Space" });
    const description = dialog.getByRole("textbox", { name: "Description" });
    fireEvent.change(dialog.getByRole("textbox", { name: "Name" }), {
      target: { value: "AI builders" },
    });
    fireEvent.change(description, {
      target: { value: "Community for AI    " },
    });
    expect(dialog.getByText("Add 4 more characters")).toBeVisible();
    expect(submit).toBeDisabled();
    fireEvent.change(description, { target: { value: "a".repeat(1001) } });
    expect(submit).toBeDisabled();
    fireEvent.change(description, {
      target: { value: "Community for AI dev" },
    });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/spaces/ai-builders"),
    );
    expect(send).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
