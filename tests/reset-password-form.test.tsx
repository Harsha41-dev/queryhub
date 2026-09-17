import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("reveals fields independently and validates before submitting", async () => {
  const send = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ ok: true, data: { reset: true } }),
  });
  vi.stubGlobal("fetch", send);
  render(<ResetPasswordForm token={"t".repeat(43)} />);
  const first = screen.getByLabelText("New password");
  const second = screen.getByLabelText("Confirm new password");
  const submit = screen.getByRole("button", { name: "Update password" });
  fireEvent.click(screen.getByRole("button", { name: "Show new password" }));
  expect(first).toHaveAttribute("type", "text");
  expect(second).toHaveAttribute("type", "password");
  fireEvent.input(first, { target: { value: "lowercase" } });
  fireEvent.input(second, { target: { value: "Different123" } });
  fireEvent.click(submit);
  expect(screen.getByText(/Add an uppercase letter/)).toBeVisible();
  expect(screen.getByText("Passwords do not match")).toBeVisible();
  expect(send).not.toHaveBeenCalled();
  fireEvent.input(first, { target: { value: "Different123" } });
  fireEvent.click(submit);
  expect(await screen.findByText("Password updated")).toBeVisible();
  expect(send).toHaveBeenCalledOnce();
});

it("offers a new link when the token is missing", () => {
  render(<ResetPasswordForm token="" />);
  expect(
    screen.getByRole("link", { name: "Request a new link" }),
  ).toHaveAttribute("href", "/forgot-password");
});
