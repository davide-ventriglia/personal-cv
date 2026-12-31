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
    moveHint: 'WASD / Frecce per muoverti · Shift per correre · Rotella per lo zoom',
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
    moveHint: 'WASD / Arrows to move · Shift to run · Mouse wheel to zoom',
    webglError: 'Your browser or device does not support WebGL, so the 3D mode is unavailable.',
    backToClassic: 'Back to Classic View',
  },
}

export const ui: Record<Locale, UIStrings> = { it, en }
