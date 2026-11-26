import React, { useEffect, useRef, useState } from 'react';
import styles from './ModelViewer.module.css';
import { loadModel } from './loaders/modelLoader';

// Иконка ошибки
const ICONS = {
  error: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
      strokeWidth={1.8} stroke="currentColor" width="26" height="26">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M12 9v3.75m0 3.75h.007v.008H12v-.008Zm8.25-.75a8.25 8.25 0 1 1-16.5 0 8.25 8.25 0 0 1 16.5 0Z" />
    </svg>
  ),
};

export default function ModelViewer({ modelUrl, style = {}, onPreviewReady }) {
  const containerRef = useRef();
  const sceneRef = useRef(null);
  const onPreviewReadyRef = useRef(onPreviewReady);
  useEffect(() => { onPreviewReadyRef.current = onPreviewReady; }, [onPreviewReady]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!modelUrl) { setLoading(false); return; }

    let cancelled = false;

    async function init() {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');

      const container = containerRef.current;
      if (!container || cancelled) return;

      const w = container.clientWidth  || 600;
      const h = container.clientHeight || 420;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#2d5099');

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        alpha: true,
      });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      container.appendChild(renderer.domElement);

      const camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 1000);

      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
      const d1 = new THREE.DirectionalLight(0xffffff, 1.5);
      d1.position.set(5, 10, 7); scene.add(d1);
      const d2 = new THREE.DirectionalLight(0xffffff, 0.6);
      d2.position.set(-5, 4, -5); scene.add(d2);
      const d3 = new THREE.DirectionalLight(0xffffff, 0.3);
      d3.position.set(0, -4, 0); scene.add(d3);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x111111, 0.4));

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.04;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 1.2;
      controls.enableZoom = true;
      controls.enablePan = false;
      controls.minDistance = 0.5;
      controls.maxDistance = 50;

      let autoTimer = null;
      renderer.domElement.addEventListener('pointerdown', () => {
        controls.autoRotate = false;
        clearTimeout(autoTimer);
      });
      renderer.domElement.addEventListener('pointerup', () => {
        autoTimer = setTimeout(() => { controls.autoRotate = true; }, 2000);
      });

      try {
        const model = await loadModel(modelUrl);
        if (cancelled) return;

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2.0 / maxDim;
        model.scale.setScalar(scale);
        model.position.sub(center.multiplyScalar(scale));
        scene.add(model);

        const dist = 2.0 * 1.9;
        camera.position.set(dist * 0.65, dist * 0.40, dist * 0.65);
        controls.target.set(0, 0, 0);
        controls.update();

        setTimeout(() => { if (!cancelled) controls.autoRotate = true; }, 100);

        setLoading(false);
        setError('');

        // Генерация превью (постера) модели
        if (onPreviewReadyRef.current && !cancelled) {
          setTimeout(() => {
            if (cancelled) return;

            const pw = 800, ph = 450;
            const savedAspect = camera.aspect;
            camera.aspect = pw / ph;
            camera.updateProjectionMatrix();
            renderer.setSize(pw, ph);

            controls.autoRotate = false;
            controls.update();

            const pc = document.createElement('canvas');
            pc.width = pw; pc.height = ph;
            const ctx = pc.getContext('2d');
            const pg = ctx.createLinearGradient(0, 0, pw, ph);
            pg.addColorStop(0,   '#1e3a6e');
            pg.addColorStop(0.5, '#2d5099');
            pg.addColorStop(1,   '#1a2f5e');
            ctx.fillStyle = pg;
            ctx.fillRect(0, 0, pw, ph);

            const savedBg = scene.background;
            scene.background = null;
            renderer.render(scene, camera);
            ctx.drawImage(renderer.domElement, 0, 0, pw, ph);
            scene.background = savedBg;

            const rw = container.clientWidth;
            const rh = container.clientHeight || rw * (9/16);
            camera.aspect = savedAspect;
            camera.updateProjectionMatrix();
            renderer.setSize(rw, rh);
            controls.autoRotate = true;
            renderer.render(scene, camera);

            // Конвертируем canvas в Blob и вызываем колбэк
            pc.toBlob(blob => {
              if (blob && !cancelled) onPreviewReadyRef.current?.(blob);
            }, 'image/jpeg', 0.92);
          }, 1500);
        }

      } catch (err) {
        if (!cancelled) {
          setError('Не удалось загрузить модель');
          setLoading(false);
        }
        return;
      }

      let animId;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const updateSize = () => {
        const w2 = container.clientWidth;
        const h2 = container.clientHeight;
        if (!w2 || !h2) return;
        camera.aspect = w2 / h2;
        camera.updateProjectionMatrix();
        renderer.setSize(w2, h2);
        renderer.render(scene, camera);
      };

      const resizeObserver = new ResizeObserver(() => {
        requestAnimationFrame(updateSize);
      });
      resizeObserver.observe(container);
      window.addEventListener('resize', updateSize);

      sceneRef.current = {
        dispose: () => {
          cancelAnimationFrame(animId);
          clearTimeout(autoTimer);
          controls.dispose();
          renderer.dispose();
          resizeObserver.disconnect();
          window.removeEventListener('resize', updateSize);
          if (container.contains(renderer.domElement)) {
            container.removeChild(renderer.domElement);
          }
        },
      };
    }

    init();

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [modelUrl]);

  return (
    <div className={styles.wrap} style={style}>
      <div ref={containerRef} className={styles.canvas} />
      {loading && !error && (
        <div className={styles.overlay}>
          <div className={styles.spinner} />
          <span>Загрузка модели...</span>
        </div>
      )}
      {error && (
        <div className={styles.errorOverlay}>
          <span className={styles.errorIcon}>{ICONS.error}</span>
          <span className={styles.errorText}>{error}</span>
        </div>
      )}
    </div>
  );
}