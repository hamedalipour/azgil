import type { Channel } from "../otp-core.ts";
import { emailDriver } from "./drivers/email.ts";
import { consoleDriver } from "./drivers/console.ts";
import { ChannelUnavailableError } from "./drivers/types.ts";
import type { OtpDriver, OtpMessage, SendResult } from "./drivers/types.ts";

/** انتخاب درایور بر اساس کانال: افزودن پیامک فقط یک شرط تازه در همین تابع است */
export function driverFor(channel: Channel): OtpDriver {
  if (channel === "email") return emailDriver();
  throw new ChannelUnavailableError(channel);
}

export function availableChannels(): Channel[] {
  return ["email"];
}

export async function sendCode(message: OtpMessage): Promise<SendResult> {
  return driverFor(message.channel).send(message);
}

export { ChannelUnavailableError, consoleDriver };
export type { OtpDriver, OtpMessage, SendResult };
