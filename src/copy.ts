import type { Language } from "./components/LanguageToggle";
import type { TranscriptLabels } from "./components/Transcript";

export interface CommonUiCopy {
  openMenu: string;
  close: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  retry: string;
  revise: string;
  jumpToLatest: string;
  thinking: string;
  retrieval: string;
  writing: string;
  responseEmpty: string;
  responseFailed: string;
  interrupted: string;
  networkError: string;
  rateLimited: string;
  voiceStart: string;
  voiceStop: string;
  voiceLoading: string;
  voiceListening: string;
  voiceTranscribing: string;
  voiceMaxReached: string;
  voiceRateLimited: string;
  voiceTooLong: string;
  voiceUnavailable: string;
  voiceFailed: string;
  starterPrompt: string;
  relatedApps: string;
  aiDisclaimer: string;
  privacy: string;
  privacyDetails: string;
}

export const COMMON_UI_COPY: Record<Language, CommonUiCopy> = {
  fr: {
    openMenu: "Ouvrir le menu",
    close: "Fermer",
    send: "Envoyer",
    stop: "Arrêter",
    copy: "Copier",
    copied: "Copié",
    retry: "Régénérer la réponse",
    revise: "Modifier la question",
    jumpToLatest: "Aller au plus récent",
    thinking: "Réflexion en cours…",
    retrieval: "Recherche dans les sources…",
    writing: "Rédaction de la réponse…",
    responseEmpty:
      "Aucune réponse n’a été produite. Précisez votre demande et réessayez.",
    responseFailed:
      "La réponse n’a pas pu aboutir. Réessayez ou modifiez votre question.",
    interrupted:
      "La réponse a été interrompue. Vous pouvez réessayer ou modifier votre question.",
    networkError:
      "La connexion au serveur a été interrompue. Réessayez dans un instant.",
    rateLimited:
      "Vous avez atteint la limite de messages pour le moment. Réessayez dans quelques minutes.",
    voiceStart: "Dictée vocale",
    voiceStop: "Arrêter l’écoute",
    voiceLoading: "Chargement du micro…",
    voiceListening: "Écoute en cours… faites une pause pour transcrire (60 s max)",
    voiceTranscribing: "Transcription…",
    voiceMaxReached: "Dictée arrêtée à la limite de 60 secondes.",
    voiceRateLimited: "Limite vocale atteinte. Réessayez plus tard.",
    voiceTooLong: "L’extrait audio dépasse 60 secondes.",
    voiceUnavailable: "Microphone indisponible. Vérifiez les permissions du navigateur.",
    voiceFailed: "La transcription vocale a échoué. Réessayez.",
    starterPrompt: "Choisissez un exemple à modifier avant l’envoi.",
    relatedApps: "Autres outils acadiens",
    aiDisclaimer:
      "Les réponses générées par l’IA peuvent comporter des erreurs. Pensez à vérifier les informations importantes.",
    privacy: "Confidentialité",
    privacyDetails:
      "Les conversations peuvent être enregistrées afin d’améliorer le service. Évitez de partager des renseignements personnels ou confidentiels.",
  },
  en: {
    openMenu: "Open menu",
    close: "Close",
    send: "Send",
    stop: "Stop",
    copy: "Copy",
    copied: "Copied",
    retry: "Regenerate response",
    revise: "Edit question",
    jumpToLatest: "Jump to latest",
    thinking: "Thinking…",
    retrieval: "Checking sources…",
    writing: "Writing the response…",
    responseEmpty: "No response was produced. Add more details and try again.",
    responseFailed:
      "The response could not finish. Retry or edit your question.",
    interrupted:
      "The response was interrupted. You can retry or edit your question.",
    networkError: "Connection to the server was interrupted. Try again.",
    rateLimited:
      "You have reached the message limit for now. Please try again in a few minutes.",
    voiceStart: "Voice dictation",
    voiceStop: "Stop listening",
    voiceLoading: "Loading voice input…",
    voiceListening: "Listening… pause to transcribe (60s max)",
    voiceTranscribing: "Transcribing…",
    voiceMaxReached: "Voice dictation stopped at the 60-second limit.",
    voiceRateLimited: "Voice limit reached. Please try again later.",
    voiceTooLong: "Audio clip exceeds 60 seconds.",
    voiceUnavailable: "Microphone unavailable. Check browser permissions.",
    voiceFailed: "Voice transcription failed. Please try again.",
    starterPrompt: "Choose an example to edit before sending.",
    relatedApps: "Other Acadian chat apps",
    aiDisclaimer:
      "AI-generated answers may contain errors. Please double-check important information.",
    privacy: "Privacy",
    privacyDetails:
      "Conversations may be recorded to help improve the service. Please avoid sharing personal or confidential information.",
  },
};

export function buildTranscriptLabels(
  language: Language,
  overrides: Partial<TranscriptLabels> = {},
): TranscriptLabels {
  const common = COMMON_UI_COPY[language];
  return {
    thinking: common.thinking,
    retrieval: common.retrieval,
    writing: common.writing,
    copy: common.copy,
    copied: common.copied,
    copyFailed:
      language === "fr"
        ? "Copie impossible. Sélectionnez le texte et copiez-le manuellement."
        : "Copy failed. Select the text and copy it manually.",
    completed: language === "fr" ? "Réponse disponible." : "Response ready.",
    replaceAnswer:
      language === "fr"
        ? "Remplacer cette réponse par une nouvelle réponse ?"
        : "Replace this answer with a new one?",
    retry: common.retry,
    revise: common.revise,
    jumpToLatest: common.jumpToLatest,
    responseEmpty: common.responseEmpty,
    responseFailed: common.responseFailed,
    interrupted: common.interrupted,
    networkError: common.networkError,
    rateLimited: common.rateLimited,
    ...overrides,
  };
}
