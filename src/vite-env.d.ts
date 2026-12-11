/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public URL of the Google Apps Script web app (…/exec). Not a secret. */
  readonly VITE_LEADERBOARD_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
