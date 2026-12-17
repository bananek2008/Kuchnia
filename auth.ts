import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const ADMIN_EMAIL = "bartoszekyt79@gmail.com";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/logowanie" },
  callbacks: {
    async signIn({ user, profile }) {
      return user.email?.toLowerCase() === ADMIN_EMAIL &&
        (profile as { email_verified?: boolean } | undefined)?.email_verified === true;
    },
    async jwt({ token, user }) {
      if (user?.email) token.email = user.email.toLowerCase();
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.email === "string") session.user.email = token.email;
      return session;
    },
    authorized({ auth: session, request }) {
      if (request.nextUrl.pathname.startsWith("/admin")) {
        return session?.user?.email?.toLowerCase() === ADMIN_EMAIL;
      }
      return true;
    },
  },
});
