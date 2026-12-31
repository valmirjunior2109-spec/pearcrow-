import { applyPalette, GIFEncoder, quantize } from "gifenc";
import type { Browser } from "puppeteer-core";

/**
 * O replay da visita: um GIF animado com uma tela por página que o teste abriu, na ordem, cada uma com uma
 * faixa embaixo ("2/4 ✗ /pricing · erro de JavaScript"). A pessoa vê o caminho e o problema acontecendo;
 * um agente que lê imagens recebe a mesma história num arquivo só. Faz parte do relatório completo pago.
 *
 * O navegador do teste decodifica e desenha as capturas (sem biblioteca de imagem no servidor); o gifenc monta o GIF.
 * É um extra: qualquer falha devolve undefined e o teste segue igual.
 */

export const REPLAY_WIDTH = 640;
const BAR = 30;
const STEP_DELAY_MS = 1400;
const LAST_DELAY_MS = 3000;

export interface ReplayFrame {
  /** A captura da página, como data URL (JPEG). */
  image: string;
  caption: string;
  failed: boolean;
}

/** Monta o GIF e devolve como data URL, ou undefined se não há telas suficientes ou o navegador não desenhou. */
export async function buildReplay(browser: Browser, frames: ReplayFrame[]): Promise<string | undefined> {
  if (frames.length < 2) return undefined;
  const page = await browser.newPage();
  try {
    const drawn = (await page.evaluate(
      async (input: { frames: ReplayFrame[]; width: number; bar: number }) => {
        const out: { width: number; height: number; data: string }[] = [];
        for (const frame of input.frames) {
          const image = new Image();
          image.src = frame.image;
          await image.decode();
          const shotHeight = Math.round((image.height / image.width) * input.width);
          const canvas = document.createElement("canvas");
          canvas.width = input.width;
          canvas.height = shotHeight + input.bar;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("no canvas");
          ctx.drawImage(image, 0, 0, input.width, shotHeight);
          ctx.fillStyle = frame.failed ? "#b42318" : "#14532d";
          ctx.fillRect(0, shotHeight, input.width, input.bar);
          ctx.fillStyle = "#ffffff";
          ctx.font = "600 14px system-ui, -apple-system, Segoe UI, sans-serif";
          ctx.textBaseline = "middle";
          let text = frame.caption;
          while (ctx.measureText(text).width > input.width - 20 && text.length > 4) text = `${text.slice(0, -2)}…`;
          ctx.fillText(text, 10, shotHeight + input.bar / 2);
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          // base64 em pedaços: um String.fromCharCode só estoura a pilha
          let binary = "";
          for (let i = 0; i < pixels.length; i += 0x8000) binary += String.fromCharCode(...pixels.subarray(i, i + 0x8000));
          out.push({ width: canvas.width, height: canvas.height, data: btoa(binary) });
        }
        return out;
      },
      { frames, width: REPLAY_WIDTH, bar: BAR },
    )) as { width: number; height: number; data: string }[];
    const gif = GIFEncoder();
    drawn.forEach((frame, i) => {
      const rgba = new Uint8Array(Buffer.from(frame.data, "base64"));
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, frame.width, frame.height, { palette, delay: i === drawn.length - 1 ? LAST_DELAY_MS : STEP_DELAY_MS, repeat: 0 });
    });
    gif.finish();
    return `data:image/gif;base64,${Buffer.from(gif.bytes()).toString("base64")}`;
  } catch {
    return undefined;
  } finally {
    await page.close().catch(() => undefined);
  }
}
