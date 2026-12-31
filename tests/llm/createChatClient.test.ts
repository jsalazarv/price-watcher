import { describe, it, expect } from "vitest";
import { createChatClient } from "../../src/llm/createChatClient.js";
import { ClaudeChatClient } from "../../src/llm/ClaudeChatClient.js";

describe("createChatClient", () => {
  it("devuelve un ClaudeChatClient cuando AI_PROVIDER es 'claude' o no está definido", () => {
    const client = createChatClient({ ANTHROPIC_API_KEY: "test-key" } as NodeJS.ProcessEnv);
    expect(client).toBeInstanceOf(ClaudeChatClient);
  });

  it("lanza un error descriptivo si falta ANTHROPIC_API_KEY con el proveedor claude", () => {
    expect(() => createChatClient({} as NodeJS.ProcessEnv)).toThrow(/ANTHROPIC_API_KEY/);
  });
});
