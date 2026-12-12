import { useCallback, useState } from 'react';
import { PhoneScene } from './components/scene/PhoneScene';
import { SidebarCatalog } from './components/ui/SidebarCatalog';
import { SpecsPanel } from './components/ui/SpecsPanel';
import { ViewportControls } from './components/ui/ViewportControls';
import { DEFAULT_IPHONE_ID, getIphoneById } from './data/iphones';
import type { CameraPreset, HoveredPart, IphoneColor, IphoneModel } from './types/iphone';

export default function App() {
  const [selectedModel, setSelectedModel] = useState<IphoneModel>(() =>
    getIphoneById(DEFAULT_IPHONE_ID)
  );
  const [selectedColor, setSelectedColor] = useState<IphoneColor>(
    () => getIphoneById(DEFAULT_IPHONE_ID).colors[0]
  );
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [screenOn, setScreenOn] = useState(true);
  const [isUnfolded, setIsUnfolded] = useState(true);
  const [showTooltips, setShowTooltips] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetTrigger, setPresetTrigger] = useState(0);

  // Hover state from 3D scene
  const [hoveredPart, setHoveredPart] = useState<HoveredPart | null>(null);
  // Hover state from right specs panel (highlights matching 3D component)
  const [specHoverId, setSpecHoverId] = useState<string | null>(null);

  const handleSelectModel = useCallback((model: IphoneModel) => {
    setSelectedModel(model);
    setSelectedColor(model.colors[0]);
    setHoveredPart(null);
    setSpecHoverId(null);
    if (model.geometry.formFactor === 'foldable') {
      setIsUnfolded(true);
    }
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleToggleFlashlight = useCallback(() => {
    setFlashlightOn((v) => !v);
  }, []);

  const handleToggleScreen = useCallback(() => {
    setScreenOn((v) => !v);
  }, []);

  const activePartId = hoveredPart?.id ?? specHoverId;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070709] text-zinc-100 select-none">
      {/* Left Sidebar: All 38 iPhones from X to 2026 */}
      <SidebarCatalog selectedId={selectedModel.id} onSelect={handleSelectModel} />

      {/* Center 3D Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <PhoneScene
          model={selectedModel}
          color={selectedColor}
          flashlightOn={flashlightOn}
          screenOn={screenOn}
          isUnfolded={isUnfolded}
          showTooltips={showTooltips}
          cameraPreset={cameraPreset}
          presetTrigger={presetTrigger}
          hoveredPart={hoveredPart}
          highlightedPartId={specHoverId}
          onHoverPart={setHoveredPart}
          onToggleFlashlight={handleToggleFlashlight}
        />

        <ViewportControls
          model={selectedModel}
          selectedColor={selectedColor}
          onSelectColor={setSelectedColor}
          flashlightOn={flashlightOn}
          onToggleFlashlight={handleToggleFlashlight}
          screenOn={screenOn}
          onToggleScreen={handleToggleScreen}
          isUnfolded={isUnfolded}
          onToggleFold={() => setIsUnfolded((v) => !v)}
          showTooltips={showTooltips}
          onToggleTooltips={() => setShowTooltips((v) => !v)}
          activePreset={cameraPreset}
          onSelectPreset={handleSelectPreset}
        />
      </main>

      {/* Right Specs & Component Inspector Panel */}
      <SpecsPanel
        model={selectedModel}
        color={selectedColor}
        activePartId={activePartId}
        flashlightOn={flashlightOn}
        onHoverSpecPart={setSpecHoverId}
      />
    </div>
  );
}
