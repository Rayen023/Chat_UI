import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { RelatedAppsPanel } from "../src/components/RelatedAppsPanel";

it("renders both related icons before opening without exposing collapsed links", () => {
  const html = renderToStaticMarkup(
    <RelatedAppsPanel currentApp="chatacadien" language="en" />,
  );

  expect(html).toContain('aria-expanded="false"');
  expect(html).toMatch(/<div inert=""[^>]*>.*<a /);
  expect(html.match(/<img /g)).toHaveLength(2);
});
