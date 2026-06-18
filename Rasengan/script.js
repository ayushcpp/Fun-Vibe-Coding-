// GLSL Shaders
const VertexShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const CoreFragmentShader = `
    uniform float time;
    uniform vec3 color;
    uniform float opacity;
    uniform int themeType;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    float hash(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p.xyz, p.yzx + 19.19);
        return fract(p.x * p.y * p.z);
    }
    float noise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
    }
    float fbm(vec3 p) {
        float v=0.0; float a=0.5;
        for(int i=0;i<4;i++){v+=a*noise(p);p*=2.02;a*=0.5;}
        return v;
    }
    void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.8);
        vec3 noiseCoords = normal * 2.5 + vec3(0.0, 0.0, time * 1.8);
        float n = fbm(noiseCoords);
        
        vec3 energyColor;
        float alpha;
        
        if (themeType == 1) {
            float flame = fbm(normal * 3.0 + vec3(0.0, -time * 3.5, time * 1.2));
            float flame2 = fbm(normal * 6.0 + vec3(time * 2.0, -time * 5.0, 0.0));
            float f = flame * 0.7 + flame2 * 0.3;
            vec3 fireBlack = vec3(0.0, 0.0, 0.0);
            vec3 fireRed = vec3(0.85, 0.05, 0.0);
            vec3 fireOrange = vec3(1.0, 0.38, 0.0);
            vec3 fireYellow = vec3(1.0, 0.9, 0.1);
            vec3 fireWhite = vec3(1.0, 1.0, 0.95);
            energyColor = mix(fireBlack, fireRed, smoothstep(0.0, 0.25, f));
            energyColor = mix(energyColor, fireOrange, smoothstep(0.2, 0.5, f));
            energyColor = mix(energyColor, fireYellow, smoothstep(0.45, 0.7, f));
            energyColor = mix(energyColor, fireWhite, smoothstep(0.65, 0.9, f));
            energyColor += fireOrange * fresnel * 2.8;
            energyColor += fireYellow * pow(fresnel, 3.0) * 1.5;
            alpha = clamp(fresnel * 0.85 + f * 0.7, 0.0, 1.0);
        } else {
            energyColor = color * (0.35 + n * 0.85);
            energyColor += vec3(1.0) * pow(n, 3.0) * 0.7;
            energyColor += color * fresnel * 2.0;
            alpha = clamp(fresnel * 0.9 + (1.0 - fresnel) * (0.2 + n * 0.6), 0.0, 1.0);
        }
        
        gl_FragColor = vec4(energyColor, alpha * opacity);
    }
`;

const OuterVertexShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    uniform float time;
    uniform float instability;
    uniform int themeType;
    float hash(vec3 p) { p=fract(p*vec3(443.8975,397.2973,491.1871)); p+=dot(p.xyz,p.yzx+19.19); return fract(p.x*p.y*p.z); }
    float noise(vec3 p) {
        vec3 i=floor(p); vec3 f=fract(p); vec3 u=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
    }
    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        float n = noise(position * 2.0 + vec3(0.0, 0.0, time * 3.5));
        float fireDisplace = 0.0;
        if (themeType == 1) {
            float upFire = noise(position * 4.0 + vec3(0.0, -time * 5.0, time));
            float yFactor = clamp(position.y * 0.5 + 0.5, 0.0, 1.0);
            fireDisplace = upFire * yFactor * 0.35 * instability;
        }
        vec3 deformed = position + normal * (n * 0.09 + fireDisplace) * instability;
        vec4 mvPosition = modelViewMatrix * vec4(deformed, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const OuterFragmentShader = `
    uniform float time;
    uniform vec3 color;
    uniform float opacity;
    uniform int themeType;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    float hash(vec3 p) { p=fract(p*vec3(443.8975,397.2973,491.1871)); p+=dot(p.xyz,p.yzx+19.19); return fract(p.x*p.y*p.z); }
    float noise(vec3 p) {
        vec3 i=floor(p); vec3 f=fract(p); vec3 u=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
    }
    float fbm(vec3 p) { float v=0.0; float a=0.5; for(int i=0;i<4;i++){v+=a*noise(p);p*=2.02;a*=0.5;} return v; }

    void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

        if (themeType == 1) {
            float angle = time * 4.2;
            mat3 rotY = mat3(cos(angle),0.0,sin(angle), 0.0,1.0,0.0, -sin(angle),0.0,cos(angle));
            vec3 rn = rotY * normal;
            vec3 fc1 = rn * 3.0 + vec3(0.0, -time * 5.0, time * 1.5);
            vec3 fc2 = rn * 6.0 + vec3(time * 1.5, -time * 8.0, -time * 2.0);
            float fireVal = fc1.x * 0.0 + fbm(fc1) * 0.65 + fbm(fc2) * 0.35;
            float streak = sin(rn.x * 28.0 + rn.y * 14.0 - time * 30.0);
            float streak2 = cos(rn.z * 22.0 - rn.y * 18.0 + time * 20.0);
            float streaks = smoothstep(0.3, 0.85, (streak * streak2 * 0.5 + 0.5));
            float total = fireVal * 0.75 + streaks * 0.45;
            vec3 c1 = mix(vec3(0.7,0.0,0.0), vec3(1.0,0.35,0.0), smoothstep(0.2,0.5,total));
            vec3 c2 = mix(c1, vec3(1.0,0.85,0.1), smoothstep(0.45,0.75,total));
            vec3 finalColor = c2 + vec3(1.0,0.95,0.3) * fresnel * 2.5;
            float alpha = total * 0.65 + fresnel * 0.45;
            gl_FragColor = vec4(finalColor, alpha * opacity);
        } else {
            float angle = time * 6.5;
            mat3 rotY = mat3(cos(angle),0.0,sin(angle), 0.0,1.0,0.0, -sin(angle),0.0,cos(angle));
            vec3 rotatedNormal = rotY * normal;
            vec3 wc1 = rotatedNormal * 3.5 + vec3(0.0, rotatedNormal.x * 2.0 + time * 4.0, time * 2.5);
            vec3 wc2 = rotatedNormal * 7.0 - vec3(time * 3.0, rotatedNormal.y * 3.0, -time * 5.0);
            float n1 = fbm(wc1); float n2 = fbm(wc2);
            float streak1 = sin(rotatedNormal.x * 35.0 + rotatedNormal.y * 15.0 - time * 22.0);
            float streak2 = cos(rotatedNormal.z * 35.0 - rotatedNormal.y * 20.0 + time * 18.0);
            float windStreaks = smoothstep(0.4, 0.9, (streak1 * streak2 * 0.5 + 0.5));
            float windVolume = (n1 * 0.65 + n2 * 0.35) * (0.3 + windStreaks * 0.7);
            float spirals = sin(rotatedNormal.x * 12.0 + rotatedNormal.y * 25.0 - time * 12.0);
            spirals = smoothstep(0.65, 0.95, spirals);
            float totalWind = windVolume * 0.8 + spirals * 0.4;
            vec3 windColor = mix(color, vec3(1.0), 0.68 + windStreaks * 0.32);
            vec3 finalColor = windColor * (totalWind * 1.5 + fresnel * 1.8);
            float alpha = totalWind * 0.68 + fresnel * 0.42;
            gl_FragColor = vec4(finalColor, alpha * opacity);
        }
    }
`;

const PointVertexShader = `
    attribute float size;
    varying vec3 vColor;
    uniform float scale;
    uniform float globalSize;
    void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = size * globalSize * (scale / -mvPosition.z);
    }
`;

const PointFragmentShader = `
    varying vec3 vColor;
    uniform float opacity;
    void main() {
        float dist = distance(gl_PointCoord, vec2(0.5));
        if (dist > 0.5) discard;
        float intensity = smoothstep(0.5, 0.05, dist);
        intensity += pow(smoothstep(0.5, 0.0, dist), 4.2) * 0.95;
        gl_FragColor = vec4(vColor, intensity * opacity);
    }
`;

const ShurikenShader = {
  vertexShader: `
        varying vec2 vUv; varying vec3 vPosition; uniform float time; uniform float instability;
        void main() { vUv=uv; vPosition=position; float r=length(position.xy);
            vec3 d=position; d.z+=sin(r*3.14-time*18.0)*0.12*instability;
            vec4 mv=modelViewMatrix*vec4(d,1.0); gl_Position=projectionMatrix*mv; }
    `,
  fragmentShader: `
        varying vec2 vUv; varying vec3 vPosition; uniform float time; uniform vec3 color; uniform float opacity; uniform float instability;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);
            return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
        float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<3;i++){v+=a*noise(p);p*=2.05;a*=0.5;}return v;}
        void main() {
            vec2 p=vPosition.xy; float r=length(p); float theta=atan(p.y,p.x);
            if(r>3.0||r<0.22) discard;
            float spiral=theta-log(r)*1.85-time*40.0; float blades=sin(4.0*spiral);
            float noiseVal=fbm(vec2(theta*3.5,r*4.5-time*12.0));
            float bt=0.08+noiseVal*0.45; float bm=smoothstep(bt-0.12,bt+0.12,blades);
            float rm=smoothstep(0.22,0.72,r)*smoothstep(3.0,1.85,r); float mask=bm*rm;
            if(mask<0.01) discard;
            float wd=sin(r*45.0-time*65.0)*cos(theta*12.0+time*25.0); wd=smoothstep(-0.4,0.4,wd);
            vec3 wc=mix(color,vec3(1.0),0.75+wd*0.25); float glow=pow(rm,2.5)*0.35;
            gl_FragColor=vec4(wc,(mask*0.78+glow)*opacity);
        }
    `
};

// Themes config
const THEMES = {
  wind: {
    name: "Wind Style",
    primary: new THREE.Color(0x00d2ff),
    secondary: new THREE.Color(0x0066ff),
    glowHex: "#00d2ff",
    ambientHex: "radial-gradient(circle, rgba(0,210,255,0.15) 0%, rgba(5,8,17,0) 70%)",
    logoGlow: "0 0 10px #00d2ff",
    rgb: "0,210,255",
    themeType: 0
  },
  fire: {
    name: "Fire Style",
    primary: new THREE.Color(0xff4500),
    secondary: new THREE.Color(0xff8800),
    glowHex: "#ff4500",
    ambientHex: "radial-gradient(circle, rgba(255,69,0,0.25) 0%, rgba(5,8,17,0) 70%)",
    logoGlow: "0 0 12px #ff4500",
    rgb: "255,69,0",
    themeType: 1
  }
};

// Audio controller
class ChakraSoundSystem {
  constructor() {
    this.ctx = null;
    this.humOsc = null;
    this.humGain = null;
    this.windNoise = null;
    this.windGain = null;
    this.shurikenOsc = null;
    this.shurikenGain = null;
    this.enabled = false;
  }
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return;
    }
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = "triangle";
    this.humOsc.frequency.value = 55;
    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 130;
    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.0;
    this.humOsc.connect(humFilter);
    humFilter.connect(this.humGain);
    this.humGain.connect(this.ctx.destination);
    this.humOsc.start();
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
    this.windNoise = this.ctx.createBufferSource();
    this.windNoise.buffer = noiseBuffer;
    this.windNoise.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 700;
    this.windFilter.Q.value = 1.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;
    this.windNoise.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    this.windNoise.start();
    this.shurikenOsc = this.ctx.createOscillator();
    this.shurikenOsc.type = "sine";
    this.shurikenOsc.frequency.value = 1400;
    this.shurikenLfo = this.ctx.createOscillator();
    this.shurikenLfo.type = "sine";
    this.shurikenLfo.frequency.value = 32;
    this.shurikenLfoGain = this.ctx.createGain();
    this.shurikenLfoGain.gain.value = 400;
    this.shurikenGain = this.ctx.createGain();
    this.shurikenGain.gain.value = 0.0;
    this.shurikenLfo.connect(this.shurikenLfoGain);
    this.shurikenLfoGain.connect(this.shurikenOsc.frequency);
    this.shurikenOsc.connect(this.shurikenGain);
    this.shurikenGain.connect(this.ctx.destination);
    this.shurikenOsc.start();
    this.shurikenLfo.start();
  }
  update(charge, speed, mode, globalOpacity) {
    if (!this.ctx) return;
    if (!this.enabled || globalOpacity < 0.05) {
      const now = this.ctx.currentTime;
      this.humGain.gain.setTargetAtTime(0, now, 0.1);
      this.windGain.gain.setTargetAtTime(0, now, 0.1);
      this.shurikenGain.gain.setTargetAtTime(0, now, 0.1);
      return;
    }
    let tH = 0.16, tW = 0.14, tS = 0.0;
    if (mode === "oodama") {
      tH = 0.32;
      tW = 0.22;
    } else if (mode === "shuriken") {
      tH = 0.12;
      tW = 0.32;
      tS = 0.15;
    }
    const f = charge;
    tH *= f * globalOpacity;
    tW *= f * globalOpacity;
    tS *= f * globalOpacity;
    const now = this.ctx.currentTime;
    this.humOsc.frequency.setTargetAtTime(55 * f + (speed - 1.0) * 10, now, 0.1);
    this.windFilter.frequency.setTargetAtTime(700 * f + (speed - 1.0) * 150, now, 0.1);
    this.windFilter.Q.setTargetAtTime(1.8 + f * 0.5, now, 0.15);
    this.shurikenOsc.frequency.setTargetAtTime(1400 * f + (speed - 1.0) * 300, now, 0.1);
    this.shurikenLfo.frequency.setTargetAtTime(32 * speed * f, now, 0.1);
    this.humGain.gain.setTargetAtTime(tH, now, 0.15);
    this.windGain.gain.setTargetAtTime(tW, now, 0.15);
    this.shurikenGain.gain.setTargetAtTime(tS, now, 0.15);
  }
  playImpact() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const rumbleOsc = this.ctx.createOscillator();
    rumbleOsc.type = "sawtooth";
    rumbleOsc.frequency.setValueAtTime(160, now);
    rumbleOsc.frequency.exponentialRampToValueAtTime(10, now + 1.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(280, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    rumbleOsc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    rumbleOsc.start(now);
    rumbleOsc.stop(now + 1.5);
    const noiseLen = this.ctx.sampleRate * 0.9;
    const buffer = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    const crashFilter = this.ctx.createBiquadFilter();
    crashFilter.type = "highpass";
    crashFilter.frequency.setValueAtTime(1600, now);
    crashFilter.frequency.exponentialRampToValueAtTime(600, now + 0.9);
    const crashGain = this.ctx.createGain();
    crashGain.gain.setValueAtTime(0.3, now);
    crashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    noiseSrc.connect(crashFilter);
    crashFilter.connect(crashGain);
    crashGain.connect(this.ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.9);
  }
}

// Sealing formula canvas
function createSealingCircleTexture(glowColorStr) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = glowColorStr;
  ctx.lineWidth = 4;
  ctx.shadowColor = glowColorStr;
  ctx.shadowBlur = 18;
  const c = 256;
  ctx.beginPath();
  ctx.arc(c, c, 225, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 205, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.arc(c, c, 175, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a1 = (i * Math.PI) / 4;
    const a2 = ((i + 2) * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a1) * 175, c + Math.sin(a1) * 175);
    ctx.lineTo(c + Math.cos(a2) * 175, c + Math.sin(a2) * 175);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(c, c, 75, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * 188, c + Math.sin(angle) * 188);
    ctx.lineTo(c + Math.cos(angle) * 200, c + Math.sin(angle) * 200);
    ctx.stroke();
    const da = angle + Math.PI / 16;
    ctx.beginPath();
    ctx.arc(c + Math.cos(da) * 192, c + Math.sin(da) * 192, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = glowColorStr;
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// Glow canvas texture
function createSoftGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 64, 64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1.0)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.2)");
  grad.addColorStop(1.0, "rgba(255,255,255,0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// Scene variables
const canvasContainer = document.getElementById("canvas-container");
const video = document.getElementById("webcam");
const soundSystem = new ChakraSoundSystem();
let scene, camera, renderer, controls;
let rasenganGroup;
let coreMesh, coreMat, outerMesh, outerMat, sealingPlane, backgroundParticles;
let swirlPoints, sparkPoints, shurikenPoints;
let shurikenMesh, shurikenMat;
let swirlMat, sparkMat, shurikenPointsMat;
let windThreads = [];
let emberPoints, emberParticles = [];
let emberMat;
let pointLight1, pointLight2, rimLight;

let activeTheme = THEMES.wind;
let currentTheme = {
  primary: new THREE.Color(0x00d2ff),
  secondary: new THREE.Color(0x0066ff)
};
let currentMode = "normal";
let particleCount = 2500;
let rotationMultiplier = 1.3;
let instability = 1.1;
let userCharge = 1.0;
let currentChargeScale = 1.0;
let isCharging = false;
let isDetonated = false;
let detonationTimer = 0;
let isAnimating = true;
let lastTime = 0;
let swirlParticles = [], sparkParticles = [], shurikenParticles = [];

// Webcam configurations
let currentModeTab = "webcam";
let mediaPipeLoaded = false;
let handsModel = null;
let trackingActive = false;
let detectedHandedness = "Right";
let targetHandPos = new THREE.Vector3(0, 0, 0);
let currentHandPos = new THREE.Vector3(0, 0, 0);
let targetHandScale = 1.0;
let currentHandScale = 1.0;
let targetHandQuat = new THREE.Quaternion();
let currentHandQuat = new THREE.Quaternion();
let targetRasenganOpacity = 0.0;
let currentRasenganOpacity = 0.0;
let lastHandDetectedTime = 0;
let wasFistClosed = false;
let lastDetonationTime = 0;

// Initialize scene
function initScene() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 5.5);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;
  renderer.setClearColor(0x000000, 0.0);
  canvasContainer.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxDistance = 15;
  controls.minDistance = 2.2;
  controls.enablePan = false;
  controls.enabled = false;

  const ambientLight = new THREE.AmbientLight(0x111122, 0.5);
  scene.add(ambientLight);

  pointLight1 = new THREE.PointLight(0x00d2ff, 3.5, 12);
  pointLight1.position.set(0, 0, 0);
  scene.add(pointLight1);

  pointLight2 = new THREE.PointLight(0x0044ff, 2.0, 8);
  pointLight2.position.set(0, 0, 0);
  scene.add(pointLight2);

  rimLight = new THREE.PointLight(0xffffff, 1.2, 18);
  rimLight.position.set(4, 5, 3);
  scene.add(rimLight);

  rasenganGroup = new THREE.Group();
  scene.add(rasenganGroup);

  const softTexture = createSoftGlowTexture();

  const coreGeom = new THREE.SphereGeometry(0.72, 48, 48);
  coreMat = new THREE.ShaderMaterial({
    vertexShader: VertexShader,
    fragmentShader: CoreFragmentShader,
    uniforms: {
      time: { value: 0 },
      color: { value: currentTheme.primary },
      opacity: { value: 0.0 },
      themeType: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  coreMesh = new THREE.Mesh(coreGeom, coreMat);
  rasenganGroup.add(coreMesh);

  const outerGeom = new THREE.SphereGeometry(1.05, 48, 48);
  outerMat = new THREE.ShaderMaterial({
    vertexShader: OuterVertexShader,
    fragmentShader: OuterFragmentShader,
    uniforms: {
      time: { value: 0 },
      color: { value: currentTheme.primary },
      opacity: { value: 0.0 },
      instability: { value: 1.1 },
      themeType: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  outerMesh = new THREE.Mesh(outerGeom, outerMat);
  rasenganGroup.add(outerMesh);

  const swirlGeom = new THREE.BufferGeometry();
  swirlGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3));
  swirlGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3));
  swirlGeom.setAttribute("size", new THREE.BufferAttribute(new Float32Array(particleCount), 1));
  swirlMat = new THREE.ShaderMaterial({
    vertexShader: PointVertexShader,
    fragmentShader: PointFragmentShader,
    uniforms: {
      scale: { value: window.innerHeight },
      globalSize: { value: 1.0 },
      opacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });
  swirlPoints = new THREE.Points(swirlGeom, swirlMat);
  rasenganGroup.add(swirlPoints);
  setupSwirlParticles();

  const sparkGeom = new THREE.BufferGeometry();
  sparkGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(350 * 3), 3));
  sparkGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(350 * 3), 3));
  sparkGeom.setAttribute("size", new THREE.BufferAttribute(new Float32Array(350), 1));
  sparkMat = new THREE.ShaderMaterial({
    vertexShader: PointVertexShader,
    fragmentShader: PointFragmentShader,
    uniforms: {
      scale: { value: window.innerHeight },
      globalSize: { value: 0.95 },
      opacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });
  sparkPoints = new THREE.Points(sparkGeom, sparkMat);
  rasenganGroup.add(sparkPoints);
  setupSparkParticles();

  const shurikenGeom = new THREE.BufferGeometry();
  shurikenGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3000 * 3), 3));
  shurikenGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(3000 * 3), 3));
  shurikenGeom.setAttribute("size", new THREE.BufferAttribute(new Float32Array(3000), 1));
  shurikenPointsMat = new THREE.ShaderMaterial({
    vertexShader: PointVertexShader,
    fragmentShader: PointFragmentShader,
    uniforms: {
      scale: { value: window.innerHeight },
      globalSize: { value: 1.35 },
      opacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });
  shurikenPoints = new THREE.Points(shurikenGeom, shurikenPointsMat);
  rasenganGroup.add(shurikenPoints);
  setupShurikenParticles();

  const shurikenPlaneGeom = new THREE.PlaneGeometry(6.0, 6.0, 32, 32);
  shurikenMat = new THREE.ShaderMaterial({
    vertexShader: ShurikenShader.vertexShader,
    fragmentShader: ShurikenShader.fragmentShader,
    uniforms: {
      time: { value: 0 },
      color: { value: currentTheme.primary },
      opacity: { value: 0.0 },
      instability: { value: 1.1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  shurikenMesh = new THREE.Mesh(shurikenPlaneGeom, shurikenMat);
  rasenganGroup.add(shurikenMesh);

  const numWindThreads = 40;
  const pointsPerThread = 28;
  const threadsGroup = new THREE.Group();
  rasenganGroup.add(threadsGroup);
  for (let j = 0; j < numWindThreads; j++) {
    const threadGeom = new THREE.BufferGeometry();
    const posArr = new Float32Array(pointsPerThread * 3);
    threadGeom.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    const threadMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      linewidth: 1.5
    });
    const line = new THREE.Line(threadGeom, threadMat);
    threadsGroup.add(line);
    const tiltAxis = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize();
    const randomRadius = 0.55 + Math.random() * 0.52;
    windThreads.push({
      line,
      geometry: threadGeom,
      positions: posArr,
      pointsCount: pointsPerThread,
      radius: randomRadius,
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tiltAxis),
      speed: 6.0 + Math.random() * 9.0,
      phaseOffset: Math.random() * Math.PI * 2
    });
  }

  const emberCount = 500;
  const emberGeom = new THREE.BufferGeometry();
  emberGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(emberCount * 3), 3));
  emberGeom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(emberCount * 3), 3));
  emberGeom.setAttribute("size", new THREE.BufferAttribute(new Float32Array(emberCount), 1));
  emberMat = new THREE.ShaderMaterial({
    vertexShader: PointVertexShader,
    fragmentShader: PointFragmentShader,
    uniforms: {
      scale: { value: window.innerHeight },
      globalSize: { value: 0.85 },
      opacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });
  emberPoints = new THREE.Points(emberGeom, emberMat);
  scene.add(emberPoints);
  setupEmberParticles();

  const sealingTexture = createSealingCircleTexture(activeTheme.glowHex);
  const sealingGeom = new THREE.PlaneGeometry(7.0, 7.0);
  const sealingMat = new THREE.MeshBasicMaterial({
    map: sealingTexture,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  sealingPlane = new THREE.Mesh(sealingGeom, sealingMat);
  sealingPlane.rotation.x = -Math.PI / 2;
  sealingPlane.position.y = -2.1;

  const bgGeom = new THREE.BufferGeometry();
  const bgPositions = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) {
    bgPositions[i * 3] = (Math.random() - 0.5) * 45;
    bgPositions[i * 3 + 1] = (Math.random() - 0.5) * 25 - 2;
    bgPositions[i * 3 + 2] = (Math.random() - 0.5) * 45;
  }
  bgGeom.setAttribute("position", new THREE.BufferAttribute(bgPositions, 3));
  const bgMat = new THREE.PointsMaterial({
    size: 0.12,
    map: softTexture,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0x4a6fa5
  });
  backgroundParticles = new THREE.Points(bgGeom, bgMat);
  scene.add(backgroundParticles);

  const resizeObserver = new ResizeObserver((entries) => {
    for (let entry of entries) {
      const w = entry.contentRect.width, h = entry.contentRect.height;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const sv = h;
      if (swirlMat) swirlMat.uniforms.scale.value = sv;
      if (sparkMat) sparkMat.uniforms.scale.value = sv;
      if (shurikenPointsMat) shurikenPointsMat.uniforms.scale.value = sv;
      if (emberMat) emberMat.uniforms.scale.value = sv;
    }
  });
  resizeObserver.observe(canvasContainer);
}

// Particle position setups
function setupSwirlParticles() {
  swirlParticles = [];
  const swirlGeom = swirlPoints.geometry;
  const arr = swirlGeom.attributes.position.array;
  const sizeArr = swirlGeom.attributes.size.array;
  for (let i = 0; i < particleCount; i++) {
    const radius = 0.45 + Math.random() * 0.72;
    const angle = Math.random() * Math.PI * 2;
    const speed = 3.5 + Math.random() * 5.0;
    const phase = Math.random() * Math.PI * 2;
    const axis = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
    swirlParticles.push({
      radius,
      angle,
      speed,
      phase,
      quaternion: q,
      colorMix: Math.random(),
      explosionOffset: 0,
      explosionVelocity: 0,
      dir: new THREE.Vector3()
    });
    arr[i * 3] = 0;
    arr[i * 3 + 1] = 0;
    arr[i * 3 + 2] = 0;
    sizeArr[i] = 0.05 + Math.random() * 0.09;
  }
  swirlGeom.attributes.position.needsUpdate = true;
  swirlGeom.attributes.color.needsUpdate = true;
  swirlGeom.attributes.size.needsUpdate = true;
}

function setupSparkParticles() {
  sparkParticles = [];
  const geom = sparkPoints.geometry;
  const arr = geom.attributes.position.array;
  const colArr = geom.attributes.color.array;
  const sizeArr = geom.attributes.size.array;
  for (let i = 0; i < 350; i++) {
    const vel = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize().multiplyScalar(1.2 + Math.random() * 2.2);
    sparkParticles.push({
      pos: new THREE.Vector3(0, 0, 0),
      vel,
      life: Math.random(),
      decay: 0.015 + Math.random() * 0.025
    });
    arr[i * 3] = 0;
    arr[i * 3 + 1] = 0;
    arr[i * 3 + 2] = 0;
    sizeArr[i] = 0.04 + Math.random() * 0.07;
    colArr[i * 3] = currentTheme.secondary.r;
    colArr[i * 3 + 1] = currentTheme.secondary.g;
    colArr[i * 3 + 2] = currentTheme.secondary.b;
  }
  geom.attributes.position.needsUpdate = true;
  geom.attributes.color.needsUpdate = true;
  geom.attributes.size.needsUpdate = true;
}

function setupShurikenParticles() {
  shurikenParticles = [];
  const geom = shurikenPoints.geometry;
  const arr = geom.attributes.position.array;
  const colArr = geom.attributes.color.array;
  const sizeArr = geom.attributes.size.array;
  const numBlades = 4, particlesPerBlade = 750;
  for (let b = 0; b < numBlades; b++) {
    const base = (b * Math.PI) / 2;
    for (let i = 0; i < particlesPerBlade; i++) {
      const idx = b * particlesPerBlade + i;
      const t = 0.15 + (i / particlesPerBlade) * 0.85;
      const angle = base + Math.pow(t, 1.45) * 2.1;
      const radius = t * 2.8;
      const width = Math.sin(t * Math.PI) * 0.16;
      const wOffset = (Math.random() - 0.5) * width;
      const finalAngle = angle + wOffset;
      const finalRadius = radius + (Math.random() - 0.5) * 0.04;
      const z = (Math.random() - 0.5) * 0.18 * (1.0 - t);
      const pVec = new THREE.Vector3(Math.cos(finalAngle) * finalRadius, Math.sin(finalAngle) * finalRadius, z);
      shurikenParticles.push({
        basePos: pVec.clone(),
        angle: finalAngle,
        radius: finalRadius,
        z,
        phase: Math.random() * Math.PI * 2
      });
      arr[idx * 3] = pVec.x;
      arr[idx * 3 + 1] = pVec.y;
      arr[idx * 3 + 2] = pVec.z;
      sizeArr[idx] = 0.06 + Math.random() * 0.09;
      const c = new THREE.Color().copy(currentTheme.primary).lerp(new THREE.Color(0xffffff), 0.5);
      colArr[idx * 3] = c.r;
      colArr[idx * 3 + 1] = c.g;
      colArr[idx * 3 + 2] = c.b;
    }
  }
  geom.attributes.position.needsUpdate = true;
  geom.attributes.color.needsUpdate = true;
  geom.attributes.size.needsUpdate = true;
}

function setupEmberParticles() {
  emberParticles = [];
  const geom = emberPoints.geometry;
  const arr = geom.attributes.position.array;
  const sizeArr = geom.attributes.size.array;
  for (let i = 0; i < 500; i++) {
    const r = Math.random() * 0.6;
    emberParticles.push({
      x: (Math.random() - 0.5) * r * 2,
      y: -1.2 + Math.random() * 0.4,
      z: (Math.random() - 0.5) * r * 2,
      vy: 0.8 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.4,
      vz: (Math.random() - 0.5) * 0.4,
      life: Math.random(),
      decay: 0.008 + Math.random() * 0.018,
      size: 0.04 + Math.random() * 0.12,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 2 + Math.random() * 4
    });
    arr[i * 3] = 0;
    arr[i * 3 + 1] = 0;
    arr[i * 3 + 2] = 0;
    sizeArr[i] = 0.08;
  }
  geom.attributes.position.needsUpdate = true;
  geom.attributes.color.needsUpdate = true;
  geom.attributes.size.needsUpdate = true;
}

// Animation loop
const tempVec = new THREE.Vector3();

function animate(timestamp) {
  if (!isAnimating) return;
  requestAnimationFrame(animate);
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;
  const time = timestamp * 0.001;

  const isFire = activeTheme === THEMES.fire;

  let finalRotationMultiplier = rotationMultiplier;
  let finalInstability = instability;
  if (activeTheme === THEMES.wind) {
    finalRotationMultiplier *= 1.35;
    finalInstability *= 1.28;
  } else if (isFire) {
    finalRotationMultiplier *= 1.2;
    finalInstability *= 2.2;
  }

  if (isCharging) userCharge = Math.min(2.5, userCharge + dt * 0.85);
  else userCharge = Math.max(1.0, userCharge - dt * 1.5);
  currentChargeScale += (userCharge - currentChargeScale) * 0.1;

  currentTheme.primary.lerp(activeTheme.primary, 0.08);
  currentTheme.secondary.lerp(activeTheme.secondary, 0.08);
  currentRasenganOpacity += (targetRasenganOpacity - currentRasenganOpacity) * 0.15;

  soundSystem.update(currentChargeScale, finalRotationMultiplier, currentMode, currentRasenganOpacity);

  const themeType = activeTheme.themeType;
  coreMat.uniforms.time.value = time;
  coreMat.uniforms.color.value = currentTheme.primary;
  coreMat.uniforms.opacity.value = currentRasenganOpacity;
  coreMat.uniforms.themeType.value = themeType;

  outerMat.uniforms.time.value = time;
  outerMat.uniforms.color.value = currentTheme.primary;
  outerMat.uniforms.opacity.value = currentRasenganOpacity * 0.42;
  outerMat.uniforms.instability.value = finalInstability;
  outerMat.uniforms.themeType.value = themeType;

  const lightColor = currentTheme.primary;
  pointLight1.color.copy(lightColor);
  pointLight1.intensity = 3.5 * currentRasenganOpacity * (1.0 + (currentChargeScale - 1.0) * 1.5);
  pointLight2.color.copy(currentTheme.secondary);
  pointLight2.intensity = 2.0 * currentRasenganOpacity;
  if (isFire) {
    const flicker = 0.85 + Math.random() * 0.3;
    pointLight1.intensity *= flicker;
    rimLight.color.set(0xff6600);
  } else {
    rimLight.color.set(0xffffff);
  }
  pointLight1.position.copy(currentHandPos);
  pointLight2.position.copy(currentHandPos);
  pointLight2.position.y += 1.2;

  let targetSize = 1.0;
  if (currentMode === "oodama") targetSize = 2.0;
  else if (currentMode === "shuriken") targetSize = 1.15;
  let currentSize = targetSize * currentChargeScale;

  if (isDetonated) {
    detonationTimer -= dt;
    if (detonationTimer <= 0) {
      isDetonated = false;
      swirlParticles.forEach((p) => {
        p.explosionOffset = 0;
        p.explosionVelocity = 0;
      });
    }
    const collapseRatio = Math.max(0.01, detonationTimer / 1.5);
    currentSize *= Math.pow(collapseRatio, 3.0);
  }

  currentHandPos.lerp(targetHandPos, 0.25);
  currentHandScale += (targetHandScale - currentHandScale) * 0.15;
  currentHandQuat.slerp(targetHandQuat, 0.18);

  if (currentModeTab === "webcam") {
    rasenganGroup.position.copy(currentHandPos);
    rasenganGroup.quaternion.copy(currentHandQuat);
    rasenganGroup.scale.setScalar(currentSize * currentHandScale);
    if (currentRasenganOpacity > 0.05) {
      tempVec.copy(currentHandPos).project(camera);
      const rect = canvasContainer.getBoundingClientRect();
      const screenX = rect.left + (tempVec.x * 0.5 + 0.5) * rect.width;
      const screenY = rect.top + (-tempVec.y * 0.5 + 0.5) * rect.height;
      const glow = document.getElementById("hand-glow");
      glow.style.left = `${screenX}px`;
      glow.style.top = `${screenY}px`;
      const gSize = 420 * currentHandScale * currentChargeScale;
      glow.style.width = `${gSize}px`;
      glow.style.height = `${gSize}px`;
      const glowBg = isFire
        ? `radial-gradient(circle, rgba(255,80,0,0.6) 0%, rgba(5,8,17,0) 70%)`
        : activeTheme.ambientHex.replace("0.15", "0.55");
      glow.style.background = glowBg;
      glow.style.display = "block";
    } else {
      document.getElementById("hand-glow").style.display = "none";
    }
  } else {
    document.getElementById("hand-glow").style.display = "none";
    rasenganGroup.position.set(0, 0, 0);
    rasenganGroup.quaternion.set(0, 0, 0, 1);
    rasenganGroup.scale.setScalar(currentSize);
    sealingPlane.position.set(0, -2.1, 0);
    sealingPlane.rotation.set(-Math.PI / 2, 0, 0);
    sealingPlane.rotateZ(-time * 0.08);
    sealingPlane.scale.setScalar(1.0);
    sealingPlane.material.opacity = 0.5 + (currentChargeScale - 1.0) * 0.25;
    pointLight1.position.set(0, 0, 0);
    pointLight2.position.set(0, 1.2, 0);
  }

  coreMesh.rotation.y = time * 2.5;
  outerMesh.rotation.y = -time * 0.5 * finalRotationMultiplier;
  outerMesh.rotation.z = time * 0.25 * finalRotationMultiplier;

  const swirlGeom = swirlPoints.geometry;
  const swirlArr = swirlGeom.attributes.position.array;
  const colArr = swirlGeom.attributes.color.array;
  swirlMat.uniforms.opacity.value = currentRasenganOpacity * 0.85;
  for (let i = 0; i < swirlParticles.length; i++) {
    const p = swirlParticles[i];
    p.angle += p.speed * dt * finalRotationMultiplier * (1.0 + (userCharge - 1.0) * 0.85);
    const pulse = Math.sin(time * 6 + p.phase) * 0.06;
    const r = p.radius + pulse;
    tempVec.set(Math.cos(p.angle) * r, Math.sin(p.angle) * r, Math.sin(time * 3 + p.phase) * r * 0.12);
    tempVec.applyQuaternion(p.quaternion);
    const jitter = Math.sin(time * 18 + p.phase) * 0.035 * finalInstability;
    let x = tempVec.x + (Math.random() - 0.5) * jitter;
    let y = tempVec.y + (Math.random() - 0.5) * jitter;
    let z = tempVec.z + (Math.random() - 0.5) * jitter;
    if (isDetonated) {
      if (p.explosionOffset === 0) {
        p.dir.copy(tempVec).normalize();
        p.explosionVelocity = 11.0 + Math.random() * 15.0;
        p.explosionOffset = 0.02;
      }
      p.explosionOffset += p.explosionVelocity * dt;
      p.explosionVelocity *= 0.94;
      x += p.dir.x * p.explosionOffset;
      y += p.dir.y * p.explosionOffset;
      z += p.dir.z * p.explosionOffset;
    }
    swirlArr[i * 3] = x;
    swirlArr[i * 3 + 1] = y;
    swirlArr[i * 3 + 2] = z;
    let c;
    if (isFire) {
      const heat = p.colorMix;
      c = new THREE.Color().lerpColors(new THREE.Color(0xff1100), new THREE.Color(0xffaa00), heat * 0.6);
      c.lerp(new THREE.Color(0xffffcc), Math.pow(heat, 2.0) * 0.5);
    } else {
      c = new THREE.Color().copy(currentTheme.primary).lerp(new THREE.Color(0xffffff), p.colorMix);
    }
    colArr[i * 3] = c.r;
    colArr[i * 3 + 1] = c.g;
    colArr[i * 3 + 2] = c.b;
  }
  swirlGeom.attributes.position.needsUpdate = true;
  swirlGeom.attributes.color.needsUpdate = true;

  const sparkPosAttr = sparkPoints.geometry.attributes.position;
  const sparkArr = sparkPosAttr.array;
  const sparkColArr = sparkPoints.geometry.attributes.color.array;
  sparkMat.uniforms.opacity.value = currentRasenganOpacity;
  for (let i = 0; i < sparkParticles.length; i++) {
    const p = sparkParticles[i];
    if (isDetonated) {
      if (p.life > 0.0) {
        p.pos.addScaledVector(p.vel, dt * 8.0);
        p.life -= p.decay * 1.5;
      }
    } else {
      p.life -= p.decay * finalRotationMultiplier * (1.0 + (userCharge - 1.0) * 0.5);
      if (p.life <= 0) {
        p.pos.set(0, 0, 0);
        let lv = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).normalize();
        if (isFire) {
          lv.y += 1.2;
          lv.normalize().multiplyScalar(1.4 + Math.random() * 2.0);
        } else {
          lv.multiplyScalar(1.2 + Math.random() * 1.8);
        }
        p.vel.copy(lv);
        p.life = 1.0;
      } else {
        p.pos.addScaledVector(p.vel, dt);
        p.pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 6.0);
        if (isFire) p.pos.y += dt * 1.8;
      }
    }
    sparkArr[i * 3] = p.pos.x;
    sparkArr[i * 3 + 1] = p.pos.y;
    sparkArr[i * 3 + 2] = p.pos.z;
    let sc;
    if (isFire) {
      const t = 1.0 - p.life;
      sc = new THREE.Color().lerpColors(new THREE.Color(0xffffff), new THREE.Color(0xff4400), t * 0.5);
      sc.lerp(new THREE.Color(0xff1100), t * 0.8);
    } else {
      sc = currentTheme.secondary;
    }
    sparkColArr[i * 3] = sc.r;
    sparkColArr[i * 3 + 1] = sc.g;
    sparkColArr[i * 3 + 2] = sc.b;
  }
  sparkPosAttr.needsUpdate = true;
  sparkPoints.geometry.attributes.color.needsUpdate = true;

  let targetShurikenOpacity = currentMode === "shuriken" && !isDetonated ? 0.8 : 0.0;
  let curShurikenOp = shurikenPointsMat.uniforms.opacity.value;
  curShurikenOp += (targetShurikenOpacity - curShurikenOp) * 0.1;
  shurikenPointsMat.uniforms.opacity.value = curShurikenOp * currentRasenganOpacity;
  if (curShurikenOp > 0.01) {
    shurikenPoints.rotation.z += 0.28 * finalRotationMultiplier * currentChargeScale;
    shurikenPoints.scale.setScalar(1.0 + Math.sin(time * 60) * 0.02);
  }
  const shurikenColArr = shurikenPoints.geometry.attributes.color.array;
  for (let i = 0; i < shurikenParticles.length; i++) {
    const cm = 0.45 + Math.random() * 0.55;
    const c = new THREE.Color().copy(currentTheme.primary).lerp(new THREE.Color(0xffffff), cm);
    shurikenColArr[i * 3] = c.r;
    shurikenColArr[i * 3 + 1] = c.g;
    shurikenColArr[i * 3 + 2] = c.b;
  }
  shurikenPoints.geometry.attributes.color.needsUpdate = true;
  let curShurikenMeshOp = shurikenMat.uniforms.opacity.value;
  curShurikenMeshOp += (targetShurikenOpacity - curShurikenMeshOp) * 0.1;
  shurikenMat.uniforms.opacity.value = curShurikenMeshOp * currentRasenganOpacity;
  shurikenMat.uniforms.time.value = time;
  shurikenMat.uniforms.color.value = currentTheme.primary;
  shurikenMat.uniforms.instability.value = finalInstability;
  if (curShurikenMeshOp > 0.01) {
    shurikenMesh.rotation.z += 0.32 * finalRotationMultiplier * currentChargeScale;
    shurikenMesh.scale.setScalar(1.0 + Math.sin(time * 45) * 0.035);
  }

  windThreads.forEach((t) => {
    const pos = t.geometry.attributes.position.array;
    const threadTime = time * t.speed + t.phaseOffset;
    const rotationQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), threadTime * 0.5);
    for (let i = 0; i < t.pointsCount; i++) {
      const angle = (i / (t.pointsCount - 1)) * Math.PI * 2;
      const wVal = Math.sin(angle * 3 + time * 16 + t.phaseOffset) * 0.08 * finalInstability;
      const r = t.radius + wVal;
      tempVec.set(Math.cos(angle) * r, Math.sin(angle) * r, Math.sin(angle * 2 + time * 8) * 0.06 * r);
      tempVec.applyQuaternion(rotationQuat);
      tempVec.applyQuaternion(t.quaternion);
      pos[i * 3] = tempVec.x;
      pos[i * 3 + 1] = tempVec.y;
      pos[i * 3 + 2] = tempVec.z;
    }
    let threadCol;
    if (isFire) {
      threadCol = new THREE.Color().lerpColors(new THREE.Color(0xff3300), new THREE.Color(0xff9900), 0.5 + Math.sin(time * 8) * 0.5);
    } else {
      threadCol = new THREE.Color().copy(currentTheme.primary).lerp(new THREE.Color(0xffffff), 0.65);
    }
    t.line.material.color.copy(threadCol);
    t.line.material.opacity = currentRasenganOpacity * 0.72 * (isDetonated ? 0.05 : 1.0);
    t.geometry.attributes.position.needsUpdate = true;
  });

  const fireVisible = isFire && currentRasenganOpacity > 0.05 && !isDetonated;
  emberMat.uniforms.opacity.value = fireVisible ? Math.min(1.0, currentRasenganOpacity * 1.1) : 0.0;
  if (fireVisible) {
    const eArr = emberPoints.geometry.attributes.position.array;
    const eColArr = emberPoints.geometry.attributes.color.array;
    const eSzArr = emberPoints.geometry.attributes.size.array;
    const worldPos = currentHandPos;
    for (let i = 0; i < emberParticles.length; i++) {
      const p = emberParticles[i];
      p.life -= p.decay * finalRotationMultiplier;
      p.wobble += p.wobbleSpeed * dt;
      if (p.life <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const sr = 0.4 + Math.random() * 0.5;
        p.x = Math.cos(ang) * sr;
        p.y = -0.5 + Math.random() * 0.3;
        p.z = Math.sin(ang) * sr;
        p.vy = 1.0 + Math.random() * 2.5;
        p.vx = (Math.random() - 0.5) * 0.5;
        p.vz = (Math.random() - 0.5) * 0.5;
        p.life = 1.0;
        p.size = 0.04 + Math.random() * 0.12;
      }
      p.y += p.vy * dt;
      p.x += p.vx * dt + Math.sin(p.wobble) * 0.02;
      p.z += p.vz * dt + Math.cos(p.wobble) * 0.02;
      p.vx *= 0.98;
      p.vz *= 0.98;
      p.vy *= 0.995;
      eArr[i * 3] = worldPos.x + p.x * currentHandScale;
      eArr[i * 3 + 1] = worldPos.y + p.y * currentHandScale;
      eArr[i * 3 + 2] = worldPos.z + p.z * currentHandScale;
      const heat = p.life;
      let ec = new THREE.Color();
      if (heat > 0.8) ec.set(0xffffee);
      else if (heat > 0.5) ec.lerpColors(new THREE.Color(0xffaa00), new THREE.Color(0xffffee), (heat - 0.5) / 0.3);
      else if (heat > 0.25) ec.lerpColors(new THREE.Color(0xff3300), new THREE.Color(0xffaa00), (heat - 0.25) / 0.25);
      else ec.lerpColors(new THREE.Color(0x330000), new THREE.Color(0xff3300), heat / 0.25);
      eColArr[i * 3] = ec.r;
      eColArr[i * 3 + 1] = ec.g;
      eColArr[i * 3 + 2] = ec.b;
      eSzArr[i] = p.size * heat;
    }
    emberPoints.geometry.attributes.position.needsUpdate = true;
    emberPoints.geometry.attributes.color.needsUpdate = true;
    emberPoints.geometry.attributes.size.needsUpdate = true;
  }

  backgroundParticles.rotation.y = time * 0.02;

  let shakeStrength = 0;
  if (isCharging) shakeStrength = (userCharge - 1.0) * 2.5;
  if (isDetonated) shakeStrength = detonationTimer * 28.0;
  if (shakeStrength > 0.1) {
    const sx = (Math.random() - 0.5) * shakeStrength;
    const sy = (Math.random() - 0.5) * shakeStrength;
    renderer.domElement.style.transform = `translate(${sx}px,${sy}px)`;
  } else {
    renderer.domElement.style.transform = "translate(0,0)";
  }

  controls.update();
  renderer.render(scene, camera);
}

// Impact triggers
function triggerImpact() {
  if (isDetonated) return;
  soundSystem.playImpact();
  isDetonated = true;
  detonationTimer = 1.5;
  const shockwave = document.getElementById("shockwave");
  shockwave.style.borderColor = activeTheme.glowHex;
  shockwave.classList.remove("animate");
  void shockwave.offsetWidth;
  shockwave.classList.add("animate");
  const flash = document.getElementById("flash-overlay");
  flash.classList.remove("active");
  void flash.offsetWidth;
  flash.classList.add("active");
  sparkParticles.forEach((p) => {
    p.life = 1.0;
    p.pos.set(0, 0, 0);
    p.vel.normalize().multiplyScalar(9.0 + Math.random() * 12.0);
    p.decay = 0.01 + Math.random() * 0.02;
  });
}

// Diagnostics chart drawing
const vizCanvas = document.getElementById("visualizer-canvas");
const vizCtx = vizCanvas.getContext("2d");
let diagFrameCount = 0;

function drawVisualizerHUD() {
  requestAnimationFrame(drawVisualizerHUD);
  vizCtx.fillStyle = "#03060d";
  vizCtx.fillRect(0, 0, vizCanvas.width, vizCanvas.height);
  vizCtx.strokeStyle = "rgba(255,255,255,0.02)";
  vizCtx.lineWidth = 1;
  for (let x = 0; x < vizCanvas.width; x += 15) {
    vizCtx.beginPath();
    vizCtx.moveTo(x, 0);
    vizCtx.lineTo(x, vizCanvas.height);
    vizCtx.stroke();
  }
  for (let y = 0; y < vizCanvas.height; y += 10) {
    vizCtx.beginPath();
    vizCtx.moveTo(0, y);
    vizCtx.lineTo(vizCanvas.width, y);
    vizCtx.stroke();
  }
  const freq = 0.045 * (1.0 + (currentChargeScale - 1.0) * 1.4);
  const amp = 14 * currentChargeScale * (currentMode === "shuriken" ? 1.45 : 1.0) * (isDetonated ? 0.05 : 1.0) * currentRasenganOpacity;
  const sweepSpeed = Date.now() * 0.015 * rotationMultiplier;
  vizCtx.strokeStyle = activeTheme.glowHex;
  vizCtx.shadowColor = activeTheme.glowHex;
  vizCtx.shadowBlur = 6;
  vizCtx.lineWidth = 2.0;
  vizCtx.beginPath();
  for (let x = 0; x < vizCanvas.width; x++) {
    const sineWave = Math.sin(x * freq - sweepSpeed) * amp * 0.6 +
                     Math.sin(x * freq * 2.1 + sweepSpeed * 1.3) * amp * 0.3 +
                     Math.cos(x * freq * 0.5 - sweepSpeed * 0.75) * amp * 0.15;
    const y = vizCanvas.height / 2 + sineWave;
    if (x === 0) vizCtx.moveTo(x, y);
    else vizCtx.lineTo(x, y);
  }
  vizCtx.stroke();
  vizCtx.shadowBlur = 0;
  diagFrameCount++;
  if (diagFrameCount % 12 === 0) {
    let sv = 98.4;
    if (currentRasenganOpacity < 0.1) sv = 0;
    else if (currentMode === "normal") sv = 98.4 - (currentChargeScale - 1.0) * 15 + (Math.random() - 0.5) * 0.4;
    else if (currentMode === "oodama") sv = 91.2 - (currentChargeScale - 1.0) * 18 + (Math.random() - 0.5) * 0.6;
    else if (currentMode === "shuriken") sv = 68.3 - (currentChargeScale - 1.0) * 24 + (Math.random() - 0.5) * 4.2;
    if (isDetonated) sv = 0;
    document.getElementById("diag-stability").innerText = `${Math.max(0, sv).toFixed(1)}%`;
    let cv = Math.round((14280 + (currentChargeScale - 1.0) * 48000) * (currentMode === "oodama" ? 2.5 : currentMode === "shuriken" ? 4.2 : 1.0) * currentRasenganOpacity);
    if (isDetonated) cv = 0;
    document.getElementById("diag-concentration").innerText = `${cv.toLocaleString()} CP`;
  }
}

// Hand coordinates translation
function mapHandTo3D(landmark, camera) {
  const ndcX = (1.0 - landmark.x) * 2.0 - 1.0;
  const ndcY = -(landmark.y * 2.0 - 1.0);
  tempVec.set(ndcX, ndcY, 0.5);
  tempVec.unproject(camera);
  const camPos = camera.position;
  const dir = new THREE.Vector3().copy(tempVec).sub(camPos).normalize();
  const distance = -camPos.z / dir.z;
  return camPos.clone().addScaledVector(dir, distance);
}

// Hand tracking results
function handleHandResults(results) {
  if (currentModeTab !== "webcam") return;

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    lastHandDetectedTime = Date.now();
    hideWarning();
    targetRasenganOpacity = 1.0;

    const landmarks = results.multiHandLandmarks[0];

    let rawHandedness = "Right";
    if (results.multiHandedness && results.multiHandedness.length > 0) {
      rawHandedness = results.multiHandedness[0].label;
    }
    const visualHand = rawHandedness === "Left" ? "Right" : "Left";

    if (visualHand !== detectedHandedness) {
      detectedHandedness = visualHand;
      const badge = document.getElementById("hand-label-badge");
      badge.innerText = visualHand + " HAND";
      badge.style.opacity = "1";
      setTimeout(() => { badge.style.opacity = "0"; }, 2000);
    }

    const pos0 = mapHandTo3D(landmarks[0], camera);
    const pos5 = mapHandTo3D(landmarks[5], camera);
    const pos9 = mapHandTo3D(landmarks[9], camera);
    const pos17 = mapHandTo3D(landmarks[17], camera);

    const palmCenter = new THREE.Vector3().addVectors(pos0, pos9).multiplyScalar(0.5);
    const handDir = new THREE.Vector3().subVectors(pos9, pos0);
    const handLength = handDir.length();
    handDir.normalize();

    const palmWidth = new THREE.Vector3().subVectors(pos17, pos5);
    const palmUp = handDir.clone();
    const palmSide = palmWidth.clone().normalize();
    const palmNormal = new THREE.Vector3().crossVectors(palmSide, palmUp).normalize();

    const dist2D = Math.hypot(landmarks[9].x - landmarks[0].x, landmarks[9].y - landmarks[0].y);
    targetHandScale = Math.min(2.0, Math.max(0.48, dist2D * 6.6));

    const horizontalBlend = Math.min(1.0, Math.abs(handDir.x) / 0.65);
    const vertOffset = new THREE.Vector3(0, 0.17, 0.38);
    const horizOffset = new THREE.Vector3(0, 0.98, 0.15);
    const offset = new THREE.Vector3().lerpVectors(vertOffset, horizOffset, horizontalBlend).multiplyScalar(handLength);

    if (visualHand === "Left") {
      offset.x = -offset.x;
    }

    const finalPosition = new THREE.Vector3().copy(palmCenter).add(offset);
    targetHandPos.copy(finalPosition);

    const perpendicular = new THREE.Vector3(-handDir.y, handDir.x, 0);
    if (perpendicular.y < 0) perpendicular.multiplyScalar(-1.0);
    const targetNormal = new THREE.Vector3().lerpVectors(perpendicular, new THREE.Vector3(0, 0, 1), 1.0 - horizontalBlend).normalize();
    targetHandQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), targetNormal);

    const lm8 = landmarks[8], lm12 = landmarks[12], lm16 = landmarks[16], lm20 = landmarks[20];
    const d8 = Math.hypot(lm8.x - landmarks[9].x, lm8.y - landmarks[9].y);
    const d12 = Math.hypot(lm12.x - landmarks[9].x, lm12.y - landmarks[9].y);
    const d16 = Math.hypot(lm16.x - landmarks[9].x, lm16.y - landmarks[9].y);
    const d20 = Math.hypot(lm20.x - landmarks[9].x, lm20.y - landmarks[9].y);
    const openness = (d8 + d12 + d16 + d20) / 4 / dist2D;
    const isFistClosed = openness < 0.62;

    if (isFistClosed) {
      if (!wasFistClosed && Date.now() - lastDetonationTime > 2500 && !isDetonated) {
        triggerImpact();
        lastDetonationTime = Date.now();
      }
    }
    wasFistClosed = isFistClosed;
  } else {
    const elapsed = Date.now() - lastHandDetectedTime;
    if (elapsed > 600) {
      showWarning("ALIGN HAND IN CAMERA VIEW", false);
      targetRasenganOpacity = 0.0;
    }
  }
}

// Hand warnings feedback
function showWarning(text, isSpinner) {
  const el = document.getElementById("hand-warning");
  el.querySelector(".warning-text").innerText = text;
  el.querySelector(".warning-icon").innerHTML = isSpinner
    ? '<i class="fa-solid fa-circle-notch fa-spin"></i>'
    : '<i class="fa-solid fa-triangle-exclamation"></i>';
  el.style.opacity = "1";
}
function hideWarning() {
  document.getElementById("hand-warning").style.opacity = "0";
}

// Webcam stream controls
function startWebcamTracking() {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    showWarning("INITIALIZING WEBCAM...", true);
    navigator.mediaDevices
      .getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user"
        }
      })
      .then((stream) => {
        video.srcObject = stream;
        video.play();
        loadMediaPipe();
      })
      .catch((err) => {
        showWarning("CAMERA ACCESS DENIED", false);
        switchTabMode("inspect");
      });
  } else {
    alert("Webcam not supported in this browser.");
    switchTabMode("inspect");
  }
}

function loadMediaPipe() {
  if (mediaPipeLoaded) {
    trackingActive = true;
    detectHandFrame();
    return;
  }
  showWarning("LOADING CHAKRA MATRIX...", true);
  try {
    initMediaPipe();
  } catch (e) {
    showWarning("CHAKRA MATRIX FAILED", false);
    setTimeout(() => switchTabMode("inspect"), 2000);
  }
}

function initMediaPipe() {
  if (handsModel) return;
  handsModel = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });
  handsModel.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
  });
  handsModel.onResults(handleHandResults);
  mediaPipeLoaded = true;
  trackingActive = true;
  detectHandFrame();
}

let isDetecting = false;
async function detectHandFrame() {
  if (!trackingActive || currentModeTab !== "webcam") return;
  if (video.readyState >= 2 && !isDetecting) {
    isDetecting = true;
    try {
      await handsModel.send({ image: video });
    } catch (e) {}
    isDetecting = false;
  }
  setTimeout(detectHandFrame, 33);
}

// Mode tab switcher
function switchTabMode(mode) {
  currentModeTab = mode;
  document.querySelectorAll(".tab-btn").forEach((btn) => btn.classList.remove("active"));
  document.getElementById(`tab-${mode}`).classList.add("active");
  const slidersPanel = document.getElementById("panel-sliders");
  if (mode === "inspect") {
    trackingActive = false;
    if (video.srcObject) video.pause();
    video.style.display = "none";
    document.getElementById("hand-glow").style.display = "none";
    document.getElementById("hand-warning").style.opacity = "0";
    document.body.classList.remove("ar-mode");
    controls.enabled = true;
    renderer.setClearColor(0x050811, 1.0);
    slidersPanel.classList.remove("ui-hide");
    targetHandPos.set(0, 0, 0);
    targetHandScale = 1.0;
    targetHandQuat.set(0, 0, 0, 1);
    currentHandQuat.set(0, 0, 0, 1);
    targetRasenganOpacity = 1.0;
    sealingPlane.position.set(0, -2.1, 0);
    sealingPlane.rotation.set(-Math.PI / 2, 0, 0);
    sealingPlane.scale.setScalar(1.0);
    sealingPlane.material.opacity = 0.5;
    scene.add(sealingPlane);
    backgroundParticles.material.opacity = 0.28;
  } else if (mode === "webcam") {
    document.body.classList.add("ar-mode");
    video.style.display = "block";
    controls.enabled = false;
    renderer.setClearColor(0x000000, 0.0);
    slidersPanel.classList.add("ui-hide");
    camera.position.set(0, 0, 5.5);
    camera.lookAt(0, 0, 0);
    controls.target.set(0, 0, 0);
    backgroundParticles.material.opacity = 0.08;
    scene.remove(sealingPlane);
    startWebcamTracking();
  }
}

// User click listeners
document.querySelectorAll(".nature-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nature-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const nature = btn.dataset.nature;
    activeTheme = THEMES[nature];

    document.documentElement.style.setProperty("--primary-color", activeTheme.glowHex);
    document.documentElement.style.setProperty("--panel-border", `rgba(${activeTheme.rgb},0.2)`);
    document.documentElement.style.setProperty("--neon-shadow", `0 8px 32px 0 rgba(0,0,0,0.37), 0 0 16px rgba(${activeTheme.rgb},0.15)`);
    document.getElementById("ambient-glow").style.background = activeTheme.ambientHex;
    document.querySelector(".logo").style.textShadow = activeTheme.logoGlow;
    const newTex = createSealingCircleTexture(activeTheme.glowHex);
    sealingPlane.material.map.dispose();
    sealingPlane.material.map = newTex;
  });
});

document.querySelectorAll(".form-option").forEach((opt) => {
  opt.addEventListener("click", () => {
    document.querySelectorAll(".form-option").forEach((o) => o.classList.remove("active"));
    opt.classList.add("active");
    currentMode = opt.dataset.form;
  });
});

document.getElementById("slider-density").addEventListener("input", function () {
  particleCount = parseInt(this.value);
  document.getElementById("density-val").innerText = particleCount;
});
document.getElementById("slider-speed").addEventListener("input", function () {
  rotationMultiplier = parseFloat(this.value);
  document.getElementById("speed-val").innerText = rotationMultiplier.toFixed(1) + "x";
});
document.getElementById("slider-instability").addEventListener("input", function () {
  instability = parseFloat(this.value);
  document.getElementById("instability-val").innerText = instability.toFixed(1) + "x";
});

const btnAudio = document.getElementById("btn-audio");
btnAudio.addEventListener("click", () => {
  soundSystem.init();
  soundSystem.enabled = !soundSystem.enabled;
  if (soundSystem.enabled) {
    btnAudio.classList.add("enabled");
    btnAudio.querySelector("i").className = "fa-solid fa-volume-high";
  } else {
    btnAudio.classList.remove("enabled");
    btnAudio.querySelector("i").className = "fa-solid fa-volume-xmark";
  }
});

const btnCharge = document.getElementById("btn-charge");
const setCharge = (charging) => {
  soundSystem.init();
  isCharging = charging;
  charging ? btnCharge.classList.add("charging") : btnCharge.classList.remove("charging");
};
btnCharge.addEventListener("mousedown", () => setCharge(true));
btnCharge.addEventListener("mouseup", () => setCharge(false));
btnCharge.addEventListener("mouseleave", () => setCharge(false));
btnCharge.addEventListener("touchstart", (e) => {
  e.preventDefault();
  setCharge(true);
}, { passive: false });
btnCharge.addEventListener("touchend", () => setCharge(false));

document.getElementById("btn-impact").addEventListener("click", () => {
  soundSystem.init();
  triggerImpact();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    setCharge(true);
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") setCharge(false);
});

const raycaster = new THREE.Raycaster();
const mouse2D = new THREE.Vector2();
window.addEventListener("click", (event) => {
  if (currentModeTab !== "inspect" || event.target !== renderer.domElement) return;
  const rect = renderer.domElement.getBoundingClientRect();
  mouse2D.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse2D.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse2D, camera);
  if (raycaster.intersectObject(coreMesh).length > 0) triggerImpact();
});

// App startup
window.addEventListener("load", () => {
  initScene();
  drawVisualizerHUD();
  requestAnimationFrame(animate);
  switchTabMode("webcam");
});
