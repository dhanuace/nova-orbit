/* ==========================================================================
   NOVA ORBIT — Interactive Three.js 3D Exoplanet, Rings & Starfield
   ========================================================================== */

(function () {
  "use strict";

  const canvas = document.getElementById("hero-canvas");
  if (!canvas || typeof THREE === "undefined") {
    return;
  }

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let scene, camera, renderer;
  let planetMesh, atmosphereMesh, ringMesh, starField, orbitalNodes;
  let targetRotX = 0.22;
  let targetRotY = -0.35;
  let isDragging = false;
  let prevPointerX = 0;
  let prevPointerY = 0;
  let isTabVisible = !document.hidden;
  let isWarpBoosted = false;
  let animationFrameId = null;

  function initScene() {
    scene = new THREE.Scene();

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    updateCameraPosition(width);

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (err) {
      return;
    }

    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x94a3b8, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
    keyLight.position.set(6, 4, 7);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x818cf8, 2.2, 24);
    rimLight.position.set(-6, -3, -4);
    scene.add(rimLight);

    // Procedural Planet Texture via Offscreen Canvas
    const texCanvas = document.createElement("canvas");
    texCanvas.width = 512;
    texCanvas.height = 256;
    const ctx = texCanvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.35, "#0284c7");
    grad.addColorStop(0.68, "#1e3a8a");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle atmospheric cloud/continent bands
    ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
    for (let i = 0; i < 28; i++) {
      const bx = (i * 73) % 512;
      const by = 24 + ((i * 41) % 208);
      const bw = 36 + (i % 5) * 22;
      const bh = 6 + (i % 3) * 5;
      ctx.beginPath();
      ctx.ellipse(bx, by, bw, bh, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    const planetTexture = new THREE.CanvasTexture(texCanvas);
    planetTexture.wrapS = THREE.RepeatWrapping;
    planetTexture.wrapT = THREE.ClampToEdgeWrapping;

    // Exoplanet Sphere
    const planetGeo = new THREE.SphereGeometry(2.05, 64, 64);
    const planetMat = new THREE.MeshStandardMaterial({
      map: planetTexture,
      roughness: 0.55,
      metalness: 0.15
    });
    planetMesh = new THREE.Mesh(planetGeo, planetMat);
    scene.add(planetMesh);

    // Fresnel-like Outer Glow Shell
    const atmosGeo = new THREE.SphereGeometry(2.19, 48, 48);
    const atmosMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      wireframe: false
    });
    atmosphereMesh = new THREE.Mesh(atmosGeo, atmosMat);
    planetMesh.add(atmosphereMesh);

    // Orbital Ring
    const ringGeo = new THREE.RingGeometry(2.65, 3.45, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34
    });
    ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.42;
    ringMesh.rotation.y = 0.18;
    planetMesh.add(ringMesh);

    // Orbiting Waypoint Nodes
    orbitalNodes = new THREE.Group();
    const nodeGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 3.05, 0, Math.sin(angle) * 3.05);
      orbitalNodes.add(node);
    }
    ringMesh.add(orbitalNodes);

    // Particle Starfield
    const starCount = 1200;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 42;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 32;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 32 - 4;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.085,
      transparent: true,
      opacity: 0.85
    });
    starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    bindEvents();
    renderFrame();
    startLoop();
  }

  function updateCameraPosition(width) {
    if (!camera) return;
    if (width < 768) {
      camera.position.set(0, 0.8, 9.2);
    } else if (width < 1100) {
      camera.position.set(-1.3, 0.3, 7.6);
    } else {
      camera.position.set(-2.2, 0.15, 7.2);
    }
  }

  function bindEvents() {
    window.addEventListener("pointermove", function (e) {
      if (prefersReducedMotion) return;
      if (isDragging) {
        const dx = e.clientX - prevPointerX;
        const dy = e.clientY - prevPointerY;
        targetRotY += dx * 0.008;
        targetRotX += dy * 0.008;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        return;
      }
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = -0.35 + nx * 0.55;
      targetRotX = 0.22 - ny * 0.38;
    });

    canvas.addEventListener("pointerdown", function (e) {
      isDragging = true;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
    });

    window.addEventListener("pointerup", function () {
      isDragging = false;
    });

    window.addEventListener("resize", handleResize);

    document.addEventListener("visibilitychange", function () {
      isTabVisible = !document.hidden;
      if (isTabVisible && !prefersReducedMotion) {
        startLoop();
      } else {
        stopLoop();
      }
    });

    // Expose warp boost hook for Easter Egg
    window.NovaOrbitScene = {
      setWarpMode: function (active) {
        isWarpBoosted = Boolean(active);
        if (starField && starField.material) {
          starField.material.color.setHex(isWarpBoosted ? 0x38bdf8 : 0xe2e8f0);
          starField.material.size = isWarpBoosted ? 0.13 : 0.085;
        }
        if (ringMesh && ringMesh.material) {
          ringMesh.material.color.setHex(isWarpBoosted ? 0xf59e0b : 0x818cf8);
        }
        renderFrame();
      }
    };
  }

  function handleResize() {
    if (!renderer || !camera || !canvas) return;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    updateCameraPosition(width);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderFrame();
  }

  function renderFrame() {
    if (!renderer || !scene || !camera) return;

    const speedMult = isWarpBoosted ? 4.2 : 1;

    if (planetMesh) {
      planetMesh.rotation.y += 0.0022 * speedMult;
      planetMesh.rotation.x += (targetRotX - planetMesh.rotation.x) * 0.06;
      planetMesh.rotation.z += (targetRotY - planetMesh.rotation.z) * 0.04;
    }

    if (orbitalNodes) {
      orbitalNodes.rotation.z += 0.008 * speedMult;
    }

    if (starField) {
      starField.rotation.y += 0.0004 * speedMult;
      starField.rotation.x = targetRotX * 0.15;
    }

    renderer.render(scene, camera);
  }

  function loop() {
    if (!isTabVisible || prefersReducedMotion) {
      animationFrameId = null;
      return;
    }
    renderFrame();
    animationFrameId = window.requestAnimationFrame(loop);
  }

  function startLoop() {
    if (animationFrameId !== null || !isTabVisible || prefersReducedMotion) return;
    animationFrameId = window.requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (animationFrameId !== null) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  window.addEventListener("beforeunload", function () {
    stopLoop();
    if (renderer) {
      renderer.dispose();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScene);
  } else {
    initScene();
  }
})();