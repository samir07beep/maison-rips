export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-md px-5 py-11">
      <span className="pill pill-gold">Le bureau</span>
      <h1 className="h-display mt-3 text-2xl">Contact</h1>
      <p className="mt-2 text-[12.5px] text-white/45">Allocations, expéditions et authentification. Réponse sous un jour ouvré.</p>

      <form className="card mt-5 space-y-2.5 p-5">
        <div><p className="label mb-1.5">Nom</p><input name="name" placeholder="Nom" /></div>
        <div><p className="label mb-1.5">Email</p><input name="email" type="email" placeholder="vous@domaine.fr" /></div>
        <div>
          <p className="label mb-1.5">Sujet</p>
          <select name="subject">
            <option>Question d'allocation</option><option>Expédition</option>
            <option>Authentification</option><option>Rachat</option><option>Autre</option>
          </select>
        </div>
        <div><p className="label mb-1.5">Message</p><textarea name="message" rows={4} placeholder="Comment le bureau peut-il aider ?" /></div>
        <button className="btn w-full">Envoyer</button>
      </form>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="card p-4"><p className="label">Bureau</p><p className="mt-1 text-[12px]">bureau@maison-rips.fr</p></div>
        <div className="card p-4"><p className="label">Horaires</p><p className="mt-1 text-[12px]">Lun–Sam, 9h–18h</p></div>
      </div>
    </section>
  );
}
