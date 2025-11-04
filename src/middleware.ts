import { withAuth } from "next-auth/middleware";

export default withAuth({
  callbacks: {
    authorized: ({ token, req }) => {
      const url = req.nextUrl.pathname;

      if (url.startsWith("/api/admin")) {
        return token?.role === "ADMIN";
      }
      if (url.startsWith("/api/users")) {
        return !!token;
      }
      return true;
    },
  },
});

export const config = {
  matcher: ["/api/admin/:path*", "/api/users/:path*"],
};