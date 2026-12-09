import { loginAction, registerAction } from "@/app/actions";

export const metadata = { title: "Connexion" };

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;

  return (
    <section className="mx-auto max-w-sm px-5 py-14">
      <div className="text-center">
        <span className="pill pill-gold">Adhésion</span>
        <h1 className="h-display mt-3 text-2xl">Entrer dans la <span className="h-serif">maison</span></h1>
        <p className="mt-2 text-[12px] text-white/40">Un compte est requis pour sceller. 600 € de crédit de démonstration à l'inscription.</p>
      </div>

      {erreur && (
        <p className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-center text-[11px]">
          {erreur === "identifiants" ? "Identifiants incorrects." : erreur === "existe" ? "Cet email est déjà utilisé." : erreur === "suspendu" ? "Compte suspendu par le bureau." : "Nom, email et mot de passe (8 caractères) requis."}
        </p>
      )}

      <form action={registerAction} className="card mt-5 space-y-2.5 p-5">
        <p className="label">Créer un compte</p>
        <input name="name" placeholder="Nom complet" autoComplete="name" />
        <input name="email" type="email" placeholder="vous@domaine.fr" autoComplete="email" />
        <input name="password" type="password" placeholder="Mot de passe (8+)" autoComplete="new-password" />
        <button className="btn w-full">Créer le compte</button>
      </form>

      <form action={loginAction} className="card mt-3 space-y-2.5 p-5">
        <p className="label">Déjà client</p>
        <input name="email" type="email" placeholder="vous@domaine.fr" autoComplete="email" />
        <input name="password" type="password" placeholder="Mot de passe" autoComplete="current-password" />
        <button className="btn btn-ghost w-full">Se connecter</button>
      </form>

      <p className="mt-4 text-center text-[10px] leading-relaxed text-white/30">
        Compte de démonstration : client@maison-rips.fr / demonstration
      </p>
    </section>
  );
}
