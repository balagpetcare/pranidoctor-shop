"use client";

export function toggleDocumentAttribute(attribute: string, value: string, remove?: boolean): void {
  const element = document.documentElement;
  if (remove && element.getAttribute(attribute)) element.removeAttribute(attribute);
  else element.setAttribute(attribute, value);
}
