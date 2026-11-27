/*
 * File: src/App.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Root React application component for Kinetic Type Studio. Hydrates initial
 *              studio configuration from shareable #preset=... URL hashes when present, and
 *              falls back cleanly to DEFAULT_STUDIO_CONFIG.
 */

import React, { useState } from 'react';
import { DEFAULT_STUDIO_CONFIG, type StudioConfig } from './types/studio';
import { decodeShareablePreset } from './engine/presetCodec';
import { StudioView } from './components/StudioView';

function hydrateInitialConfig(): StudioConfig {
  const hash = window.location.hash;
  if (hash.startsWith('#preset=')) {
    const decoded = decodeShareablePreset(hash.slice('#preset='.length));
    if (decoded) {
      return decoded;
    }
  }
  return DEFAULT_STUDIO_CONFIG;
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<StudioConfig>(hydrateInitialConfig);

  return <StudioView config={config} onChangeConfig={setConfig} />;
};
