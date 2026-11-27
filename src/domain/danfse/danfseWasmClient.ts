import { buildNt008DanfsePdfBase64, type Nt008PdfInput } from './nt008PdfBuilder';

export interface DanfseWasmParams {
  xml: string;
  stc: number;
  canhoto: boolean;
}

export interface DanfseWasmResult {
  pdfBase64: string;
  engine: 'wasm' | 'fallback-ts';
}

interface GoConstructor {
  new (): {
    importObject: WebAssembly.Imports;
    run(instance: WebAssembly.Instance): Promise<void>;
  };
}

interface DanfseWindowBridge {
  Go?: GoConstructor;
  danfseWasm?: {
    ready?: boolean;
    gerarPdf(jsonPayload: string): { pdf?: string; error?: string } | string;
  };
}

let wasmInitPromise: Promise<boolean> | null = null;

function injectWasmExecScript(): Promise<void> {
  const win = window as unknown as DanfseWindowBridge;
  if (win.Go) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-danfse-wasm-exec="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Falha ao carregar wasm_exec.js')), {
        once: true
      });
      return;
    }
    const script = document.createElement('script');
    script.src = '/wasm/wasm_exec.js';
    script.async = true;
    script.dataset.danfseWasmExec = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Falha ao carregar /wasm/wasm_exec.js'));
    document.head.appendChild(script);
  });
}

async function ensureDanfseWasmReady(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof DecompressionStream === 'undefined') {
    return false;
  }
  const win = window as unknown as DanfseWindowBridge;
  if (win.danfseWasm) return true;
  if (wasmInitPromise) return wasmInitPromise;

  wasmInitPromise = (async () => {
    try {
      await injectWasmExecScript();
      if (!win.Go) return false;

      const response = await fetch('/wasm/danfse.wasm.gz');
      if (!response.ok || !response.body) return false;

      const decompressedStream = response.body.pipeThrough(new DecompressionStream('gzip'));
      const wasmBytes = await new Response(decompressedStream).arrayBuffer();

      const go = new win.Go();
      const wasmModule = await WebAssembly.compile(wasmBytes);
      const instance = await WebAssembly.instantiate(wasmModule, go.importObject);
      void go.run(instance);

      return Boolean(win.danfseWasm);
    } catch {
      return false;
    }
  })();

  return wasmInitPromise;
}

/**
 * Gera DANFSe PDF via Go WASM no browser com fallback transparente para gerador TS puro.
 */
export async function generateDanfsePdfClient(
  params: DanfseWasmParams,
  fallbackMeta: Nt008PdfInput
): Promise<DanfseWasmResult> {
  const ready = await ensureDanfseWasmReady();
  if (ready && typeof window !== 'undefined') {
    const win = window as unknown as DanfseWindowBridge;
    if (win.danfseWasm?.ready) {
      try {
        const res = win.danfseWasm.gerarPdf(JSON.stringify(params));
        const pdfBase64 = typeof res === 'string' ? res : res?.pdf;
        if (pdfBase64 && pdfBase64.length > 0) {
          return { pdfBase64, engine: 'wasm' };
        }
      } catch {
        // Fallback deterministico em TS caso o runtime WASM falhe em tempo de execucao
      }
    }
  }

  return {
    pdfBase64: buildNt008DanfsePdfBase64({ ...fallbackMeta, canhoto: params.canhoto }),
    engine: 'fallback-ts'
  };
}
