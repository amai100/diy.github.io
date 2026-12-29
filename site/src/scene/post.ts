/**
 * Post-processing: gentle bloom on practical lights, then a final film pass
 * (vignette + grain) in display space so it stays subtle and predictable.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export interface PostPipeline {
  composer: EffectComposer;
  setSize: (w: number, h: number, dpr: number) => void;
  setBloom: (enabled: boolean) => void;
  render: (dt: number) => void;
  dispose: () => void;
}

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.024 },
    uVignette: { value: 0.46 },
    uResolution: { value: new THREE.Vector2(1440, 900) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
      float d = length(p * vec2(0.86, 1.0));
      float vig = smoothstep(0.34, 1.02, d);
      color.rgb *= mix(1.0, 1.0 - uVignette, vig);

      // warm highlight lift / cool shadow bias, very light
      float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      color.rgb += vec3(0.012, 0.007, 0.0) * smoothstep(0.45, 1.0, lum);
      color.rgb -= vec3(0.0, 0.002, 0.006) * (1.0 - smoothstep(0.0, 0.4, lum));

      // film grain: static-ish, flickers at 12 fps
      float t = floor(uTime * 8.0);
      float n = hash(floor(vUv * uResolution * 0.85) + t * 7.13);
      float n2 = hash(floor(vUv * uResolution * 0.4) + t * 3.7);
      color.rgb += (n - 0.5) * uGrain + (n2 - 0.5) * uGrain * 0.5;

      gl_FragColor = vec4(color.rgb, 1.0);
    }
  `,
};

export function createPost(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  opts: { mobile: boolean; bloom?: boolean; samples?: number } = { mobile: false }
): PostPipeline {
  const size = renderer.getSize(new THREE.Vector2());
  const dpr = renderer.getPixelRatio();
  const w = Math.max(1, Math.floor(size.x * dpr));
  const h = Math.max(1, Math.floor(size.y * dpr));

  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: opts.samples ?? (opts.mobile ? 2 : 4),
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(w, h);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomEnabled = opts.bloom !== false;
  const bloom = bloomEnabled ? new UnrealBloomPass(new THREE.Vector2(w, h), opts.mobile ? 0.18 : 0.28, 0.5, 0.88) : null;
  if (bloom) composer.addPass(bloom);

  composer.addPass(new OutputPass());

  const finalPass = new ShaderPass(FinalShader);
  finalPass.uniforms.uGrain.value = opts.mobile ? 0.018 : 0.024;
  finalPass.uniforms.uVignette.value = 0.44;
  finalPass.uniforms.uResolution.value.set(w, h);
  // ShaderPass after OutputPass writes to screen by default when last.
  composer.addPass(finalPass);

  let clock = 0;

  return {
    composer,
    setSize(width: number, height: number, pixelRatio: number) {
      const pw = Math.max(1, Math.floor(width * pixelRatio));
      const ph = Math.max(1, Math.floor(height * pixelRatio));
      composer.setPixelRatio(1);
      composer.setSize(pw, ph);
      bloom?.setSize(pw, ph);
      finalPass.uniforms.uResolution.value.set(pw, ph);
    },
    setBloom(enabled: boolean) {
      if (bloom) bloom.enabled = enabled;
    },
    render(dt: number) {
      clock += dt;
      finalPass.uniforms.uTime.value = clock;
      composer.render(dt);
    },
    dispose() {
      composer.dispose();
      rt.dispose();
    },
  };
}
