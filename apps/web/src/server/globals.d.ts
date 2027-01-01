/// <reference types="vite/client" />

declare module 'virtual:base-files' {
  const files: import('@far-afield/world-data/files').Files
  export default files
}

declare module 'virtual:invite-parts' {
  export const { letterings, page, wasm }: import('../invite/server.ts').InviteSettings
}
