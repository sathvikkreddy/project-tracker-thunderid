import { createRouteMatcher, thunderIDProxy } from "@thunderid/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/issues(.*)",
  "/api/projects(.*)",
  "/api/ai(.*)"
]);

export default thunderIDProxy(async (thunderid, request) => {
  if (isProtectedRoute(request)) {
    await thunderid.protectRoute();
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
