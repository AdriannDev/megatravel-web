import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { homeCopy } from "../../lib/content/home-copy";
import { SocialProfilesStrip } from "./social-profiles-strip";

test("links the five footer profiles in order with accessible names and safe new tabs", () => {
  const html = renderToStaticMarkup(<SocialProfilesStrip />);
  expect(html).toMatch(/<section[^>]*print:hidden/);
  const links = html.match(/<a\b[^>]*>.*?<\/a>/g) ?? [];
  expect(links).toHaveLength(5);
  for (const [index, [, label, href]] of homeCopy.footer.social.entries()) {
    const link = links[index];
    expect(link).toContain(`href="${href.replaceAll("&", "&amp;")}"`);
    expect(link).toContain(`title="${label}"`);
    expect(link).toContain(`aria-label="${label} de Mega Travel Perú, abre otra pestaña"`);
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('<svg aria-hidden="true"');
    expect(link.replace(/<[^>]+>/g, "")).toBe("");
  }
});
