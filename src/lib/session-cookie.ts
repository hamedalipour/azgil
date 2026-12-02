import { cookies } from "next/headers";
import { CONFIG } from "./config-server.ts";

export const SESSION_COOKIE = "azgil_session";
export const CART_COOKIE_NAME = "azgil_cart";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: !CONFIG.isDev,
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: !CONFIG.isDev, path: "/", maxAge: 0 });
}

export async function readSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

export async function readCartId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(CART_COOKIE_NAME)?.value ?? null;
}

export async function clearCartCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(CART_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: !CONFIG.isDev, path: "/", maxAge: 0 });
}

export async function setCartCookie(cartId: string): Promise<void> {
  const jar = await cookies();
  jar.set(CART_COOKIE_NAME, cartId, {
    httpOnly: true,
    sameSite: "lax",
    secure: !CONFIG.isDev,
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}
