/// <reference types="vite/client" />

interface Navigator {
  gpu?: { requestAdapter(): Promise<unknown> };
}
