import type { Response } from "express";
import type { CookieDef } from "../auth/sessions";

/**
 * Applies a framework-agnostic CookieDef to an Express response.
 * maxAge: 0 (or a past expires) clears the cookie.
 */
export function applyCookieDef(res: Response, def: CookieDef) {
  if (def.maxAge === 0) {
    res.clearCookie(def.name, { path: def.path });
  } else {
    res.cookie(def.name, def.value, {
      httpOnly: def.httpOnly,
      path: def.path,
      sameSite: def.sameSite,
      secure: def.secure,
      expires: def.expires,
    });
  }
}
