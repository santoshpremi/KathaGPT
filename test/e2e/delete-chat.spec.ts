import { test, expect } from "./fixtures";
import { createChatWithMessage, ORG_ID, API } from "./helpers";

test("deleting active chat does not show NOT_FOUND error toast", async ({
  page,
  request,
}) => {
  const chatId = `chat_delete_${Date.now()}`;
  const chatName = `Delete me E2E ${chatId}`;
  await createChatWithMessage(request, {
    id: chatId,
    name: chatName,
    content: chatName,
  });

  const trpcToasts: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") trpcToasts.push(msg.text());
  });

  await page.goto(`/${ORG_ID}/chats/${chatId}`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.getByTestId("sidebar")).toBeVisible({ timeout: 30_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("sidebar")).toBeVisible({ timeout: 30_000 });

  const chatRow = page
    .locator("#sidebar")
    .locator("li")
    .filter({ hasText: chatName });
  await expect(chatRow).toBeVisible({ timeout: 15_000 });

  const deleteItem = page.getByRole("menuitem", { name: /delete/i });
  const confirm = page.getByRole("button", { name: /sure|confirm|delete/i });
  // The menu item can be replaced while Playwright waits for it to be stable.
  await expect(async () => {
    if (await confirm.isVisible()) return;
    await chatRow.hover();
    await chatRow.locator("button").last().click({ force: true });
    await deleteItem.dispatchEvent("click");
    await expect(confirm).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await confirm.click();

  await expect(page.getByText("Chat deleted")).toBeVisible({ timeout: 10_000 });
  await expect(page.locator("body")).not.toContainText(
    "trpcErrorCodes.NOT_FOUND",
    { timeout: 5_000 },
  );
  await expect(page.getByTestId("chat-input")).toBeVisible({ timeout: 15_000 });

  await request.delete(`${API}/chats/${chatId}`);
});
