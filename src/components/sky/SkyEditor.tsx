import { useState } from 'react';
import { ChevronLeft, Plus, RefreshCw, Save, Trash2, Sun, Moon } from 'lucide-react';
import type { OpenPack } from '@shared/types/pack';
import { generateSkyTexture, type SkyPalette } from '../../services/skyGenerator';
import { saveSkyToPack, type SkyLayer } from '../../services/skyService';
import '../../styles/sky-editor.css';

interface SkyEditorProps {
  pack: OpenPack;
  onClose(): void;
  onSaved(): void;
}

interface LayerConfig {
  palette: SkyPalette;
  startFadeIn: string;
  endFadeIn: string;
  endFadeOut: string;
  blend: string;
  rotate: boolean;
  speed: number;
  previewUrl: string | null;
}

const PRESETS = {
  day: { startFadeIn: '05:00', endFadeIn: '07:00', endFadeOut: '17:00' },
  sunset: { startFadeIn: '17:00', endFadeIn: '18:00', endFadeOut: '19:00' },
  night: { startFadeIn: '19:00', endFadeIn: '20:00', endFadeOut: '04:00' },
};

const DEFAULT_LAYER: LayerConfig = {
  palette: { horizonColor: '#ff8844', zenithColor: '#001133', cloudColor: '#ffffff', cloudOpacity: 0.6 },
  ...PRESETS.day,
  blend: 'alpha',
  rotate: true,
  speed: 1.0,
  previewUrl: null,
};

export function SkyEditor({ pack, onClose, onSaved }: SkyEditorProps) {
  const [layers, setLayers] = useState<LayerConfig[]>([{ ...DEFAULT_LAYER }]);
  const [activeLayerIndex, setActiveLayerIndex] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sunPng, setSunPng] = useState<string | null>(null);
  const [moonPng, setMoonPng] = useState<string | null>(null);

  const activeLayer = layers[activeLayerIndex];

  const updateActiveLayer = (patch: Partial<LayerConfig>) => {
    setLayers((prev) => prev.map((l, i) => (i === activeLayerIndex ? { ...l, ...patch } : l)));
  };

  const applyPreset = (preset: keyof typeof PRESETS) => {
    updateActiveLayer(PRESETS[preset]);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const seed = Math.floor(Math.random() * 100000);
      const url = await generateSkyTexture(activeLayer.palette, seed);
      updateActiveLayer({ previewUrl: url });
    } catch { alert('Generation failed.'); }
    finally { setGenerating(false); }
  };

  const handleAddLayer = () => {
    if (layers.length >= 8) return;
    setLayers((prev) => [...prev, { ...DEFAULT_LAYER }]);
    setActiveLayerIndex(layers.length);
  };

  const handleRemoveLayer = (index: number) => {
    if (layers.length <= 1) return;
    setLayers((prev) => prev.filter((_, i) => i !== index));
    if (activeLayerIndex >= index && activeLayerIndex > 0) setActiveLayerIndex(activeLayerIndex - 1);
  };

  const handleSunUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSunPng(URL.createObjectURL(file));
  };

  const handleMoonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setMoonPng(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const skyLayers: SkyLayer[] = layers
        .filter((l) => l.previewUrl !== null)
        .map((l, i) => ({
          index: i,
          pngDataUrl: l.previewUrl!,
          startFadeIn: l.startFadeIn,
          endFadeIn: l.endFadeIn,
          endFadeOut: l.endFadeOut,
          blend: l.blend,
          rotate: l.rotate,
          speed: l.speed,
        }));

      if (skyLayers.length === 0) { alert('Generate at least one sky layer.'); return; }

      await saveSkyToPack(pack, { layers: skyLayers, sunPng: sunPng ?? undefined, moonPng: moonPng ?? undefined });
      onSaved();
      alert('Sky saved successfully! Check your pack files.');
    } catch (err) {
      alert('Save failed: ' + (err instanceof Error ? err.message : 'unknown'));
    } finally { setSaving(false); }
  };

  return (
    <div className="sky-editor">
      <div className="sky-editor-topbar">
        <button className="sky-editor-back" onClick={onClose}><ChevronLeft size={16} /> Back</button>
        <span className="sky-editor-title">Sky Editor (OptiFine)</span>
        <div className="sky-editor-spacer" />
        <button className="sky-editor-btn primary" onClick={handleSave} disabled={saving}>
          <Save size={14} /> {saving ? 'Saving…' : 'Save All'}
        </button>
      </div>

      <div className="sky-editor-body">
        <aside className="sky-layers-panel">
          <div className="sky-layers-header"><span>Layers</span><button className="sky-layers-add" onClick={handleAddLayer}><Plus size={14} /></button></div>
          {layers.map((_, i) => (
            <div key={i} className={`sky-layer-item${i === activeLayerIndex ? ' active' : ''}`} onClick={() => setActiveLayerIndex(i)}>
              <span>sky{i}</span>
              {layers.length > 1 && (<button className="sky-layer-remove" onClick={(e) => { e.stopPropagation(); handleRemoveLayer(i); }}><Trash2 size={12} /></button>)}
            </div>
          ))}
        </aside>

        <aside className="sky-editor-controls">
          <div className="sky-preset-row">
            <button className="sky-preset-btn" onClick={() => applyPreset('day')}>☀️ Day</button>
            <button className="sky-preset-btn" onClick={() => applyPreset('sunset')}>🌇 Sunset</button>
            <button className="sky-preset-btn" onClick={() => applyPreset('night')}>🌙 Night</button>
          </div>

          <div className="sky-control-group"><label className="sky-control-label">Horizon Color</label><input type="color" value={activeLayer.palette.horizonColor} onChange={(e) => updateActiveLayer({ palette: { ...activeLayer.palette, horizonColor: e.target.value } })} /></div>
          <div className="sky-control-group"><label className="sky-control-label">Zenith Color</label><input type="color" value={activeLayer.palette.zenithColor} onChange={(e) => updateActiveLayer({ palette: { ...activeLayer.palette, zenithColor: e.target.value } })} /></div>
          <div className="sky-control-group"><label className="sky-control-label">Cloud Color</label><input type="color" value={activeLayer.palette.cloudColor} onChange={(e) => updateActiveLayer({ palette: { ...activeLayer.palette, cloudColor: e.target.value } })} /></div>
          <div className="sky-control-group"><label className="sky-control-label">Cloud Opacity</label><input type="range" min="0" max="1" step="0.1" value={activeLayer.palette.cloudOpacity} onChange={(e) => updateActiveLayer({ palette: { ...activeLayer.palette, cloudOpacity: Number(e.target.value) } })} /></div>

          <div className="sky-control-divider" />
          <div className="sky-control-group"><label className="sky-control-label">Start Fade In</label><input className="sky-control-input" value={activeLayer.startFadeIn} onChange={(e) => updateActiveLayer({ startFadeIn: e.target.value })} /></div>
          <div className="sky-control-group"><label className="sky-control-label">End Fade In</label><input className="sky-control-input" value={activeLayer.endFadeIn} onChange={(e) => updateActiveLayer({ endFadeIn: e.target.value })} /></div>
          <div className="sky-control-group"><label className="sky-control-label">End Fade Out</label><input className="sky-control-input" value={activeLayer.endFadeOut} onChange={(e) => updateActiveLayer({ endFadeOut: e.target.value })} /></div>

          <div className="sky-control-divider" />
          <button className="sky-editor-btn primary" onClick={handleGenerate} disabled={generating}><RefreshCw size={14} className={generating ? 'spin' : ''} />{generating ? 'Generating…' : 'Generate This Layer'}</button>

          <div className="sky-control-divider" />
          <div className="sky-control-label">Sun & Moon (Optional)</div>
          <label className="sky-upload-btn"><Sun size={14} /> Upload Sun<input type="file" accept="image/png" onChange={handleSunUpload} hidden /></label>
          {sunPng && <img src={sunPng} className="sky-upload-preview" />}
          <label className="sky-upload-btn"><Moon size={14} /> Upload Moon<input type="file" accept="image/png" onChange={handleMoonUpload} hidden /></label>
          {moonPng && <img src={moonPng} className="sky-upload-preview" />}
        </aside>

        <div className="sky-editor-preview">
          {!activeLayer.previewUrl && !generating && (<div className="sky-editor-empty"><p>Click <strong>Generate This Layer</strong> or pick a preset.</p></div>)}
          {generating && (<div className="sky-editor-loading"><span className="spinner" /> Generating…</div>)}
          {activeLayer.previewUrl && (<div className="sky-preview-container"><div className="sky-preview-label">sky{activeLayerIndex}.png</div><img src={activeLayer.previewUrl} alt="Sky preview" className="sky-preview-img" /></div>)}
        </div>
      </div>
    </div>
  );
}