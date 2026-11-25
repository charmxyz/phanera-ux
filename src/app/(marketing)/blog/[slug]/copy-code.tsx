"use client";

import { useEffect } from "react";

/** Adds a "Copy" button to every code block (the templates) in the rendered post. */
export function CopyCodeButtons({ containerId }: { containerId: string }) {
  useEffect(() => {
    const container = document.getElementById(containerId);
    if (!container) return;
    const added: HTMLButtonElement[] = [];
    for (const pre of container.querySelectorAll("pre")) {
      if (pre.querySelector(".copy-code")) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-code";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy to clipboard");
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector("code")?.textContent ?? pre.textContent ?? "");
          button.textContent = "Copied";
        } catch {
          button.textContent = "Select and copy";
        }
        setTimeout(() => (button.textContent = "Copy"), 2000);
      });
      pre.appendChild(button);
      added.push(button);
    }
    return () => added.forEach((b) => b.remove());
  }, [containerId]);
  return null;
}
