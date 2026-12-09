import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

const TABS = [
  ["/admin", "Console"], ["/admin/catalogue", "Catalogue"], ["/admin/utilisateurs", "Clients"],
  ["/admin/commandes", "Commandes"], ["/admin/marche", "Marché"], ["/admin/reglages", "Réglages"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  if (user.role !== "ADMIN") {
    return (
      <section className="mx-auto max-w-md px-5 py-16 text-center">
        <span className="pill pill-gold">Personnel</span>
        <h1 className="h-display mt-3 text-2xl">Accès refusé</h1>
        <p className="mt-2 text-[12px] text-white/40">admin@maison-rips.fr / maison-rips</p>
        <Link href="/connexion" className="btn mt-4">Changer de compte</Link>
      </section>
    );
  }
  return (
    <>
      <nav className="sticky top-16 z-30 border-b border-white/10 bg-bg/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-5 py-2.5">
          {TABS.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-full border border-white/15 px-3 py-1.5 text-[8.5px] font-semibold uppercase tracking-[.18em] text-white/45 transition hover:border-gold/40 hover:text-gold">
              {label}
            </Link>
          ))}
        </div>
      </nav>
      {children}
    </>
  );
}
