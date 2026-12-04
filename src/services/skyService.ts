import type { OpenPack } from '@shared/types/pack';
import { packApi } from './packApi';

export interface SkyLayer {
  index: number;
  pngDataUrl: string;
  startFadeIn: string;
  endFadeIn: string;
  endFadeOut: string;
  blend: string;
  rotate: boolean;
  speed: number;
}

export interface SkySettings {
  layers: SkyLayer[];
  sunPng?: string;
  moonPng?: string;
}

const BASE_PATH = 'assets/minecraft/optifine/sky/world0';

export async function saveSkyToPack(
  pack: OpenPack,
  settings: SkySettings
): Promise<void> {
  // ۱. ساخت پوشه پایه (مهم‌ترین قسمت که قبلاً فراموش شده بود)
  try {
    await packApi.createFolder(pack.root, BASE_PATH);
  } catch {
    // اگر پوشه از قبل هست، خطا را نادیده بگیر
  }

  // ۲. ذخیره لایه‌های آسمان
  for (const layer of settings.layers) {
    const pngPath = `${BASE_PATH}/sky${layer.index}.png`;
    const propsPath = `${BASE_PATH}/sky${layer.index}.properties`;

    const res = await fetch(layer.pngDataUrl);
    const pngBytes = new Uint8Array(await res.arrayBuffer());
    await packApi.writeTexture(pack.root, pngPath, pngBytes);

    const props = [
      `source=sky${layer.index}.png`,
      `startFadeIn=${layer.startFadeIn}`,
      `endFadeIn=${layer.endFadeIn}`,
      `endFadeOut=${layer.endFadeOut}`,
      `blend=${layer.blend}`,
      `rotate=${layer.rotate}`,
      `speed=${layer.speed}`,
    ].join('\n');

    const propsBytes = new TextEncoder().encode(props);
    await packApi.writeTexture(pack.root, propsPath, propsBytes);
  }

  // ۳. ذخیره خورشید (اگر وجود داشته باشد)
  if (settings.sunPng) {
    const res = await fetch(settings.sunPng);
    const bytes = new Uint8Array(await res.arrayBuffer());
    await packApi.writeTexture(pack.root, `${BASE_PATH}/sun.png`, bytes);
    const props = `source=sun.png\nblend=replace\n`;
    await packApi.writeTexture(pack.root, `${BASE_PATH}/sun.properties`, new TextEncoder().encode(props));
  }

  // ۴. ذخیره ماه (اگر وجود داشته باشد)
  if (settings.moonPng) {
    const res = await fetch(settings.moonPng);
    const bytes = new Uint8Array(await res.arrayBuffer());
    await packApi.writeTexture(pack.root, `${BASE_PATH}/moon_phases.png`, bytes);
    const props = `source=moon_phases.png\nblend=replace\n`;
    await packApi.writeTexture(pack.root, `${BASE_PATH}/moon_phases.properties`, new TextEncoder().encode(props));
  }
}