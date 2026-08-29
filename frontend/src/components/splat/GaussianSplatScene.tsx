import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { DeviceType } from "./splatGenerator";
import { generateDeviceSplat } from "./splatGenerator";
import "./GaussianSplatScene.css";

const VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  uniform float uPointScale;
  uniform float uGlow;
  varying float vGlow;
  void main() {
    vGlow = uGlow;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPointScale * (1.0 + uGlow * 0.6) / max(-mvPosition.z, 0.001);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  uniform vec3 uColorCool;
  uniform vec3 uColorHot;
  varying float vGlow;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d2 = dot(c, c);
    float falloff = exp(-d2 * 14.0);
    if (falloff < 0.02) discard;
    vec3 color = mix(uColorCool, uColorHot, vGlow);
    float alpha = falloff * (0.55 + vGlow * 0.45);
    gl_FragColor = vec4(color, alpha);
  }
`;

export interface SplatDeviceSpec {
  id: string;
  type: DeviceType;
  label: string;
  position: [number, number, number];
  color: string;
}

export interface SplatDeviceLive {
  glow: number; // normalized 0..1 live value, drives color/intensity
  valueLabel: string; // formatted "value unit" for the floating readout
  sourceBadge: string; // e.g. "MOCK", "OPC-UA", "MQTT"
  isLive: boolean;
}

interface DeviceHandle {
  spec: SplatDeviceSpec;
  anchor: THREE.Object3D;
  material: THREE.ShaderMaterial;
}

function hexToVec3(hex: string): THREE.Vector3 {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
}

export default function GaussianSplatScene({
  devices,
  live,
  selectedId,
  onSelectDevice,
}: {
  devices: SplatDeviceSpec[];
  live: Record<string, SplatDeviceLive>;
  selectedId?: string | null;
  onSelectDevice?: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const handlesRef = useRef<DeviceHandle[]>([]);
  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b0d12");

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(3.5, 2.6, 5.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.3, 0);

    const grid = new THREE.GridHelper(10, 20, 0x2a3040, 0x1a1f29);
    scene.add(grid);

    const handles: DeviceHandle[] = devices.map((spec, i) => {
      const cloud = generateDeviceSplat(spec.type, i + 1);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
      geometry.setAttribute("aSize", new THREE.BufferAttribute(cloud.sizes, 1));

      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uPointScale: { value: height * 0.09 },
          uGlow: { value: 0 },
          uColorCool: { value: hexToVec3(spec.color) },
          uColorHot: { value: new THREE.Vector3(1, 0.32, 0.2) },
        },
        transparent: true,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      points.position.set(...spec.position);
      points.userData.deviceId = spec.id;
      scene.add(points);

      const anchor = new THREE.Object3D();
      anchor.position.set(spec.position[0], spec.position[1] + 1.3, spec.position[2]);
      scene.add(anchor);

      return { spec, anchor, material };
    });
    handlesRef.current = handles;

    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.15 };
    const pointer = new THREE.Vector2();

    function onClick(event: MouseEvent) {
      if (!onSelectDevice) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children.filter((o) => o instanceof THREE.Points));
      if (hits.length > 0) {
        const id = hits[0].object.userData.deviceId as string;
        onSelectDevice(id);
      }
    }
    renderer.domElement.addEventListener("click", onClick);

    let frameId: number;
    const projected = new THREE.Vector3();

    function animate() {
      frameId = requestAnimationFrame(animate);
      controls.update();

      for (const h of handles) {
        const info = liveRef.current[h.spec.id];
        h.material.uniforms.uGlow.value = info?.glow ?? 0;
      }

      renderer.render(scene, camera);

      const labelsEl = labelsRef.current;
      if (labelsEl) {
        for (const h of handles) {
          const el = labelsEl.querySelector<HTMLDivElement>(`[data-device="${h.spec.id}"]`);
          if (!el) continue;
          projected.copy(h.anchor.position).project(camera);
          const x = (projected.x * 0.5 + 0.5) * width;
          const y = (-projected.y * 0.5 + 0.5) * height;
          const behind = projected.z > 1;
          el.style.display = behind ? "none" : "flex";
          el.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
        }
      }
    }
    animate();

    function onResize() {
      const w = container!.clientWidth || width;
      renderer.setSize(w, height);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      renderer.dispose();
      handles.forEach((h) => h.material.dispose());
      container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices]);

  return (
    <div className="splat-scene" ref={containerRef}>
      <div className="splat-labels" ref={labelsRef}>
        {devices.map((d) => {
          const info = live[d.id];
          return (
            <div
              key={d.id}
              data-device={d.id}
              className={`splat-label ${selectedId === d.id ? "selected" : ""}`}
              onClick={() => onSelectDevice?.(d.id)}
            >
              <div className="splat-label-name">{d.label}</div>
              {info ? (
                <>
                  <div className="splat-label-value">{info.valueLabel}</div>
                  <div className={`splat-label-badge ${info.isLive ? "live" : ""}`}>{info.sourceBadge}</div>
                </>
              ) : (
                <div className="splat-label-badge">unbound</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
