import { describe, it, expect, vi, afterEach } from "vitest";
import { TelegramNotifier } from "../../src/notify/TelegramNotifier.js";

afterEach(() => vi.restoreAllMocks());

it("sendSilent llama a la API de Telegram con disable_notification true", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
  await new TelegramNotifier("token", "chat-1").sendSilent("hola");
  const [url, init] = fetchMock.mock.calls[0];
  expect(String(url)).toContain("bottoken/sendMessage");
  expect(JSON.parse(init!.body as string)).toMatchObject({ chat_id: "chat-1", text: "hola", disable_notification: true });
});

it("sendUrgent llama a la API de Telegram con disable_notification false", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
  await new TelegramNotifier("token", "chat-1").sendUrgent("urgente");
  const [, init] = fetchMock.mock.calls[0];
  expect(JSON.parse(init!.body as string)).toMatchObject({ disable_notification: false });
});

it("lanza un error descriptivo si la API responde con error", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("bad request", { status: 400 }));
  await expect(new TelegramNotifier("token", "chat-1").sendSilent("hola")).rejects.toThrow();
});
