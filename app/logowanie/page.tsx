"use client";
import Link from "next/link";
import {useState} from "react";
import {authClient} from "@/lib/auth-client";
import SiteBrand from "@/components/SiteBrand";
export default function LoginPage(){
 const[email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setError("");setBusy(true);const r=await authClient.signIn.email({email:email.trim(),password,callbackURL:"/"});setBusy(false);if(r.error){setError(r.error.message||"Nie udało się zalogować.");return;}window.location.href=email.trim().toLowerCase()==="bartoszekyt79@gmail.com"?"/admin":"/";}
 return <main className="admin-page"><section className="admin-card"><SiteBrand href="/" size="large"/><Link className="admin-back" href="/">← Wróć do CookForever</Link><div className="admin-logo">↗</div><div className="admin-kicker">TWOJE KONTO</div><h1>Witaj ponownie</h1><p className="admin-description">Zaloguj się do swojego konta CookForever.</p><form className="admin-form" onSubmit={submit}><label>Adres e-mail<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Hasło<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="admin-error">{error}</p>}<button className="login-google" disabled={busy}>{busy?"Logowanie…":"Zaloguj się"}</button></form><p className="admin-footnote">Nie masz jeszcze konta? <Link href="/rejestracja"><b>Utwórz konto</b></Link></p></section></main>;
}