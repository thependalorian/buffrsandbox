/** A route is active when it is the link's own path or sits below it, never when it only shares a prefix: /nps is not /nps-roadmap. */
export function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
