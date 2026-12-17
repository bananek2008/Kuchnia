import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";

export default function AdminPage() {
  return <main className="admin-page">
    <div className="admin-card">
      <Link href="/" className="admin-back"><ArrowLeft size={16}/> Wróć do CookForever</Link>
      <div className="admin-logo"><LockKeyhole size={25}/></div>
      <div className="admin-kicker">STREFA ZARZĄDZANIA</div>
      <h1>Panel administratora</h1>
      <p className="admin-description">Zarządzaj przepisami, kategoriami i zawartością CookForever w jednym miejscu.</p>
      <div className="admin-notice"><ShieldCheck size={19}/><span><b>Bezpieczne logowanie</b><br/>Panel zostanie aktywowany po skonfigurowaniu Supabase Auth i przypisaniu roli administratora do zweryfikowanego konta.</span></div>
      <p className="admin-footnote">Dozwolony adres głównego administratora: <b>bartoszekyt79@gmail.com</b>. Samo podanie adresu nie daje dostępu do panelu.</p>
    </div>
  </main>;
}
