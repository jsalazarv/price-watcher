import { describe, it, expect } from "vitest";
import { createChatClient } from "../../src/llm/createChatClient.js";
import { ClaudeChatClient } from "../../src/llm/ClaudeChatClient.js";
import { OllamaChatClient } from "../../src/llm/OllamaChatClient.js";

describe("createChatClient", () => {
  it("devuelve un ClaudeChatClient cuando AI_PROVIDER es 'claude' o no está definido", () => {
    const client = createChatClient({ ANTHROPIC_API_KEY: "test-key" } as NodeJS.ProcessEnv);
    expect(client).toBeInstanceOf(ClaudeChatClient);
  });

  it("usa el proveedor claude cuando AI_PROVIDER llega vacío (secret no configurado)", () => {
    const client = createChatClient({ AI_PROVIDER: "", ANTHROPIC_API_KEY: "test-key" } as NodeJS.ProcessEnv);
    expect(client).toBeInstanceOf(ClaudeChatClient);
  });

  it("lanza un error descriptivo si falta ANTHROPIC_API_KEY con el proveedor claude", () => {
    expect(() => createChatClient({} as NodeJS.ProcessEnv)).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("devuelve un OllamaChatClient cuando AI_PROVIDER es 'ollama'", () => {
    const client = createChatClient({
      AI_PROVIDER: "ollama",
      OLLAMA_BASE_URL: "http://localhost:11434",
      OLLAMA_MODEL: "llama3",
    } as NodeJS.ProcessEnv);
    expect(client).toBeInstanceOf(OllamaChatClient);
  });

  it("lanza un error descriptivo si falta OLLAMA_BASE_URL con el proveedor ollama", () => {
    expect(() => createChatClient({ AI_PROVIDER: "ollama" } as NodeJS.ProcessEnv)).toThrow(/OLLAMA_BASE_URL/);
  });
});
