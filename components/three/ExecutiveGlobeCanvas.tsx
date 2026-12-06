"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface ExecutiveGlobeCanvasProps {
  className?: string;
  variant?: "hero" | "auth";
}

const FRESNEL_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRESNEL_FRAGMENT_SHADER = `
  uniform vec3 uCoreColor;
  uniform vec3 uRimColor;
  uniform vec3 uHighlightColor;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float ndotv = clamp(dot(normal, viewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.8);
    float sharpRim = pow(1.0 - ndotv, 5.5);
    vec3 color = mix(uCoreColor, uRimColor, fresnel * 0.85);
    color += uHighlightColor * sharpRim * 0.95;
    float alpha = mix(0.92, 1.0, fresnel);
    gl_FragColor = vec4(color, alpha);
  }
`;

export function ExecutiveGlobeCanvas({ className = "", variant = "hero" }: ExecutiveGlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (error) {
      console.error("Executive globe could not initialize WebGL.", error);
      return;
    }

    const scene = new THREE.Scene();
    const width = container.clientWidth || 540;
    const height = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    if (variant === "auth") {
      camera.position.set(0, 0, 5.5);
    } else {
      camera.position.set(0, 0.18, 6.4);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = 0.18;
    globeGroup.position.set(variant === "auth" ? 1.75 : 0, variant === "auth" ? -0.1 : 0, 0);
    scene.add(globeGroup);
    const radius = variant === "auth" ? 2.55 : 1.68;
    const scale = radius / 1.68;

    const coreGeo = new THREE.SphereGeometry(radius, 64, 64);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      uniforms: {
        uCoreColor: { value: new THREE.Color("#0A0C12") },
        uRimColor: { value: new THREE.Color("#EA580C") },
        uHighlightColor: { value: new THREE.Color("#FDBA74") },
      },
      transparent: true,
    });
    geometries.push(coreGeo);
    materials.push(coreMat);
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const latticeGeo = new THREE.IcosahedronGeometry(radius * 1.015, 3);
    const latticeMat = new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true, transparent: true, opacity: 0.12 });
    geometries.push(latticeGeo);
    materials.push(latticeMat);
    globeGroup.add(new THREE.Mesh(latticeGeo, latticeMat));

    const orbitalRings: THREE.Mesh[] = [];
    const ringSpecs = [
      { r: radius * 1.28, rx: Math.PI / 2.2, ry: 0.18, opacity: 0.32, color: 0xf97316 },
      { r: radius * 1.46, rx: Math.PI / 2.6, ry: -0.35, opacity: 0.16, color: 0xfdba74 },
    ];

    ringSpecs.forEach((spec) => {
      const ringGeo = new THREE.TorusGeometry(spec.r, 0.008 * scale, 10, 128);
      const ringMat = new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: spec.opacity });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      const beaconGeo = new THREE.SphereGeometry(0.045 * scale, 12, 12);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      geometries.push(ringGeo, beaconGeo);
      materials.push(ringMat, beaconMat);
      ring.rotation.set(spec.rx, spec.ry, 0);
      beacon.position.set(spec.r, 0, 0);
      ring.add(beacon);
      globeGroup.add(ring);
      orbitalRings.push(ring);
    });

    const arcPairs: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(1.2, 0.9, 0.8), new THREE.Vector3(-1.1, 0.7, 1.0)],
      [new THREE.Vector3(-0.9, -0.8, 1.2), new THREE.Vector3(1.3, -0.4, 0.95)],
      [new THREE.Vector3(0.2, 1.45, 0.8), new THREE.Vector3(0.95, -1.1, -0.85)],
      [new THREE.Vector3(-1.35, 0.3, -0.9), new THREE.Vector3(0.4, 1.1, 1.2)],
      [new THREE.Vector3(0.8, 0.5, -1.35), new THREE.Vector3(-0.7, -1.1, -1.0)],
    ];
    const pulses: { curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; speed: number; offset: number }[] = [];

    arcPairs.forEach(([rawStart, rawEnd], index) => {
      const start = rawStart.clone().normalize().multiplyScalar(radius * 1.02);
      const end = rawEnd.clone().normalize().multiplyScalar(radius * 1.02);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(radius * 1.38);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
      const lineMat = new THREE.LineBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.42 });
      geometries.push(lineGeo);
      materials.push(lineMat);
      globeGroup.add(new THREE.Line(lineGeo, lineMat));

      [start, end].forEach((point) => {
        const nodeGeo = new THREE.SphereGeometry(0.032 * scale, 10, 10);
        const nodeMat = new THREE.MeshBasicMaterial({ color: 0xfdba74 });
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        geometries.push(nodeGeo);
        materials.push(nodeMat);
        node.position.copy(point);
        globeGroup.add(node);
      });

      const pulseGeo = new THREE.SphereGeometry(0.046 * scale, 12, 12);
      const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      const glowGeo = new THREE.SphereGeometry(0.11 * scale, 12, 12);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      });
      const pulseGlow = new THREE.Mesh(glowGeo, glowMat);
      pulse.add(pulseGlow);
      geometries.push(pulseGeo, glowGeo);
      materials.push(pulseMat, glowMat);
      globeGroup.add(pulse);
      pulses.push({ curve, mesh: pulse, speed: 0.36 + index * 0.07, offset: index * 0.21 });
    });

    const dustCount = 180;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let index = 0; index < dustPositions.length; index += 3) {
      dustPositions[index] = (Math.random() - 0.5) * 9.5;
      dustPositions[index + 1] = (Math.random() - 0.5) * 7.5;
      dustPositions[index + 2] = (Math.random() - 0.5) * 6.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xfdba74, size: 0.024, transparent: true, opacity: 0.45 });
    geometries.push(dustGeo);
    materials.push(dustMat);
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    const onMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = (((event.clientX - rect.left) / rect.width) * 2 - 1) * 0.35;
      targetMouse.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1) * 0.25;
    };
    const onMouseLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };
    container.addEventListener("mousemove", onMouseMove);
    container.addEventListener("mouseleave", onMouseLeave);

    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (!nextWidth || !nextHeight) return;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    });
    resizeObserver.observe(container);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frameId = 0;
    let visible = true;
    const startTime = performance.now();
    const renderFrame = () => {
      if (!visible) return;
      const time = (performance.now() - startTime) / 1000;
      if (!reduceMotion) {
        currentMouse.x += (targetMouse.x - currentMouse.x) * 0.04;
        currentMouse.y += (targetMouse.y - currentMouse.y) * 0.04;
        globeGroup.rotation.y = time * 0.2 + currentMouse.x;
        globeGroup.rotation.x = 0.14 - currentMouse.y + Math.sin(time * 0.32) * 0.025;
        globeGroup.position.y = (variant === "auth" ? -0.1 : 0) + Math.sin(time * 0.48) * 0.055;
        const breathingScale = 1 + Math.sin(time * 0.7) * 0.012;
        globeGroup.scale.setScalar(breathingScale);
        orbitalRings.forEach((ring, index) => {
          ring.rotation.z = time * (0.3 + index * 0.16) * (index % 2 === 0 ? 1 : -1);
        });
        pulses.forEach((pulse) => {
          pulse.mesh.position.copy(pulse.curve.getPointAt((time * pulse.speed + pulse.offset) % 1));
        });
        dustPoints.rotation.y = -time * 0.02;
      }
      renderer.render(scene, camera);
      if (!reduceMotion) frameId = requestAnimationFrame(renderFrame);
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frameId) renderFrame();
      if (!visible && frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });
    visibilityObserver.observe(container);
    renderFrame();

    return () => {
      cancelAnimationFrame(frameId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("mouseleave", onMouseLeave);
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
    };
  }, [variant]);

  return <div ref={containerRef} className={`relative h-full w-full ${className}`} aria-hidden="true" />;
}
