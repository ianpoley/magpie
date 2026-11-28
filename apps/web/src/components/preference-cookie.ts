const ONE_YEAR_S = 31_536_000;

export function savePreferenceCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`;
}
