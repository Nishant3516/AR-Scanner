import React, { useState, useEffect, useRef } from 'react';
import { Camera, Info, RotateCcw } from 'lucide-react';

export default function ARMenuViewer() {
  const [arSupported, setArSupported] = useState(null);
  const [arActive, setArActive] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);
  const [message, setMessage] = useState('');
  const canvasRef = useRef(null);
  const sessionRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const reticleRef = useRef(null);
  const hitTestSourceRef = useRef(null);
  const placedModelsRef = useRef([]);

  const menuItems = [
    { id: 1, name: 'Gourmet Burger', price: '$15.99', color: '#8B4513' },
    { id: 2, name: 'Pasta Carbonara', price: '$12.99', color: '#F4A460' },
    { id: 3, name: 'Caesar Salad', price: '$9.99', color: '#90EE90' },
    { id: 4, name: 'Chocolate Cake', price: '$7.99', color: '#D2691E' }
  ];

  useEffect(() => {
    checkARSupport();
  }, []);

  const checkARSupport = async () => {
    if ('xr' in navigator) {
      try {
        const supported = await navigator.xr.isSessionSupported('immersive-ar');
        setArSupported(supported);
        if (!supported) {
          setMessage('AR not supported on this device. Try Android Chrome on a compatible device.');
        }
      } catch (err) {
        setArSupported(false);
        setMessage('WebXR not available. Please use a compatible browser.');
      }
    } else {
      setArSupported(false);
      setMessage('WebXR not available. Please use a compatible browser.');
    }
  };

  const initializeThreeJS = () => {
    const canvas = canvasRef.current;
    
    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.01, 20);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ 
      canvas, 
      alpha: true,
      antialias: true
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true;
    rendererRef.current = renderer;

    // Lighting
    const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
    light.position.set(0.5, 1, 0.25);
    scene.add(light);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(0, 5, 5);
    scene.add(directionalLight);

    // Create reticle (targeting indicator)
    const reticleGeometry = new THREE.RingGeometry(0.15, 0.2, 32).rotateX(-Math.PI / 2);
    const reticleMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const reticle = new THREE.Mesh(reticleGeometry, reticleMaterial);
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);
    reticleRef.current = reticle;
  };

  const createFoodModel = (dishId) => {
    const group = new THREE.Group();
    
    // Create different models based on dish type
    switch(dishId) {
      case 1: // Burger
        // Bun top
        const bunTop = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xD2691E })
        );
        bunTop.position.y = 0.15;
        group.add(bunTop);
        
        // Patty
        const patty = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.05, 32),
          new THREE.MeshStandardMaterial({ color: 0x8B4513 })
        );
        patty.position.y = 0.08;
        group.add(patty);
        
        // Bun bottom
        const bunBottom = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.06, 32),
          new THREE.MeshStandardMaterial({ color: 0xD2691E })
        );
        bunBottom.position.y = 0.03;
        group.add(bunBottom);
        break;

      case 2: // Pasta
        // Plate
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.18, 0.03, 32),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF })
        );
        plate.position.y = 0.015;
        group.add(plate);
        
        // Pasta pile
        for (let i = 0; i < 8; i++) {
          const noodle = new THREE.Mesh(
            new THREE.TorusGeometry(0.08, 0.015, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0xF4A460 })
          );
          noodle.position.set(
            (Math.random() - 0.5) * 0.1,
            0.04 + i * 0.015,
            (Math.random() - 0.5) * 0.1
          );
          noodle.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
          );
          group.add(noodle);
        }
        break;

      case 3: // Salad
        // Bowl
        const bowl = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide })
        );
        bowl.position.y = 0.09;
        group.add(bowl);
        
        // Lettuce pieces
        for (let i = 0; i < 12; i++) {
          const leaf = new THREE.Mesh(
            new THREE.SphereGeometry(0.04, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0x90EE90 })
          );
          const angle = (i / 12) * Math.PI * 2;
          leaf.position.set(
            Math.cos(angle) * 0.08,
            0.12 + Math.random() * 0.04,
            Math.sin(angle) * 0.08
          );
          group.add(leaf);
        }
        break;

      case 4: // Cake
        // Cake base
        const cakeBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.08, 32),
          new THREE.MeshStandardMaterial({ color: 0xD2691E })
        );
        cakeBase.position.y = 0.04;
        group.add(cakeBase);
        
        // Frosting
        const frosting = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.02, 32),
          new THREE.MeshStandardMaterial({ color: 0x8B4513 })
        );
        frosting.position.y = 0.09;
        group.add(frosting);
        
        // Cherry on top
        const cherry = new THREE.Mesh(
          new THREE.SphereGeometry(0.02, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xFF0000 })
        );
        cherry.position.y = 0.12;
        group.add(cherry);
        break;
    }
    
    group.scale.set(0.5, 0.5, 0.5);
    return group;
  };

  const startAR = async () => {
    if (!selectedDish) {
      setMessage('Please select a dish first!');
      return;
    }

    try {
      initializeThreeJS();
      
      const session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: document.body }
      });
      
      sessionRef.current = session;
      setArActive(true);
      setMessage('Point at a flat surface and tap to place your dish');

      await rendererRef.current.xr.setSession(session);

      const viewerSpace = await session.requestReferenceSpace('viewer');
      hitTestSourceRef.current = await session.requestHitTestSource({ space: viewerSpace });

      session.addEventListener('select', onSelect);
      session.addEventListener('end', onSessionEnd);

      rendererRef.current.setAnimationLoop(render);
    } catch (err) {
      console.error('Error starting AR:', err);
      setMessage('Failed to start AR. Make sure you granted camera permissions.');
      setArActive(false);
    }
  };

  const onSelect = () => {
    if (reticleRef.current.visible) {
      const model = createFoodModel(selectedDish);
      reticleRef.current.matrix.decompose(model.position, model.quaternion, model.scale);
      model.scale.multiplyScalar(0.5);
      sceneRef.current.add(model);
      placedModelsRef.current.push(model);
      
      setMessage(`${menuItems.find(item => item.id === selectedDish).name} placed! Tap again to place more.`);
    }
  };

  const render = (timestamp, frame) => {
    if (frame) {
      const referenceSpace = rendererRef.current.xr.getReferenceSpace();
      const hitTestSource = hitTestSourceRef.current;

      if (hitTestSource) {
        const hitTestResults = frame.getHitTestResults(hitTestSource);

        if (hitTestResults.length > 0) {
          const hit = hitTestResults[0];
          const pose = hit.getPose(referenceSpace);

          reticleRef.current.visible = true;
          reticleRef.current.matrix.fromArray(pose.transform.matrix);
        } else {
          reticleRef.current.visible = false;
        }
      }

      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  };

  const onSessionEnd = () => {
    sessionRef.current = null;
    hitTestSourceRef.current = null;
    setArActive(false);
    setMessage('AR session ended');
    
    // Clean up placed models
    placedModelsRef.current.forEach(model => {
      sceneRef.current.remove(model);
    });
    placedModelsRef.current = [];
  };

  const stopAR = () => {
    if (sessionRef.current) {
      sessionRef.current.end();
    }
  };

  const resetSelection = () => {
    setSelectedDish(null);
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      
      <div className="relative z-10 p-6">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-6 text-white">
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Camera size={28} />
                AR Menu Viewer
              </h1>
              <p className="text-orange-100 text-sm mt-1">
                View dishes in 3D on your table
              </p>
            </div>

            {/* Info Banner */}
            {!arActive && (
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 m-4">
                <div className="flex items-start gap-3">
                  <Info className="text-blue-500 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">How it works:</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs">
                      <li>Select a dish from the menu below</li>
                      <li>Tap "View in AR" to start camera</li>
                      <li>Point at a flat surface (like a table)</li>
                      <li>Tap the screen to place the 3D model</li>
                    </ol>
                  </div>
                </div>
              </div>
            )}

            {/* Status Message */}
            {message && (
              <div className={`mx-4 mt-4 p-3 rounded-lg text-sm ${
                message.includes('not supported') || message.includes('Failed') 
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-green-50 text-green-700 border border-green-200'
              }`}>
                {message}
              </div>
            )}

            {/* Menu Items */}
            {!arActive && (
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-800">Select a Dish</h2>
                  {selectedDish && (
                    <button
                      onClick={resetSelection}
                      className="flex items-center gap-1 text-sm text-orange-600 hover:text-orange-700"
                    >
                      <RotateCcw size={16} />
                      Reset
                    </button>
                  )}
                </div>
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedDish(item.id);
                      setMessage(`${item.name} selected! Tap "View in AR" to continue.`);
                    }}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                      selectedDish === item.id
                        ? 'border-orange-500 bg-orange-50 shadow-md'
                        : 'border-gray-200 bg-white hover:border-orange-300 hover:shadow'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-12 h-12 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div>
                          <div className="font-semibold text-gray-800">{item.name}</div>
                          <div className="text-sm text-gray-600">{item.price}</div>
                        </div>
                      </div>
                      {selectedDish === item.id && (
                        <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* AR Controls */}
            <div className="p-6 pt-0">
              {!arActive ? (
                <button
                  onClick={startAR}
                  disabled={arSupported === false || !selectedDish}
                  className={`w-full py-4 rounded-xl font-semibold text-white transition-all ${
                    arSupported === false || !selectedDish
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-gradient-to-r from-orange-500 to-red-500 hover:shadow-lg active:scale-95'
                  }`}
                >
                  {arSupported === false 
                    ? 'AR Not Supported' 
                    : !selectedDish
                    ? 'Select a Dish First'
                    : 'View in AR'}
                </button>
              ) : (
                <button
                  onClick={stopAR}
                  className="w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all active:scale-95"
                >
                  Exit AR
                </button>
              )}
            </div>
          </div>

          {/* Browser Compatibility Note */}
          {arSupported === false && (
            <div className="mt-4 p-4 bg-white rounded-xl shadow text-sm text-gray-600">
              <p className="font-semibold mb-2">AR Requirements:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Android device with ARCore support</li>
                <li>Google Chrome browser (latest version)</li>
                <li>Camera permissions granted</li>
              </ul>
              <p className="mt-2 text-xs text-gray-500">
                iOS support is limited. Consider using a native app for iOS devices.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}