// Outbound links. A value starting with "TBD" renders as "bientôt disponible", never as a link.
export default {
  nom: "Association des ingénieurs de l'ISAT",
  // true: only the holding page is built, at /; every other address leads to it. false: the full site.
  holding: true,
  // Where "Rejoindre" points (header button, floating bar).
  rejoindre: "/rejoindre/",
  // Sections with no data yet are hidden, not shown as "à venir" (F5). One switch per section: set it to true when
  // the section has its content and it comes back (its hero hub link and the section numbers follow).
  show: {
    profils: false, // Accueil: alumni profiles (portraits), each with the person's consent
    parcours: false, // Les ingénieurs ISAT: portraits and quote
    carrieres: false, // Les ingénieurs ISAT: sectors, employers, first job (a survey of alumni)
    actualites: false, // Accueil: the newsletter's articles, for the news block (F12) when it is built
  },
  liens: {
    linkedin: "https://www.linkedin.com/company/ingenieurs-isat/",
    helloasso: "TBD: page HelloAsso de l'association",
    brevo: "TBD: formulaire d'inscription Brevo",
    emploi: "mailto:emploi@isat-alumni.fr",
    contact: "mailto:contact@isat-alumni.fr",
  },
};
