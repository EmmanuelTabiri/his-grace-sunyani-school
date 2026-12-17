import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StaffTools } from "@/components/portal/Classroom";

const mocks = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), single: vi.fn(), success: vi.fn(), error: vi.fn() }));
const own = { id: "own", author_id: "author", title: "School notice", body: "Original message", class_name: null, created_at: "2026-12-17T06:00:00Z" };
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => ({
  select: () => ({ order: async () => ({ data: table === "announcements" ? [own, { ...own, id: "other", author_id: "someone-else", title: "Another author's notice" }] : [] }) }),
  update: mocks.update,
}) } }));

function openEditor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><StaffTools userId="author" show="announcements" /></QueryClientProvider>);
}

describe("announcement author editing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const chain = { eq: mocks.eq, select: () => ({ single: mocks.single }) };
    mocks.update.mockReturnValue(chain);
    mocks.eq.mockReturnValue(chain);
    mocks.single.mockResolvedValue({ data: { id: "own" }, error: null });
  });
  afterEach(cleanup);

  it("offers editing only on the signed-in author's announcement", async () => {
    openEditor();
    const other = await screen.findByText("Another author's notice");
    expect(within(other.closest("li")!).queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
  });

  it("saves the author's title and message, scoped to their row", async () => {
    openEditor();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByRole("textbox", { name: "Title" }), { target: { value: "Updated title" } });
    fireEvent.change(dialog.getByRole("textbox", { name: "Message" }), { target: { value: "Updated message" } });
    fireEvent.click(dialog.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Announcement updated"));
    expect(mocks.update).toHaveBeenCalledWith({ title: "Updated title", body: "Updated message" });
    expect(mocks.eq).toHaveBeenCalledWith("id", "own");
    expect(mocks.eq).toHaveBeenCalledWith("author_id", "author");
  });

  it("does not save cancelled edits", async () => {
    openEditor();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("keeps the editor open and does not report success when access is denied", async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: "Access denied" } });
    openEditor();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.success).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});