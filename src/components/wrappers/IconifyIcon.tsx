"use client";

import { Icon, addCollection, type IconProps, type IconifyJSON } from "@iconify/react";

import subset from "@/assets/icons/iconify-subset.json";

// Register the bundled subset once; <Icon> then resolves names locally and never hits the network.
for (const collection of subset as unknown as IconifyJSON[]) addCollection(collection);

export default function IconifyIcon(props: IconProps) {
  return <Icon {...props} />;
}
