import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { homeCopy } from "../../lib/content/home-copy";
import { SocialProfilesStrip } from "./social-profiles-strip";

test("extends the gray background to the page edges with space inside and outside the strip", () => {
  const section = renderToStaticMarkup(<SocialProfilesStrip />).match(/<section[^>]*>/)?.[0];
  expect(section).toContain("bg-home-bg");
  expect(section).toContain("shadow-[0_0_0_100vmax_var(--color-home-bg)]");
  expect(section).toContain("[clip-path:inset(0_-100vmax)]");
  expect(section).toContain("my-5 min-[761px]:my-7");
  expect(section).toContain("py-5 min-[761px]:py-7");
});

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
