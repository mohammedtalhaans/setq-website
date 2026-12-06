import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  VignetteEffect,
  NoiseEffect,
  ToneMappingEffect,
  ToneMappingMode,
  SMAAEffect,
  SMAAPreset,
  DepthOfFieldEffect,
  BlendFunction,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { nightStudio, dayStudio } from './env.js';

// Renderer, lights and the finishing passes shared by every scene.
export function createStage(canvas, { quality = 'high' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030304);
  // The daylight studio is only needed near the end of the film, so it is made on first use
  // (main.js asks for it once the page is idle, well before the film reaches it).
  let day = null;
  const env = {
    night: nightStudio(renderer),
    get day() {
      return day ?? (day = dayStudio(renderer));
    },
  };
  scene.environment = env.night;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(22, 16 / 9, 0.05, 400);

  // Key light: high and to camera left, the only shadow caster.
  const key = new THREE.SpotLight(0xf3f6ff, 900, 60, 0.32, 0.9, 2);
  key.position.set(-7, 16, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  key.shadow.blurSamples = quality === 'high' ? 16 : 10;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 40;
  scene.add(key, key.target);
  // Rim from behind, to separate dark steel from a dark room.
  const rim = new THREE.SpotLight(0xdfe8ff, 500, 60, 0.6, 1, 2);
  rim.position.set(7, 9, -9);
  scene.add(rim, rim.target);

  const msaa = parseInt(new URLSearchParams(location.search).get('msaa') ?? (quality === 'high' ? '4' : '0'), 10);
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: msaa });
  composer.addPass(new RenderPass(scene, camera));

  const ao = new N8AOPostPass(scene, camera, 1, 1);
  ao.configuration.aoRadius = 0.5;
  ao.configuration.distanceFalloff = 1.0;
  ao.configuration.intensity = 3.2;
  ao.configuration.aoSamples = quality === 'high' ? 12 : 8;
  ao.configuration.denoiseSamples = quality === 'high' ? 6 : 4;
  ao.configuration.denoiseRadius = 8;
  ao.configuration.halfRes = quality !== 'high';
  ao.configuration.color = new THREE.Color(0, 0, 0);
  ao.configuration.gammaCorrection = false;
  composer.addPass(ao);

  const dof = new DepthOfFieldEffect(camera, { worldFocusDistance: 12, worldFocusRange: 4, bokehScale: 2.2, resolutionScale: 0.5 });
  const dofPass = new EffectPass(camera, dof);
  composer.addPass(dofPass);

  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.05, luminanceSmoothing: 0.12, intensity: 1.15, radius: 0.72, levels: 7 });
  const tm = new URLSearchParams(location.search).get('tm');
  const tone = new ToneMappingEffect({ mode: tm === 'agx' ? ToneMappingMode.AGX : tm === 'aces' ? ToneMappingMode.ACES_FILMIC : ToneMappingMode.NEUTRAL });
  const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.62 });
  composer.addPass(new EffectPass(camera, bloom, tone, vignette));

  const smaa = new SMAAEffect({ preset: quality === 'high' ? SMAAPreset.ULTRA : SMAAPreset.HIGH });
  const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false });
  noise.blendMode.opacity.value = 0.16;
  composer.addPass(new EffectPass(camera, smaa, noise));

  let dpr = 1;
  const size = { W: 1, H: 1 };
  function resize(w, h, maxDpr = 2) {
    size.W = w;
    size.H = h;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if (quality === 'high') ao.configuration.halfRes = dpr > 1.3;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // Compile shaders before the first frame needs them. Drawing compiles them one at a time and
  // waits for each; this hands them all to the driver at once and waits without blocking the page.
  // The scene is drawn into the composer's buffer, so that buffer must be bound while compiling or
  // the programs would be built for the wrong output and built again on the first frame.
  async function warm(object = scene) {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.inputBuffer);
    try {
      await renderer.compileAsync(object, camera, scene);
    } catch {
      /* the first frame compiles whatever is left */
    }
    renderer.setRenderTarget(prev);
  }

  return { size, renderer, scene, camera, composer, env, key, rim, ao, dof, dofPass, bloom, tone, vignette, noise, resize, warm, dofAllowed: quality === 'high', render: (dt) => composer.render(dt) };
}
