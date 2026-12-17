import { auth, signIn, signOut } from "@/auth";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.email?.toLowerCase() === "bartoszekyt79@gmail.com") redirect("/admin");
  return <main className="admin-page"><section className="admin-card">
    <a className="admin-back" href="/">← Wróć do CookForever</a>
    <div className="admin-logo">🔐</div><div className="admin-kicker">STREFA ZARZĄDZANIA</div>
    <h1>Logowanie administratora</h1>
    <p className="admin-description">Dostęp do panelu jest ograniczony do przypisanego konta Google.</p>
    <form action={async () => { "use server"; await signIn("google", { redirectTo: "/admin" }); }}>
      <button className="login-google" type="submit">Kontynuuj z Google</button>
    </form>
    {session && <form action={async () => { "use server"; await signOut({ redirectTo: "/logowanie" }); }}><button className="logout-google" type="submit">Wyloguj inne konto</button></form>}
    <p className="admin-footnote">Dozwolone konto: <b>bartoszekyt79@gmail.com</b></p>
  </section></main>;
}
