"use client";

import SimpleBar, { type Props } from "simplebar-react";

import type { ChildrenType } from "@/types/component-props";

export default function SimplebarReactClient({ children, ...options }: Props & ChildrenType) {
  return <SimpleBar {...options}>{children}</SimpleBar>;
}
