/**
 * DRAFT legal text for Covered, written as a starting point and NOT legal
 * advice. Have a lawyer review it before launch. The operator details below
 * were filled in on 11 December 2026; version 1.1 (29 December 2026) added
 * helper requests, annual leave and calendar files. The outside services come from
 * ./subprocessors.ts, so keep that list true.
 */
import type { Locale } from './subprocessors'

/** Who runs the site, as named in both pages. */
export const OPERATOR = { name: 'Hannah Redmond', email: 'contact@hannahredmond.co.uk' } as const

export interface Section {
  heading: string
  paragraphs?: string[]
  list?: string[]
  /** Render the outside-services table here (privacy only). */
  services?: boolean
}

export interface LegalDoc {
  title: string
  description: string
  intro: string
  updated: string
  sections: Section[]
}

const privacy: Record<Locale, LegalDoc> = {
  en: {
    title: 'Privacy policy',
    description: 'What Covered keeps about you and your children, where it lives, which services see it, and how to have it changed or deleted.',
    intro: 'Covered is a holiday-cover planner for parents and carers. It is built to need as little of your data as possible: you can plan without an account, and your plan stays in your own browser unless you choose to share it or save it to an account.',
    updated: 'Effective {date} · version {version}',
    sections: [
      { heading: 'Who runs Covered', paragraphs: ['Covered is run by Hannah Redmond. For anything about your data, email contact@hannahredmond.co.uk.'] },
      {
        heading: 'What we keep, and where',
        list: [
          'Your plan, on your device: plan name, dates, the hours you need covered, each child’s first name (and age if you add it), activities, bookings and prices, and, if you add them, the names of parents and the days of annual leave they can use. It is kept in your browser’s storage and never leaves your device unless you share it or sign in.',
          'Your settings, on your device: theme, language, which children are shown, and whether you have answered the age question for accounts. We never keep the year you enter.',
          'Shared links: when you share a plan, your browser encrypts it and we store only the encrypted copy. The key is in the link itself and never reaches us, so we cannot read it. A link is deleted after about 13 months without being opened.',
          'Requests to helpers: when you ask someone to cover a time, your browser encrypts your name, theirs, the children’s names, the times and your note, and their answer is encrypted too. The key is in the link, so we cannot read either. Both are deleted when you cancel or remove the request, or otherwise about two weeks after the last date asked about (at least 30 days, at most about 13 months, after you sent it).',
          'Calendar files: made on your device when you download them. Once you add one to a calendar, that calendar’s own privacy policy applies.',
          'Accounts (optional): if you sign in, we keep your email address, an account ID, and the plans you save to your account, until you delete them, close your account in Settings, or ask us to close it.',
        ],
      },
      { heading: 'Children’s information', paragraphs: ['Plans can hold your children’s first names and ages, entered by you. Only add what you need to plan. Covered is not meant for children to use, and accounts are for people aged 18 or over.'] },
      { heading: 'Why we use it', paragraphs: ['We use your data only to run the planner you asked for: to show and save your plan, to share it with the people you choose, and to keep your account working. The legal basis is providing the service you request (contract) and, for keeping the service secure, our legitimate interests. We do not sell your data, show ads, or use analytics or tracking.'] },
      { heading: 'Services that see your data', paragraphs: ['These outside services process data for us. Each has its own privacy policy.'], services: true },
      { heading: 'Cookies and storage', paragraphs: ['Covered sets no advertising or analytics cookies. It uses your browser’s storage to keep your plan and settings, and, if you sign in, Auth0 stores what it needs to keep you signed in. All of this is needed for the planner to work, so there is nothing to opt in to. The coffee link in the footer simply opens Buy Me a Coffee’s own site.'] },
      { heading: 'How long we keep it', list: ['Plans and settings on your device: until you clear them (Settings › Account & data) or clear your browser.', 'Shared links: about 13 months after they were last opened.', 'Requests to helpers: until you cancel or remove them, or about two weeks after the last date asked about (at least 30 days).', 'Account data: until you delete your plans, close your account in Settings, or ask us to close it.'] },
      { heading: 'Your rights', paragraphs: ['You can ask to see, correct, export or delete the data we hold about you, or object to how we use it. Email contact@hannahredmond.co.uk and we will reply within one month. You can also complain to your data protection authority (in the UK, the ICO; in France, the CNIL).'] },
      { heading: 'Changes', paragraphs: ['If this policy changes, we will update the date and version above, and tell signed-in users of any important change.'] },
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    description: 'Ce que Covered conserve sur vous et vos enfants, où, quels services y ont accès, et comment le faire modifier ou supprimer.',
    intro: 'Covered est un planning de garde pour les vacances, pensé pour les parents. Il utilise le moins de données possible : vous pouvez planifier sans compte, et votre planning reste dans votre navigateur, sauf si vous choisissez de le partager ou de l’enregistrer dans un compte.',
    updated: 'En vigueur le {date} · version {version}',
    sections: [
      { heading: 'Qui gère Covered', paragraphs: ['Covered est géré par Hannah Redmond. Pour toute question sur vos données, écrivez à contact@hannahredmond.co.uk.'] },
      {
        heading: 'Ce que nous conservons, et où',
        list: [
          'Votre planning, sur votre appareil : nom, dates, heures à couvrir, prénom de chaque enfant (et son âge si vous l’ajoutez), activités, réservations et tarifs, et, si vous les ajoutez, le nom des parents et leurs jours de congé disponibles. Il est conservé dans le stockage de votre navigateur et ne quitte votre appareil que si vous le partagez ou vous connectez.',
          'Vos réglages, sur votre appareil : thème, langue, enfants affichés, et si vous avez répondu à la question d’âge pour les comptes. Nous ne conservons jamais l’année saisie.',
          'Liens partagés : quand vous partagez un planning, votre navigateur le chiffre et nous ne stockons que la copie chiffrée. La clé se trouve dans le lien lui-même et ne nous parvient jamais : nous ne pouvons pas le lire. Un lien est supprimé après environ 13 mois sans être ouvert.',
          'Demandes de coup de main : quand vous demandez à quelqu’un de couvrir un créneau, votre navigateur chiffre votre prénom, le sien, ceux des enfants, les horaires et votre mot ; la réponse est chiffrée elle aussi. La clé se trouve dans le lien : nous ne pouvons lire ni l’une ni l’autre. Les deux sont supprimées quand vous annulez ou retirez la demande, ou sinon environ deux semaines après la dernière date demandée (au moins 30 jours, au plus 13 mois environ, après l’envoi).',
          'Fichiers d’agenda : créés sur votre appareil au moment du téléchargement. Une fois ajoutés à un agenda, c’est la politique de confidentialité de cet agenda qui s’applique.',
          'Comptes (facultatifs) : si vous vous connectez, nous conservons votre adresse e-mail, un identifiant de compte et les plannings enregistrés dans votre compte, jusqu’à ce que vous les supprimiez, fermiez votre compte dans les réglages, ou nous demandiez de le fermer.',
        ],
      },
      { heading: 'Les informations sur vos enfants', paragraphs: ['Un planning peut contenir le prénom et l’âge de vos enfants, saisis par vous. N’ajoutez que ce qui est utile. Covered n’est pas destiné aux enfants, et les comptes sont réservés aux personnes de 18 ans ou plus.'] },
      { heading: 'Pourquoi nous les utilisons', paragraphs: ['Nous utilisons vos données uniquement pour faire fonctionner le planning demandé : l’afficher et l’enregistrer, le partager avec les personnes de votre choix et faire fonctionner votre compte. La base légale est la fourniture du service demandé (contrat) et, pour la sécurité du service, notre intérêt légitime. Nous ne vendons pas vos données, n’affichons pas de publicité et n’utilisons ni statistiques ni pistage.'] },
      { heading: 'Les services qui voient vos données', paragraphs: ['Ces services externes traitent des données pour nous. Chacun a sa propre politique de confidentialité.'], services: true },
      { heading: 'Cookies et stockage', paragraphs: ['Covered ne dépose aucun cookie publicitaire ni de mesure d’audience. Il utilise le stockage de votre navigateur pour conserver votre planning et vos réglages et, si vous vous connectez, Auth0 conserve ce qui est nécessaire pour vous garder connecté. Tout cela est indispensable au fonctionnement du planning : il n’y a donc rien à accepter. Le lien « café » du pied de page ouvre simplement le site de Buy Me a Coffee.'] },
      { heading: 'Durée de conservation', list: ['Plannings et réglages sur votre appareil : jusqu’à ce que vous les effaciez (Réglages › Compte et données) ou vidiez votre navigateur.', 'Liens partagés : environ 13 mois après leur dernière ouverture.', 'Demandes de coup de main : jusqu’à ce que vous les annuliez ou les retiriez, ou environ deux semaines après la dernière date demandée (au moins 30 jours).', 'Données du compte : jusqu’à ce que vous supprimiez vos plannings, fermiez votre compte dans les réglages, ou nous demandiez de le fermer.'] },
      { heading: 'Vos droits', paragraphs: ['Vous pouvez demander à consulter, corriger, exporter ou supprimer vos données, ou vous opposer à leur utilisation. Écrivez à contact@hannahredmond.co.uk : nous répondrons sous un mois. Vous pouvez aussi saisir l’autorité de protection des données (en France, la CNIL ; au Royaume-Uni, l’ICO).'] },
      { heading: 'Modifications', paragraphs: ['Si cette politique change, nous mettrons à jour la date et la version ci-dessus, et préviendrons les utilisateurs connectés de tout changement important.'] },
    ],
  },
}

const terms: Record<Locale, LegalDoc> = {
  en: {
    title: 'Terms of use',
    description: 'The terms for using Covered, the free school-holiday cover planner: who can have an account, how to use shared links, and what we promise.',
    intro: 'These terms cover your use of Covered. By using it you agree to them. If you don’t agree, please don’t use it.',
    updated: 'Effective {date} · version {version}',
    sections: [
      { heading: 'Who we are', paragraphs: ['Covered is run by Hannah Redmond. Contact: contact@hannahredmond.co.uk.'] },
      { heading: 'The service', paragraphs: ['Covered is a free planner for working out childcare cover during school holidays. You can use it without an account. We may change, pause or stop features, and will try to give notice of anything that affects saved plans.'] },
      { heading: 'Accounts', paragraphs: ['Accounts are optional and only for people aged 18 or over. Keep your sign-in details to yourself; you are responsible for what happens under your account.'] },
      { heading: 'Your plans', paragraphs: ['Your plans are yours. You give us permission to store and show them only so the service can work for you, for example to keep a shared link or a saved plan. Plans saved only in your browser can be lost if your browser storage is cleared, so keep a shared link or an account copy of anything important.'] },
      {
        heading: 'Using shared links fairly',
        paragraphs: ['Only share plans with people you trust, and don’t use Covered or its links to:'],
        list: ['break the law or help someone else to', 'harass, threaten or abuse anyone', 'share someone else’s private information without their permission', 'send spam, malware or anything meant to harm the service', 'pretend to be someone else'],
      },
      { heading: 'If something goes wrong', paragraphs: ['Covered is provided as it is. We work to keep it accurate and available, but we can’t promise it will always be either, and it doesn’t replace checking bookings with the camps and people involved. As far as the law allows, we are not liable for indirect losses, and our total liability is limited to £100. Nothing here limits liability that cannot be limited by law.'] },
      { heading: 'Ending use', paragraphs: ['You can stop using Covered at any time and delete your data as described in the privacy policy. We may suspend an account or remove a shared link that breaks these terms.'] },
      { heading: 'Changes and law', paragraphs: ['We may update these terms; the date and version above will change, and signed-in users will be told about important changes. These terms are governed by the law of England and Wales, and the courts of England and Wales have jurisdiction. If you live elsewhere, you keep any protections your local consumer law gives you.'] },
    ],
  },
  fr: {
    title: 'Conditions d’utilisation',
    description: 'Les conditions d’utilisation de Covered, le planning gratuit des vacances scolaires : qui peut avoir un compte, comment partager les liens, nos engagements.',
    intro: 'Ces conditions encadrent votre utilisation de Covered. En l’utilisant, vous les acceptez. Si vous n’êtes pas d’accord, merci de ne pas l’utiliser.',
    updated: 'En vigueur le {date} · version {version}',
    sections: [
      { heading: 'Qui nous sommes', paragraphs: ['Covered est géré par Hannah Redmond. Contact : contact@hannahredmond.co.uk.'] },
      { heading: 'Le service', paragraphs: ['Covered est un planning gratuit pour organiser la garde des enfants pendant les vacances scolaires. Vous pouvez l’utiliser sans compte. Nous pouvons modifier, suspendre ou arrêter des fonctions, et tâcherons de prévenir de tout ce qui touche aux plannings enregistrés.'] },
      { heading: 'Comptes', paragraphs: ['Les comptes sont facultatifs et réservés aux personnes de 18 ans ou plus. Gardez vos identifiants pour vous : vous êtes responsable de ce qui se passe sur votre compte.'] },
      { heading: 'Vos plannings', paragraphs: ['Vos plannings vous appartiennent. Vous nous autorisez à les stocker et les afficher uniquement pour faire fonctionner le service, par exemple pour conserver un lien partagé ou un planning enregistré. Un planning gardé seulement dans votre navigateur peut être perdu si son stockage est vidé : gardez un lien partagé ou une copie dans un compte pour ce qui compte.'] },
      {
        heading: 'Partager des liens de façon loyale',
        paragraphs: ['Ne partagez vos plannings qu’avec des personnes de confiance, et n’utilisez ni Covered ni ses liens pour :'],
        list: ['enfreindre la loi ou aider quelqu’un à le faire', 'harceler, menacer ou maltraiter quiconque', 'diffuser les informations privées d’autrui sans son accord', 'envoyer du spam, des logiciels malveillants ou tout ce qui vise à nuire au service', 'vous faire passer pour quelqu’un d’autre'],
      },
      { heading: 'En cas de problème', paragraphs: ['Covered est fourni tel quel. Nous faisons en sorte qu’il soit exact et disponible, sans pouvoir le garantir en permanence, et il ne remplace pas la vérification des réservations auprès des stages et des personnes concernées. Dans la mesure permise par la loi, nous ne sommes pas responsables des pertes indirectes et notre responsabilité totale est limitée à 100 €. Rien ici ne limite une responsabilité que la loi ne permet pas de limiter.'] },
      { heading: 'Arrêter d’utiliser Covered', paragraphs: ['Vous pouvez arrêter à tout moment et supprimer vos données comme décrit dans la politique de confidentialité. Nous pouvons suspendre un compte ou supprimer un lien partagé qui enfreint ces conditions.'] },
      { heading: 'Modifications et droit applicable', paragraphs: ['Nous pouvons mettre à jour ces conditions ; la date et la version ci-dessus changeront, et les utilisateurs connectés seront prévenus des changements importants. Ces conditions sont régies par le droit de l’Angleterre et du pays de Galles, et les tribunaux d’Angleterre et du pays de Galles sont compétents. Si vous résidez ailleurs, vous conservez les protections que vous accorde le droit de la consommation de votre pays.'] },
    ],
  },
}

export const legalDocs = { privacy, terms }
