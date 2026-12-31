import type { Locale } from '../types/cv'

/**
 * Interface strings only (labels, buttons, hints). CV content lives in `src/data/cv.json`.
 */
const it = {
  appTitle: 'Curriculum Vitae',
  nav: {
    classic: 'Vista Classica',
    world: 'Esplora in 3D',
    print: 'Scarica / Stampa PDF',
    printDisabled: 'Disponibile nella Vista Classica',
    language: 'Lingua',
    switchTo: 'Switch to English',
    viewMode: 'Modalità di visualizzazione',
  },
  sections: {
    about: 'Profilo',
    experience: 'Esperienze',
    projects: 'Progetti',
    clients: 'Clienti',
    skills: 'Competenze',
    education: 'Formazione',
    certifications: 'Certificazioni',
    contacts: 'Contatti',
    stack: 'Stack',
  },
  filter: {
    title: 'Filtra per tecnologia',
    hint: 'Seleziona un tag per evidenziare esperienze, progetti e clienti collegati.',
    clear: 'Rimuovi filtro',
    result: (tag: string, exp: number, proj: number, cli: number) =>
      `${tag}: ${exp} ${exp === 1 ? 'esperienza' : 'esperienze'}, ${proj} ${proj === 1 ? 'progetto' : 'progetti'} e ${cli} ${cli === 1 ? 'cliente' : 'clienti'}`,
  },
  present: 'presente',
  years: (n: number) => `${n} ${n === 1 ? 'anno' : 'anni'}`,
  level: (n: number) => `Livello ${n} su 5`,
  via: (company: string) => `tramite ${company}`,
  links: { repo: 'Codice', demo: 'Demo', credential: 'Credenziale', website: 'Sito' },
  world: {
    loading: 'Caricamento del mondo 3D…',
    rooms: {
      hub: 'Hub · Chi sono',
      experience: 'Esperienze',
      skills: 'Laboratorio Skill',
      projects: 'Galleria Progetti',
      clients: 'Galleria Clienti',
    },
    currentRoom: 'Stanza attuale',
    teleport: 'Teletrasporto rapido',
    controls: {
      title: 'Comandi',
      move: 'Muoviti',
      run: 'Corri',
      interact: 'Ingrandisci l’oggetto vicino',
      click: 'Clicca un oggetto per ingrandirlo',
      zoom: 'Zoom',
    },
    prompt: 'Premi E o clicca per ingrandire',
    tapPrompt: 'Apri',
    close: 'Chiudi',
    previous: 'Precedente',
    next: 'Successivo',
    inspectHint: 'Esc per chiudere · ← → per scorrere',
    usedIn: 'Usata in',
    dpad: { up: 'Su', down: 'Giù', left: 'Sinistra', right: 'Destra' },
    mobileNotice:
      'La modalità 3D è ottimizzata per desktop. Su mobile usa i pulsanti direzionali, tocca gli oggetti o il teletrasporto.',
    dismiss: 'Ho capito',
    webglError: 'Il tuo browser o dispositivo non supporta WebGL: la modalità 3D non è disponibile.',
    backToClassic: 'Torna alla Vista Classica',
  },
}

export type UIStrings = typeof it

const en: UIStrings = {
  appTitle: 'Curriculum Vitae',
  nav: {
    classic: 'Classic View',
    world: 'Explore in 3D',
    print: 'Download / Print PDF',
    printDisabled: 'Available in Classic View',
    language: 'Language',
    switchTo: "Passa all'italiano",
    viewMode: 'View mode',
  },
  sections: {
    about: 'Profile',
    experience: 'Experience',
    projects: 'Projects',
    clients: 'Clients',
    skills: 'Skills',
    education: 'Education',
    certifications: 'Certifications',
    contacts: 'Contacts',
    stack: 'Stack',
  },
  filter: {
    title: 'Filter by technology',
    hint: 'Pick a tag to highlight related experience, projects and clients.',
    clear: 'Clear filter',
    result: (tag, exp, proj, cli) =>
      `${tag}: ${exp} ${exp === 1 ? 'experience' : 'experiences'}, ${proj} ${proj === 1 ? 'project' : 'projects'} and ${cli} ${cli === 1 ? 'client' : 'clients'}`,
  },
  present: 'present',
  years: (n) => `${n} ${n === 1 ? 'year' : 'years'}`,
  level: (n) => `Level ${n} of 5`,
  via: (company) => `via ${company}`,
  links: { repo: 'Code', demo: 'Demo', credential: 'Credential', website: 'Website' },
  world: {
    loading: 'Loading the 3D world…',
    rooms: {
      hub: 'Hub · About',
      experience: 'Experience',
      skills: 'Skill Lab',
      projects: 'Project Gallery',
      clients: 'Client Gallery',
    },
    currentRoom: 'Current room',
    teleport: 'Quick teleport',
    controls: {
      title: 'Controls',
      move: 'Move',
      run: 'Run',
      interact: 'Zoom into nearby object',
      click: 'Click an object to zoom in',
      zoom: 'Zoom',
    },
    prompt: 'Press E or click to zoom in',
    tapPrompt: 'Open',
    close: 'Close',
    previous: 'Previous',
    next: 'Next',
    inspectHint: 'Esc to close · ← → to browse',
    usedIn: 'Used in',
    dpad: { up: 'Up', down: 'Down', left: 'Left', right: 'Right' },
    mobileNotice:
      'The 3D mode is optimised for desktop. On mobile, use the arrow pad, tap objects or use quick teleport.',
    dismiss: 'Got it',
    webglError: 'Your browser or device does not support WebGL, so the 3D mode is unavailable.',
    backToClassic: 'Back to Classic View',
  },
}

export const ui: Record<Locale, UIStrings> = { it, en }
