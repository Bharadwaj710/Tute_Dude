import {
  Application,
  Assets,
  BlurFilter,
  Container,
  Graphics,
  Sprite,
  Text,
  TextStyle,
} from "pixi.js";
import { useEffect, useRef } from "react";

const AVATAR_COLORS = [
  0x38bdf8, // light blue
  0x34d399, // emerald
  0xa78bfa, // purple
  0xf472b6, // pink
  0xfacc15, // yellow
  0xf87171, // red
];

function getDeterministicColor(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name = "") {
  const cleanName = String(name).trim().toUpperCase();
  if (cleanName.length <= 2) return cleanName;
  const parts = cleanName.split(" ");
  if (parts.length > 1) {
    return (parts[0][0] + parts[1][0]).substring(0, 2);
  }
  return cleanName.substring(0, 2);
}

function createStarfield(count, world) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * world.width,
      y: Math.random() * world.height,
      radius: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.8 + 0.2,
      speedX: Math.random() * 1.5 + 0.5 // Move Right as requested
    });
  }
  return stars;
}

const MAP_LAYOUT = {
  dropship: {
    x: 120,
    y: 120,
    width: 1160,
    height: 850,
    label: "DROPSHIP",
    labelColor: "#94a3b8",
    labelX: 610,
    labelY: 120,
  },
  skeld: {
    x: 1540,
    y: 110,
    width: 2240,
    height: 1530,
    label: "THE SKELD",
    labelColor: "#38bdf8",
    labelX: 2570,
    labelY: 740,
  },
  bridge: {
    x: 760,
    y: 565,
    width: 900,
    height: 120,
  },
};

function createThrusterFlame(x, y, scale = 1) {
  const group = new Container();
  group.position.set(x, y);

  const glow = new Graphics();
  glow.filters = [new BlurFilter(12)];
  glow.moveTo(0, 0);
  glow.bezierCurveTo(-38 * scale, -14 * scale, -52 * scale, -6 * scale, -74 * scale, 0);
  glow.bezierCurveTo(-52 * scale, 6 * scale, -38 * scale, 14 * scale, 0, 0);
  glow.fill({ color: 0x38bdf8, alpha: 0.2 });

  const outerFlame = new Graphics();
  outerFlame.moveTo(0, 0);
  outerFlame.bezierCurveTo(-26 * scale, -10 * scale, -40 * scale, -4 * scale, -58 * scale, 0);
  outerFlame.bezierCurveTo(-40 * scale, 4 * scale, -26 * scale, 10 * scale, 0, 0);
  outerFlame.fill({ color: 0xf97316, alpha: 0.86 });

  const innerFlame = new Graphics();
  innerFlame.moveTo(0, 0);
  innerFlame.bezierCurveTo(-14 * scale, -5 * scale, -24 * scale, -2 * scale, -34 * scale, 0);
  innerFlame.bezierCurveTo(-24 * scale, 2 * scale, -14 * scale, 5 * scale, 0, 0);
  innerFlame.fill({ color: 0xfef08a, alpha: 0.94 });

  group.addChild(glow);
  group.addChild(outerFlame);
  group.addChild(innerFlame);

  return {
    group,
    glow,
    outerFlame,
    innerFlame,
    pulseSeed: Math.random() * Math.PI * 2
  };
}

async function buildMapLayer() {
  const [dropshipTexture, skeldTexture] = await Promise.all([
    Assets.load("/assets/maps/dropship.png"),
    Assets.load("/assets/maps/skeld.png"),
  ]);

  const mapLayer = new Container();

  const dropshipShadow = new Graphics();
  dropshipShadow.filters = [new BlurFilter(26)];
  dropshipShadow.roundRect(
    MAP_LAYOUT.dropship.x + 18,
    MAP_LAYOUT.dropship.y + 24,
    MAP_LAYOUT.dropship.width,
    MAP_LAYOUT.dropship.height,
    34
  );
  dropshipShadow.fill({ color: 0x020617, alpha: 0.36 });

  const dropshipPlate = new Graphics();
  dropshipPlate.roundRect(
    MAP_LAYOUT.dropship.x - 10,
    MAP_LAYOUT.dropship.y - 10,
    MAP_LAYOUT.dropship.width + 20,
    MAP_LAYOUT.dropship.height + 20,
    36
  );
  dropshipPlate.fill({ color: 0x0b1220, alpha: 0.3 });
  dropshipPlate.stroke({ width: 2, color: 0x7dd3fc, alpha: 0.12 });

  const skeldShadow = new Graphics();
  skeldShadow.filters = [new BlurFilter(28)];
  skeldShadow.roundRect(
    MAP_LAYOUT.skeld.x + 22,
    MAP_LAYOUT.skeld.y + 28,
    MAP_LAYOUT.skeld.width,
    MAP_LAYOUT.skeld.height,
    36
  );
  skeldShadow.fill({ color: 0x020617, alpha: 0.34 });

  const skeldPlate = new Graphics();
  skeldPlate.roundRect(
    MAP_LAYOUT.skeld.x - 12,
    MAP_LAYOUT.skeld.y - 12,
    MAP_LAYOUT.skeld.width + 24,
    MAP_LAYOUT.skeld.height + 24,
    38
  );
  skeldPlate.fill({ color: 0x0b1220, alpha: 0.28 });
  skeldPlate.stroke({ width: 2, color: 0x7dd3fc, alpha: 0.1 });

  const dropshipSprite = new Sprite(dropshipTexture);
  dropshipSprite.position.set(MAP_LAYOUT.dropship.x, MAP_LAYOUT.dropship.y);
  dropshipSprite.width = MAP_LAYOUT.dropship.width;
  dropshipSprite.height = MAP_LAYOUT.dropship.height;
  dropshipSprite.alpha = 0.96;

  const skeldSprite = new Sprite(skeldTexture);
  skeldSprite.position.set(MAP_LAYOUT.skeld.x, MAP_LAYOUT.skeld.y);
  skeldSprite.width = MAP_LAYOUT.skeld.width;
  skeldSprite.height = MAP_LAYOUT.skeld.height;
  skeldSprite.alpha = 0.96;

  const thrusterFlames = [
    createThrusterFlame(MAP_LAYOUT.dropship.x - 6, MAP_LAYOUT.dropship.y + 168, 0.88),
    createThrusterFlame(MAP_LAYOUT.dropship.x - 10, MAP_LAYOUT.dropship.y + 302, 1),
    createThrusterFlame(MAP_LAYOUT.dropship.x - 10, MAP_LAYOUT.dropship.y + 438, 1),
    createThrusterFlame(MAP_LAYOUT.dropship.x - 6, MAP_LAYOUT.dropship.y + 576, 0.88)
  ];

  const bridge = new Graphics();
  bridge.roundRect(
    MAP_LAYOUT.bridge.x,
    MAP_LAYOUT.bridge.y,
    MAP_LAYOUT.bridge.width,
    MAP_LAYOUT.bridge.height,
    14
  );
  bridge.fill({ color: 0x334155, alpha: 0.92 });
  bridge.stroke({ width: 3, color: 0x475569, alpha: 0.9 });

  const bridgeLeftDock = new Graphics();
  bridgeLeftDock.roundRect(
    MAP_LAYOUT.bridge.x - 42,
    MAP_LAYOUT.bridge.y + 8,
    84,
    MAP_LAYOUT.bridge.height - 16,
    12
  );
  bridgeLeftDock.fill({ color: 0x3b4a63, alpha: 0.95 });
  bridgeLeftDock.stroke({ width: 2, color: 0x64748b, alpha: 0.65 });

  const bridgeRightDock = new Graphics();
  bridgeRightDock.roundRect(
    MAP_LAYOUT.bridge.x + MAP_LAYOUT.bridge.width - 18,
    MAP_LAYOUT.bridge.y + 8,
    110,
    MAP_LAYOUT.bridge.height - 16,
    12
  );
  bridgeRightDock.fill({ color: 0x3b4a63, alpha: 0.95 });
  bridgeRightDock.stroke({ width: 2, color: 0x64748b, alpha: 0.65 });

  const bridgeRightDockLabel = new Text({
    text: "WELCOME TO\nSKELD",
    style: new TextStyle({
      fill: "#e0f2fe",
      fontSize: 11,
      fontWeight: "700",
      align: "center",
      letterSpacing: 1.2,
      lineHeight: 14,
    }),
  });
  bridgeRightDockLabel.anchor.set(0.5, 0.5);
  bridgeRightDockLabel.position.set(
    MAP_LAYOUT.bridge.x + MAP_LAYOUT.bridge.width + 36,
    MAP_LAYOUT.bridge.y + MAP_LAYOUT.bridge.height / 2
  );

  const bridgeAura = new Graphics();
  bridgeAura.filters = [new BlurFilter(10)];
  bridgeAura.roundRect(
    MAP_LAYOUT.bridge.x - 8,
    MAP_LAYOUT.bridge.y + 20,
    MAP_LAYOUT.bridge.width + 24,
    MAP_LAYOUT.bridge.height - 40,
    16
  );
  bridgeAura.fill({ color: 0x93c5fd, alpha: 0.08 });

  for (let panelX = MAP_LAYOUT.bridge.x + 40; panelX < MAP_LAYOUT.bridge.x + MAP_LAYOUT.bridge.width - 20; panelX += 92) {
    bridge.moveTo(panelX, MAP_LAYOUT.bridge.y + 6);
    bridge.lineTo(panelX, MAP_LAYOUT.bridge.y + MAP_LAYOUT.bridge.height - 6);
  }
  bridge.stroke({ width: 2, color: 0x1e293b, alpha: 0.7 });

  const previewPole = new Graphics();
  previewPole.roundRect(1562, 96, 18, 228, 10);
  previewPole.fill({ color: 0x94a3b8, alpha: 0.78 });
  previewPole.stroke({ width: 2, color: 0xe2e8f0, alpha: 0.22 });

  const previewPoleCap = new Graphics();
  previewPoleCap.roundRect(1557, 86, 28, 18, 8);
  previewPoleCap.fill({ color: 0xcbd5e1, alpha: 0.75 });

  const previewBoard = new Graphics();
  previewBoard.roundRect(1228, 124, 320, 180, 24);
  previewBoard.fill({ color: 0x0f172a, alpha: 0.46 });
  previewBoard.stroke({ width: 2, color: 0x7dd3fc, alpha: 0.22 });

  const previewBoardInner = new Graphics();
  previewBoardInner.roundRect(1240, 136, 296, 156, 18);
  previewBoardInner.fill({ color: 0x0f172a, alpha: 0.22 });
  previewBoardInner.stroke({ width: 1, color: 0xe2e8f0, alpha: 0.08 });

  const previewBracketTop = new Graphics();
  previewBracketTop.roundRect(1534, 160, 28, 10, 6);
  previewBracketTop.fill({ color: 0x64748b, alpha: 0.7 });

  const previewBracketBottom = new Graphics();
  previewBracketBottom.roundRect(1534, 254, 28, 10, 6);
  previewBracketBottom.fill({ color: 0x64748b, alpha: 0.7 });

  const previewGlassShine = new Graphics();
  previewGlassShine.poly([
    1308, 150,
    1346, 150,
    1400, 280,
    1360, 280,
  ]);
  previewGlassShine.fill({ color: 0xe0f2fe, alpha: 0.08 });

  const previewRail = new Graphics();
  previewRail.roundRect(1282, 158, 210, 10, 999);
  previewRail.fill({ color: 0x38bdf8, alpha: 0.18 });

  const previewTitle = new Text({
    text: "PREVIEW BUILD",
    style: new TextStyle({
      fill: "#dbeafe",
      fontSize: 24,
      fontWeight: "700",
      letterSpacing: 1.8,
    }),
  });
  previewTitle.anchor.set(0.5, 0);
  previewTitle.position.set(1388, 184);

  const previewText = new Text({
    text: "This cosmos is a polished mock experience\nwith more upgrades on the way.",
    style: new TextStyle({
      fill: "#cbd5e1",
      fontSize: 16,
      fontWeight: "500",
      lineHeight: 24,
      align: "center",
    }),
  });
  previewText.anchor.set(0.5, 0);
  previewText.position.set(1388, 228);

  const movementHintPanel = new Graphics();
  movementHintPanel.roundRect(520, 560, 430, 94, 22);
  movementHintPanel.fill({ color: 0x0f172a, alpha: 0.42 });
  movementHintPanel.stroke({ width: 2, color: 0x7dd3fc, alpha: 0.18 });

  const movementHintRail = new Graphics();
  movementHintRail.roundRect(548, 578, 170, 8, 999);
  movementHintRail.fill({ color: 0x38bdf8, alpha: 0.16 });

  const movementHintTitle = new Text({
    text: "MOVEMENT",
    style: new TextStyle({
      fill: "#bae6fd",
      fontSize: 14,
      fontWeight: "700",
      letterSpacing: 2.4,
    }),
  });
  movementHintTitle.anchor.set(0.5, 0);
  movementHintTitle.position.set(735, 588);

  const movementHintText = new Text({
    text: "Use W A S D or Arrow Keys to move your character",
    style: new TextStyle({
      fill: "#e2e8f0",
      fontSize: 18,
      fontWeight: "600",
      align: "center",
      wordWrap: true,
      wordWrapWidth: 380,
      letterSpacing: 0.4,
      lineHeight: 24,
    }),
  });
  movementHintText.anchor.set(0.5, 0);
  movementHintText.position.set(735, 610);

  const multiTabHintLeft = new Graphics();
  multiTabHintLeft.roundRect(2100, 300, 360, 128, 24);
  multiTabHintLeft.fill({ color: 0x07111d, alpha: 0.42 });
  multiTabHintLeft.stroke({ width: 2, color: 0x22c55e, alpha: 0.16 });

  const multiTabHintLeftRail = new Graphics();
  multiTabHintLeftRail.roundRect(2132, 318, 168, 8, 999);
  multiTabHintLeftRail.fill({ color: 0x4ade80, alpha: 0.14 });

  const multiTabHintLeftTitle = new Text({
    text: "MULTI TAB TEST",
    style: new TextStyle({
      fill: "#dcfce7",
      fontSize: 14,
      fontWeight: "700",
      letterSpacing: 2,
    }),
  });
  multiTabHintLeftTitle.anchor.set(0.5, 0);
  multiTabHintLeftTitle.position.set(2280, 328);

  const multiTabHintLeftText = new Text({
    text: "Join in another tab",
    style: new TextStyle({
      fill: "#f8fafc",
      fontSize: 22,
      fontWeight: "700",
      align: "center",
      wordWrap: true,
      wordWrapWidth: 300,
      lineHeight: 28,
    }),
  });
  multiTabHintLeftText.anchor.set(0.5, 0);
  multiTabHintLeftText.position.set(2280, 354);

  const multiTabHintRight = new Graphics();
  multiTabHintRight.roundRect(2810, 300, 360, 128, 24);
  multiTabHintRight.fill({ color: 0x07111d, alpha: 0.42 });
  multiTabHintRight.stroke({ width: 2, color: 0x38bdf8, alpha: 0.16 });

  const multiTabHintRightRail = new Graphics();
  multiTabHintRightRail.roundRect(2842, 318, 184, 8, 999);
  multiTabHintRightRail.fill({ color: 0x38bdf8, alpha: 0.14 });

  const multiTabHintRightTitle = new Text({
    text: "REALTIME DEMO",
    style: new TextStyle({
      fill: "#bae6fd",
      fontSize: 14,
      fontWeight: "700",
      letterSpacing: 2,
    }),
  });
  multiTabHintRightTitle.anchor.set(0.5, 0);
  multiTabHintRightTitle.position.set(2990, 328);

  const multiTabHintRightText = new Text({
    text: "Mock another player to see live movement and chat",
    style: new TextStyle({
      fill: "#f8fafc",
      fontSize: 18,
      fontWeight: "700",
      align: "center",
      wordWrap: true,
      wordWrapWidth: 300,
      lineHeight: 24,
    }),
  });
  multiTabHintRightText.anchor.set(0.5, 0);
  multiTabHintRightText.position.set(2990, 354);

  const ambientGlows = new Graphics();
  ambientGlows.filters = [new BlurFilter(24)];
  ambientGlows.circle(590, 615, 85);
  ambientGlows.fill({ color: 0x38bdf8, alpha: 0.05 });
  ambientGlows.circle(980, 715, 110);
  ambientGlows.fill({ color: 0x22c55e, alpha: 0.035 });
  ambientGlows.circle(1530, 562, 55);
  ambientGlows.fill({ color: 0xf8fafc, alpha: 0.06 });

  const bridgeLights = new Graphics();
  for (let lightX = MAP_LAYOUT.bridge.x + 55; lightX < MAP_LAYOUT.bridge.x + MAP_LAYOUT.bridge.width - 30; lightX += 115) {
    bridgeLights.circle(lightX, MAP_LAYOUT.bridge.y + 18, 4);
    bridgeLights.fill({ color: 0x93c5fd, alpha: 0.45 });
  }

  mapLayer.addChild(dropshipShadow);
  mapLayer.addChild(skeldShadow);
  mapLayer.addChild(dropshipPlate);
  mapLayer.addChild(skeldPlate);
  for (const flame of thrusterFlames) {
    mapLayer.addChild(flame.group);
  }
  mapLayer.addChild(bridgeAura);
  mapLayer.addChild(bridge);
  mapLayer.addChild(skeldSprite);
  mapLayer.addChild(bridgeLeftDock);
  mapLayer.addChild(bridgeRightDock);
  mapLayer.addChild(bridgeRightDockLabel);
  mapLayer.addChild(bridgeLights);
  mapLayer.addChild(dropshipSprite);
  mapLayer.addChild(movementHintPanel);
  mapLayer.addChild(movementHintRail);
  mapLayer.addChild(movementHintTitle);
  mapLayer.addChild(movementHintText);
  mapLayer.addChild(multiTabHintLeft);
  mapLayer.addChild(multiTabHintLeftRail);
  mapLayer.addChild(multiTabHintLeftTitle);
  mapLayer.addChild(multiTabHintLeftText);
  mapLayer.addChild(multiTabHintRight);
  mapLayer.addChild(multiTabHintRightRail);
  mapLayer.addChild(multiTabHintRightTitle);
  mapLayer.addChild(multiTabHintRightText);
  mapLayer.addChild(ambientGlows);
  mapLayer.addChild(previewPole);
  mapLayer.addChild(previewPoleCap);
  mapLayer.addChild(previewBoard);
  mapLayer.addChild(previewBoardInner);
  mapLayer.addChild(previewBracketTop);
  mapLayer.addChild(previewBracketBottom);
  mapLayer.addChild(previewGlassShine);
  mapLayer.addChild(previewRail);
  mapLayer.addChild(previewTitle);
  mapLayer.addChild(previewText);

  mapLayer.thrusterFlames = thrusterFlames;

  return mapLayer;
}

function createUserVisual() {
  const group = new Container();
  
  const shadow = new Graphics();
  const glow = new Graphics();
  glow.filters = [new BlurFilter(6)];

  const flame = new Graphics();
  flame.alpha = 0.9;

  const jetpack = new Graphics();
  const avatar = new Graphics();
  
  const initialsLabel = new Text({
    text: "",
    style: new TextStyle({
      fill: "#ffffff",
      fontFamily: "Arial, sans-serif",
      fontSize: 10,
      fontWeight: "bold"
    })
  });
  initialsLabel.anchor.set(0.5, 0.5);
  initialsLabel.y = 5;
  
  const nameLabel = new Text({
    text: "",
    style: new TextStyle({
      fill: "#e2e8f0",
      fontFamily: "Georgia",
      fontSize: 16,
      fontWeight: "600"
    })
  });
  nameLabel.anchor.set(0.5, 0);
  nameLabel.y = 28;

  const typingLabel = new Text({
    text: "...",
    style: new TextStyle({
      fill: "#ffffff",
      fontSize: 16,
      fontWeight: "bold",
      align: "center",
      dropShadow: true,
      dropShadowColor: "#000000",
      dropShadowBlur: 2,
      dropShadowDistance: 0
    })
  });
  typingLabel.anchor.set(0.5, 1);
  typingLabel.y = -30;
  
  const bubbleLabel = new Text({
    text: "",
    style: new TextStyle({
      fill: "#ffffff",
      fontSize: 14,
      wordWrap: true,
      wordWrapWidth: 160,
      align: "center",
      dropShadow: true,
      dropShadowColor: "#000000",
      dropShadowBlur: 3,
      dropShadowDistance: 1
    })
  });
  bubbleLabel.anchor.set(0.5, 1);
  bubbleLabel.y = -35;

  group.addChild(shadow);
  group.addChild(glow);
  group.addChild(flame);
  group.addChild(jetpack);
  group.addChild(avatar);
  group.addChild(initialsLabel);
  group.addChild(nameLabel);
  group.addChild(typingLabel);
  group.addChild(bubbleLabel);

  return {
    group,
    shadow,
    glow,
    flame,
    jetpack,
    avatar,
    initialsLabel,
    nameLabel,
    typingLabel,
    bubbleLabel,
    pulseSeed: Math.random() * Math.PI * 2,
  };
}

function PixiWorld({ activeConnectionIds = [], floatingMessages = [], player, typingUserIds = [], users, world }) {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const host = containerRef.current;

    const handleWheel = (e) => {
      // Prevent page scroll
      e.preventDefault();
      
      if (!sceneRef.current) return;
      
      const delta = e.deltaY;
      const zoomStep = 0.12;
      
      if (delta > 0) {
          sceneRef.current.targetZoom = Math.max(0.4, sceneRef.current.targetZoom - zoomStep);
      } else {
          sceneRef.current.targetZoom = Math.min(2.0, sceneRef.current.targetZoom + zoomStep);
      }
    };

    const setup = async () => {
      const app = new Application();

      await app.init({
        resizeTo: window, // FULLSCREEN TO MONITOR
        antialias: true,
        background: 0x020208
      });

      if (!isMounted || !containerRef.current) {
        app.destroy();
        return;
      }

      const worldContainer = new Container(); // The "Camera" target
      const starLayer = new Graphics(); 
      const mapLayer = await buildMapLayer();
      const auraLayer = new Container();
      const userLayer = new Container();
      const starsData = createStarfield(500, world);
      
      const radiusRing = new Graphics();
      auraLayer.addChild(radiusRing);

      // Add everything that should move with the camera to worldContainer
      worldContainer.addChild(starLayer);
      worldContainer.addChild(mapLayer);
      worldContainer.addChild(auraLayer);
      worldContainer.addChild(userLayer);
      
      app.stage.addChild(worldContainer);
      containerRef.current.appendChild(app.canvas);

      appRef.current = app;
      
      sceneRef.current = { 
        mapLayer,
        worldContainer,
        userLayer, 
        starLayer, 
        starsData, 
        radiusRing, 
        visualsByUserId: new Map(),
        targetZoom: 1.0,
        currentZoom: 1.0
      };

      if (host) {
        host.addEventListener("wheel", handleWheel, { passive: false });
      }

      app.ticker.add((ticker) => {
        const time = Date.now();
        const delta = ticker.deltaTime;
        
        // 0. Smooth Zoom Interpolation
        if (sceneRef.current) {
            const lerpSpeed = 0.15;
            sceneRef.current.currentZoom += (sceneRef.current.targetZoom - sceneRef.current.currentZoom) * lerpSpeed;
            const scale = sceneRef.current.currentZoom;
            worldContainer.scale.set(scale);
        }
        
        const scale = sceneRef.current?.currentZoom || 1;

        // 1. Move Background Starfield (Horizontal Parallax)
        if (sceneRef.current?.starLayer) {
            const { starLayer, starsData } = sceneRef.current;
            starLayer.clear();
            for (const star of starsData) {
                star.x += star.speedX * delta;
                if (star.x > world.width) {
                    star.x = 0;
                }
                starLayer.circle(star.x, star.y, star.radius);
                starLayer.fill({ color: 0xffffff, alpha: star.alpha });
            }
        }

        // 2. Pulse Interaction Aura
        if (sceneRef.current?.radiusRing) {
            sceneRef.current.radiusRing.alpha = 0.1 + Math.sin(time / 500) * 0.08;
        }

        if (sceneRef.current?.visualsByUserId) {
            for (const visual of sceneRef.current.visualsByUserId.values()) {
                const flamePulse = 0.92 + Math.sin(time / 110 + visual.pulseSeed) * 0.12;
                visual.flame.scale.y = flamePulse;
                visual.flame.alpha = 0.7 + Math.sin(time / 140 + visual.pulseSeed) * 0.18;
                visual.shadow.scale.x = 0.96 + Math.sin(time / 170 + visual.pulseSeed) * 0.03;
            }
        }

        if (sceneRef.current?.mapLayer?.thrusterFlames) {
            for (const thruster of sceneRef.current.mapLayer.thrusterFlames) {
                const flameScale = 0.9 + Math.sin(time / 130 + thruster.pulseSeed) * 0.18;
                thruster.group.scale.x = flameScale;
                thruster.group.scale.y = 0.94 + Math.sin(time / 180 + thruster.pulseSeed) * 0.06;
                thruster.glow.alpha = 0.12 + Math.sin(time / 150 + thruster.pulseSeed) * 0.06;
                thruster.outerFlame.alpha = 0.74 + Math.sin(time / 120 + thruster.pulseSeed) * 0.12;
                thruster.innerFlame.alpha = 0.84 + Math.sin(time / 100 + thruster.pulseSeed) * 0.12;
            }
        }

        // 3. CAMERA TRACKING
        // We want the local player to be perfectly centered on the screen
        const currentPlayer = sceneRef.current?.player;
        if (appRef.current && sceneRef.current?.worldContainer && currentPlayer) {
          const { worldContainer } = sceneRef.current;
          const scale = sceneRef.current.currentZoom;
          
          // Apply camera offset (centered on player, considering scale)
          const targetX = app.screen.width / 2 - currentPlayer.x * scale;
          const targetY = app.screen.height / 2 - currentPlayer.y * scale;
          
          worldContainer.position.set(targetX, targetY);
        }
      });
    };

    setup();

    return () => {
      isMounted = false;

      if (host) {
        host.removeEventListener("wheel", handleWheel);
      }

      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }

      sceneRef.current = null;
    };
  }, [world]);

  // Handle player state synchronization
  useEffect(() => {
    if (sceneRef.current) {
        sceneRef.current.player = player;
    }
  }, [player]);

  useEffect(() => {
    if (!player || !sceneRef.current) {
      return;
    }

    const { userLayer, radiusRing, visualsByUserId } = sceneRef.current;
    
    const proximityRadius = world.proximityRadius || 140;
    radiusRing.clear();
    radiusRing.circle(0, 0, proximityRadius);
    radiusRing.stroke({ width: 2, color: 0x38bdf8 }); 
    radiusRing.position.set(player.x, player.y);

    const nextUsers = users.filter(Boolean);
    const nextUserIds = new Set(nextUsers.map((user) => user.userId));

    for (const [userId, visual] of visualsByUserId.entries()) {
      if (nextUserIds.has(userId)) {
        continue;
      }

      userLayer.removeChild(visual.group);
      visualsByUserId.delete(userId);
    }

    for (const user of nextUsers) {
      const isSelf = user.userId === player.userId;
      const isConnected = activeConnectionIds.includes(user.userId);
      const color = isSelf ? 0xf97316 : getDeterministicColor(user.userId);
      
      if (!visualsByUserId.has(user.userId)) {
        const visual = createUserVisual();
        userLayer.addChild(visual.group);
        visualsByUserId.set(user.userId, visual);
      }

      const visual = visualsByUserId.get(user.userId);
      
      visual.shadow.clear();
      visual.shadow.ellipse(0, 22, 17, 7);
      visual.shadow.fill({ color: 0x020617, alpha: 0.32 });

      visual.flame.clear();
      visual.flame.moveTo(-7, 16);
      visual.flame.lineTo(-2, 34);
      visual.flame.lineTo(0, 24);
      visual.flame.lineTo(2, 34);
      visual.flame.lineTo(7, 16);
      visual.flame.closePath();
      visual.flame.fill({ color: 0xf97316, alpha: 0.82 });
      visual.flame.moveTo(-4, 16);
      visual.flame.lineTo(-1, 27);
      visual.flame.lineTo(0, 21);
      visual.flame.lineTo(1, 27);
      visual.flame.lineTo(4, 16);
      visual.flame.closePath();
      visual.flame.fill({ color: 0xfde68a, alpha: 0.9 });

      visual.jetpack.clear();
      visual.jetpack.roundRect(-12, 2, 8, 14, 4);
      visual.jetpack.roundRect(4, 2, 8, 14, 4);
      visual.jetpack.fill({ color: 0x475569, alpha: 0.98 });
      visual.jetpack.roundRect(-11, 4, 6, 5, 3);
      visual.jetpack.roundRect(5, 4, 6, 5, 3);
      visual.jetpack.fill({ color: 0x94a3b8, alpha: 0.55 });

      visual.avatar.clear();
      visual.avatar.roundRect(-13, -18, 26, 31, 10);
      visual.avatar.fill(color);
      visual.avatar.circle(0, -9, 11);
      visual.avatar.fill(color);
      visual.avatar.roundRect(-14, 10, 10, 8, 4);
      visual.avatar.roundRect(4, 10, 10, 8, 4);
      visual.avatar.fill({ color: 0xe2e8f0, alpha: 0.92 });
      visual.avatar.roundRect(-10, -10, 20, 10, 5);
      visual.avatar.fill(0xdbeafe);
      visual.avatar.roundRect(-8, -8, 16, 6, 4);
      visual.avatar.fill(0x334155);
      visual.avatar.roundRect(-10, 0, 20, 9, 4);
      visual.avatar.fill({ color: 0xffffff, alpha: 0.12 });
      
      visual.glow.clear();
      visual.glow.circle(0, -1, 24);
      visual.glow.fill({ color, alpha: 0.2 });
      
      if (isConnected && !isSelf) {
        visual.avatar.stroke({ width: 3, color: 0xfcd34d, alpha: 0.92 });
        visual.glow.fill({ color: 0xfcd34d, alpha: 0.42 });
      } else if (isSelf) {
        visual.avatar.stroke({ width: 2, color: 0xffedd5, alpha: 0.68 });
      } else {
        visual.avatar.stroke({ width: 1, color: 0x475569, alpha: 0.82 });
      }
      
      const isTyping = typingUserIds.includes(user.userId);
      const activeMsg = floatingMessages
        .filter((m) => m.senderId === user.userId && m.expiresAt > Date.now())
        .slice(-1)[0];

      visual.typingLabel.visible = isTyping && !activeMsg;
      if (activeMsg) {
        visual.bubbleLabel.text = activeMsg.text;
        visual.bubbleLabel.visible = true;
      } else {
        visual.bubbleLabel.visible = false;
      }

      visual.initialsLabel.text = getInitials(user.name);
      visual.nameLabel.text = user.name;
      visual.group.position.set(user.x, user.y);
    }
  }, [player, users, activeConnectionIds, floatingMessages, typingUserIds, world]);

  return <div className="pixi-host" ref={containerRef} />;
}

export default PixiWorld;
