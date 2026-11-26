import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../constants/routes';
import styles from './LandingPage.module.css';

export default function LandingPage() {
  const canvasRef = useRef();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Эффект для 3D куба без тени
  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    const w = container.clientWidth;
    const h = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // renderer.shadowMap.enabled = false; // Тени выключены (по умолчанию false)
    container.appendChild(renderer.domElement);
    camera.position.set(0, 0.5, 4);

    // Куб (без тени)
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.6, 1.6),
      new THREE.MeshPhongMaterial({
        color: 0x00cfff, emissive: 0x0050aa,
        specular: 0xffffff, shininess: 80,
        transparent: true, opacity: 0.92,
      })
    );
    // Убираем все настройки теней
    // cube.castShadow = false;
    // cube.receiveShadow = false;
    scene.add(cube);

    // Света (без теней)
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const l1 = new THREE.DirectionalLight(0x00aaff, 2);
    l1.position.set(-3, 3, 3);
    scene.add(l1);
    const l2 = new THREE.DirectionalLight(0x8833ff, 1.2);
    l2.position.set(3, -2, -2);
    scene.add(l2);
    const l3 = new THREE.PointLight(0x00ffcc, 1, 10);
    l3.position.set(0, 2, 2);
    scene.add(l3);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 8;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2;

    let timer = null;
    const onDown = () => { controls.autoRotate = false; clearTimeout(timer); };
    const onUp = () => { timer = setTimeout(() => { controls.autoRotate = true; }, 2000); };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w2 = container.clientWidth;
      const h2 = container.clientHeight;
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
      renderer.setSize(w2, h2);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(timer);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className={styles.page}>
      {!user && (
        <nav className={styles.navbar}>
          <div className={styles.navLogo} onClick={() => navigate('/')}>
            <div className={styles.navLogoIcon}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="white" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
              </svg>
            </div>
            <span className={styles.navLogoText}>3D-Портфолио</span>
          </div>
        </nav>
      )}

      <div className={styles.heroWrapper}>
        <div className={`${styles.hero} ${user ? styles.heroAuth : ''}`}>
          <div className={styles.heroLeft}>
            <h1 className={styles.heroTitle}>
              Портфолио студентов&nbsp;с <span>интерактивными</span> 3D-моделями
            </h1>
            <p className={styles.heroDesc}>
              Студенты загружают 3D-модели и&nbsp;дополнительные презентационные материалы,
              преподаватели изучают. Просматривайте 3D-модели прямо в&nbsp;браузере&nbsp;—
              вращайте, приближайте.
            </p>
            {!user && (
              <button className={styles.heroBtn} onClick={() => navigate(ROUTES.LOGIN)}>
                Войти в систему
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          <div className={styles.heroRight}>
            <div ref={canvasRef} className={styles.canvas3d} />
          </div>
        </div>
      </div>
    </div>
  );
}
