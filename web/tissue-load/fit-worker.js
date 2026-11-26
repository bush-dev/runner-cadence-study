/**
 * Decodes .fit files locally. No network: files never leave the browser.
 * Message in:  { id, name, buffer: ArrayBuffer }
 * Message out: { id, name, ok, run?, reason? }
 */
import { Decoder, Stream } from "./vendor/garmin-fitsdk/src/index.js";
import { summarizeFitMessages } from "./fit-analysis.js?v=20261126a";

export function decodeFitBuffer(buffer, name) {
  try {
    const stream = Stream.fromArrayBuffer(buffer);
    if (!Decoder.isFIT(stream)) {
      return { ok: false, reason: "To nie wygląda na plik .fit." };
    }
    const decoder = new Decoder(stream);
    if (!decoder.checkIntegrity()) {
      return { ok: false, reason: "Plik .fit jest uszkodzony." };
    }
    const { messages } = decoder.read();
    return summarizeFitMessages(messages, name);
  } catch (err) {
    return { ok: false, reason: `Nie udało się odczytać pliku (${err?.message || "błąd"}).` };
  }
}

if (typeof self !== "undefined" && typeof self.postMessage === "function" && typeof window === "undefined") {
  self.onmessage = (ev) => {
    const { id, name, buffer } = ev.data || {};
    self.postMessage({ id, name, ...decodeFitBuffer(buffer, name) });
  };
}
