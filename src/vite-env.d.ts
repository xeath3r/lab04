// Без import/export: оголошення глобальні й зливаються з типами vite/client

interface ViteTypeOptions {
  strictImportMetaEnv: unknown; // дозволено лише оголошені змінні
}

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}
