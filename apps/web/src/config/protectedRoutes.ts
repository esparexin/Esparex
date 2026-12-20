import {
  type UserPage,
  isProtectedPath as isCanonicalProtectedPath,
  isProtectedUserPage as isCanonicalProtectedUserPage,
} from "@/lib/routeUtils";

export const isProtectedPath = (pathname: string): boolean => {
  return isCanonicalProtectedPath(pathname);
};

export const isProtectedUserPage = (page?: UserPage | string): boolean => {
  if (!page) return false;
  return isCanonicalProtectedUserPage(page as UserPage);
};
