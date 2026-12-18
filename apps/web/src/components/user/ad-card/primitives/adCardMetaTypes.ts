"use client";
import { type AdCardData } from "../shared";

/* -------------------------------------------------------------------------- */
/* Component                                                                   */
/* -------------------------------------------------------------------------- */
export interface AdCardMetaProps {
  ad: AdCardData;
  href?: string;
  onClick?: () => void;
  className?: string;
  variant?: "default" | "dashboard" | "list";
}
