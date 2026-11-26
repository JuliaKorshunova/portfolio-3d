let _loaderPromise = null;

function getLoader() {
  if (_loaderPromise) return _loaderPromise;

  _loaderPromise = (async () => {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js');

    // Настраиваем Draco-декодер — необходим для моделей,
    // обработанных через gltf-pipeline с алгоритмом Draco (lvl 7)
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    dracoLoader.preload(); // предзагружаем декодер один раз

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    return loader;
  })();

  return _loaderPromise;
}

async function loadGLB(url) {
  const loader = await getLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene), // возвращаем только корневой объект сцены
      undefined,                      // onProgress не используется
      (err) => reject(err)
    );
  });
}

export async function loadModel(url) {
  // blob URL не имеет расширения — пропускаем проверку, грузим напрямую
  if (url.startsWith('blob:')) {
    return loadGLB(url);
  }

  const ext = url.split('?')[0].split('.').pop().toLowerCase();
  if (ext !== 'glb') {
    throw new Error(`Неподдерживаемый формат файла: .${ext}. Допускается только GLB.`);
  }

  return loadGLB(url);
}