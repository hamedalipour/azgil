import type { Channel } from "../../otp-core.ts";

export type OtpMessage = {
  channel: Channel;
  destination: string;
  value: string;
  purpose: string;
  ttlSeconds: number;
};

export type SendResult = {
  delivered: boolean;
  driver: string;
  /** فقط در محیط توسعه برگردانده می‌شود تا تست بدون سرویس بیرونی ممکن باشد */
  devValue?: string;
};

export interface OtpDriver {
  readonly id: string;
  send(message: OtpMessage): Promise<SendResult>;
}

export class ChannelUnavailableError extends Error {
  readonly channel: Channel;
  constructor(channel: Channel) {
    super(`no driver configured for channel ${channel}`);
    this.name = "ChannelUnavailableError";
    this.channel = channel;
  }
}
