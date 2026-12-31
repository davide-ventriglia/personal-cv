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
    skills: 'Competenze',
    education: 'Formazione',
    certifications: 'Certificazioni',
    contacts: 'Contatti',
  },
  filter: {
    title: 'Filtra per tecnologia',
    hint: 'Seleziona un tag per evidenziare esperienze e progetti collegati.',
    clear: 'Rimuovi filtro',
    result: (tag: string, exp: number, proj: number) =>
      `${tag}: ${exp} ${exp === 1 ? 'esperienza' : 'esperienze'} e ${proj} ${proj === 1 ? 'progetto' : 'progetti'}`,
  },
  present: 'presente',
  years: (n: number) => `${n} ${n === 1 ? 'anno' : 'anni'}`,
  level: (n: number) => `Livello ${n} su 5`,
  links: { repo: 'Codice', demo: 'Demo', credential: 'Credenziale' },
  world: {
    loading: 'Caricamento del mondo 3D…',
    rooms: {
      hub: 'Hub · Chi sono',
      experience: 'Esperienze',
      skills: 'Laboratorio Skill',
      projects: 'Galleria Progetti',
    },
    currentRoom: 'Stanza attuale',
    teleport: 'Teletrasporto rapido',
    controls: {
      title: 'Comandi',
      move: 'Muoviti',
      run: 'Corri',
      interact: 'Apri l’oggetto vicino',
      click: 'Clicca un oggetto per aprirlo',
      zoom: 'Zoom',
    },
    prompt: 'Premi E o clicca per aprire',
    tapPrompt: 'Apri',
    close: 'Chiudi',
    dpad: { up: 'Su', down: 'Giù', left: 'Sinistra', right: 'Destra' },
    mobileNotice:
      'La modalità 3D è ottimizzata per desktop. Su mobile usa i pulsanti direzionali, tocca gli oggetti o il teletrasporto.',
    dismiss: 'Ho capito',
    aboutExtra: 'Formazione e certificazioni',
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
    skills: 'Skills',
    education: 'Education',
    certifications: 'Certifications',
    contacts: 'Contacts',
  },
  filter: {
    title: 'Filter by technology',
    hint: 'Pick a tag to highlight related experience and projects.',
    clear: 'Clear filter',
    result: (tag, exp, proj) =>
      `${tag}: ${exp} ${exp === 1 ? 'experience' : 'experiences'} and ${proj} ${proj === 1 ? 'project' : 'projects'}`,
  },
  present: 'present',
  years: (n) => `${n} ${n === 1 ? 'year' : 'years'}`,
  level: (n) => `Level ${n} of 5`,
  links: { repo: 'Code', demo: 'Demo', credential: 'Credential' },
  world: {
    loading: 'Loading the 3D world…',
    rooms: {
      hub: 'Hub · About',
      experience: 'Experience',
      skills: 'Skill Lab',
      projects: 'Project Gallery',
    },
    currentRoom: 'Current room',
    teleport: 'Quick teleport',
    controls: {
      title: 'Controls',
      move: 'Move',
      run: 'Run',
      interact: 'Open nearby object',
      click: 'Click an object to open it',
      zoom: 'Zoom',
    },
    prompt: 'Press E or click to open',
    tapPrompt: 'Open',
    close: 'Close',
    dpad: { up: 'Up', down: 'Down', left: 'Left', right: 'Right' },
    mobileNotice:
      'The 3D mode is optimised for desktop. On mobile, use the arrow pad, tap objects or use quick teleport.',
    dismiss: 'Got it',
    aboutExtra: 'Education & certifications',
    webglError: 'Your browser or device does not support WebGL, so the 3D mode is unavailable.',
    backToClassic: 'Back to Classic View',
  },
}

export const ui: Record<Locale, UIStrings> = { it, en }
