import { savePreferenceCookie } from "./preference-cookie";

export type PostLayout = "cards" | "rows";

export const LAYOUT_COOKIE = "magpie-layout";

export const parseLayout = (value: string | undefined): PostLayout => (value === "rows" ? "rows" : "cards");

export function saveLayout(layout: PostLayout) {
  savePreferenceCookie(LAYOUT_COOKIE, layout);
}
