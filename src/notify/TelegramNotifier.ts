export class TelegramNotifier {
  constructor(
    private readonly botToken: string,
    private readonly chatId: string
  ) {}

  async sendSilent(text: string): Promise<void> {
    return this.send(text, true);
  }

  async sendUrgent(text: string): Promise<void> {
    return this.send(text, false);
  }

  private async send(text: string, disableNotification: boolean): Promise<void> {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: this.chatId,
        text,
        disable_notification: disableNotification,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Telegram API error: ${response.status} - ${body}`);
    }
  }
}
