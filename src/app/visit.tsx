"use client";

import { useEffect } from "react";
import { track } from "./track";

export function Visit() {
  useEffect(() => track("visit"), []);
  return null;
}
