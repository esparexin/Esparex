"use client";
import { type AdCardData } from "../shared";

/* -------------------------------------------------------------------------- */
/* Component                                                                   */
/* -------------------------------------------------------------------------- */
export interface AdCardMetaProps {
  ad: AdCardData;
  href?: string;
  className?: string;
  variant?: "default" | "dashboard" | "list";
}
