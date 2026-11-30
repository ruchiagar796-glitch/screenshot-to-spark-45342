import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    ["/explore", "/explore"],
    ["/about", "/about"],
    ["/contact", "/contact"],
    ["/login", "/login"],
    ["/register", "/register"],
    ["/my-events", "/my-events"],
    ["/events/future-forward-summit", "/events/$eventId"],
    ["/admin", "/admin"],
    ["/admin/events/new", "/admin/events/new"],
    ["/admin/events/event-123/edit", "/admin/events/$eventId/edit"],
  ])("matches %s to a registered page", (pathname, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(pathname);

    expect(matches.at(-1)?.routeId).toBe(routeId);
  });
});
