import * as T from 'three'
import { SpectralCascade } from './ocean-system.js'
import { validateFragmentIFFT } from './fft-pipeline.js'
import { V, rng, grid } from '../common.js'
import { waves } from '../navigation.js'
import { atmosphere } from '../sky.js'

// Coherent noise from the metre scale down to small threads of froth.
export function noiseMap() {
  const n = 512,
    r = rng(78),
    data = new Uint8Array(n * n * 4),
    t = new Float32Array(n * n)
  for (let i = 0; i < t.length; i++) t[i] = r()
  for (let i = 0; i < t.length; i++) {
    let sum = 0,
      amp = 0.46
    for (let h = 64; h >= 1; h /= 2) {
      let x = (i % n) / h,
        y = (i >> 9) / h,
        a = x | 0,
        b = y | 0,
        u = x - a,
        v = y - b,
        s = n / h
      u *= u * (3 - 2 * u)
      v *= v * (3 - 2 * v)
      sum +=
        amp *
        ((1 - v) * ((1 - u) * t[b * s + a] + u * t[b * s + ((a + 1) % s)]) +
          v * ((1 - u) * t[((b + 1) % s) * s + a] + u * t[((b + 1) % s) * s + ((a + 1) % s)]))
      amp *= 0.69
    }
    data[4 * i] = Math.min(255, sum * 183)
    data[4 * i + 1] = t[i] * 255
    data[4 * i + 2] = r() * 255
    data[4 * i + 3] = r() * 255
  }
  let tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const heights = `
uniform float time,dawn;
vec3 swell(vec2 p){
 vec3 w=vec3(0.);
 ${waves
   .map(
     ([kx, kz, omega, amp, phase]) => `{
 vec2 k=vec2(${kx},${kz});float a=dot(k,p)-${omega}*time+(${phase.toFixed(5)});
 float s=cos(a);
 w+=${amp}*vec3(s+.14*(2.*s*s-1.),-sin(a)*(1.+.56*s)*k);
 }`,
   )
   .join('\n')}
 return w*(1.-.988*dawn)*(1.-.8*smoothstep(303.,361.,-p.y));
}`
const vertex =
  heights +
  `
uniform sampler2D dispA,dispB;
varying vec3 world,wave;
varying vec2 base;
void main(){
 base=position.xz+floor(cameraPosition.xz*4.)*.25;
 wave=swell(base);
 float dist=length(cameraPosition.xz-base);
 float f=(1.-.92*dawn)*(1.-.46*smoothstep(300.,355.,-base.y));
 vec3 d=texture2D(dispA,base/61.).xyz+(1.-smoothstep(14.,38.,dist))*texture2D(dispB,base/8.7).xyz;
 world=vec3(base.x,wave.x,base.y)+d*f;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragment =
  atmosphere +
  `
uniform sampler2D dispA,dispB,slopeA,slopeB,foamTex;
uniform vec3 boat,lantern;
uniform mat4 inverseHull,mirrorVP;
uniform sampler2D mirror;
uniform vec2 dir;
uniform float speed,impact;
varying vec3 world,wave;
varying vec2 base;
float noise(vec2 p){return texture2D(foamTex,p).r;}
float drops(vec2 p){
 vec2 i=floor(p),u=fract(p)-.5;
 vec3 r=texture2D(foamTex,(i+.5)/512.,-5.).gba;
 float t=fract(time*1.93+r.x);
 float len=length((u+(r.yz-.5)*.39)*vec2(1.3,1.1));
 return exp(-abs(len-t*.22)*36.)*(1.-t)*step(.65,r.y);
}
void main(){
 vec3 delta=world-cameraPosition;
 float dist=length(delta);
 vec3 v=-delta/dist;
 float far=smoothstep(10.,110.,dist);
 float wind=(1.-.89*dawn)*(1.-.48*smoothstep(300.,355.,-world.z));
 vec2 uv=base/61.,uv2=base/8.7;
 vec4 A=texture2D(slopeA,uv),B=texture2D(slopeB,uv2);
 float ja=texture2D(dispA,uv).w,jb=texture2D(dispB,uv2).w;
 vec2 slope=wave.yz+wind*(A.xy/max(vec2(.38),1.+A.zw)+B.xy*(1.-.85*far)/max(vec2(.41),1.+B.zw));
 vec2 drift=vec2(.055,.123)*time;
 vec2 p=world.xz;
 vec2 ripples=texture2D(foamTex,(p-drift)*.043).gb-.5;
 slope+=ripples*.112*wind;
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 r=reflect(-v,N);
 float fres=.032+.95*pow(1.-sat(dot(N,v)),4.5);
 float high=smoothstep(-2.1,3.4,world.y);
 vec3 lightDir=normalize(beacon-world);
 float lit=pow(sat(dot(-lightDir,beam)),360.);
 float spec=pow(sat(dot(r,lightDir)),82.)*(.28+lit*3.)*min(1.,115./length(beacon-world));
 float shade=.58+.42*high;
 vec3 refl=sky(normalize(vec3(r.x,abs(r.y)+.018,r.z)));
 vec3 deep=vec3(.013,.059,.082)*(.56+high*1.11+flash*1.16);
 deep+=vec3(.018,.11,.115)*high*high*(1.-fres)*(.44+flash);
 vec3 col=mix(deep,refl*shade,.15+fres*.79);
 col+=vec3(.48,.62,.75)*pow(sat(dot(r,strike)),47.)*(flash+.053);
 col+=vec3(1.,.84,.58)*(spec+lit*.14)*(1.-dawn);
 col+=vec3(.99,.65,.31)*pow(sat(dot(r,sun)),380.)*dawn;
 vec2 offset=p-boat.xz;
 vec2 local=vec2(dot(offset,vec2(dir.y,-dir.x)),dot(offset,dir));
 float x=abs(local.x),z=local.y;
 float n=noise((base-drift)*.071);
 float bubble=noise((base-drift*2.)*.45+vec2(n*.082));
 float lace=noise(p*1.51-drift*.7);
 float streak=noise(vec2(p.x-.39*p.y,p.y-time*2.)*vec2(.35,.035)+n*.09);
 float foam=sat((.64-ja)*2.13+(.55-jb)*.77+(high-.7)*.62);
 foam*=smoothstep(.14,.65,n+.25*bubble);
 float breaker=smoothstep(2.,4.,world.y+(n-.5)*3.)*smoothstep(.31,.6,bubble);
 foam=max(foam,breaker);
 float edge=abs(x-(1.37+.185*z))+.93*(n-.5);
 float wake=exp(-abs(edge)*2./(1.+.1*max(0.,z)))*smoothstep(-4.,-.6,z)*(1.-smoothstep(3.,24.,z));
 wake+=smoothstep(2.,5.,z)*exp(-x*.42-.093*z)*1.48;
 float slap=exp(-abs(x-1.28)*2.-.22*abs(z+1.3))*(1.03+impact*1.91);
 float shore=min(length((p-beacon.xz)*vec2(1.,.8))-25.,length(p-vec2(-99.,-320.))-56.);
 foam+=(wake*speed+slap*(1.-dawn))*(n+.46*bubble+.32)+1.36*exp(-abs(shore)*.174)*(1.-dawn);
 foam=sat(foam+(streak-.51)*.76+(bubble-.5)*.5+(lace-.49)*.47);
 foam=foam*smoothstep(.08,.47,foam);
 vec3 milk=vec3(.54,.66,.74)*(.63+flash*.62+lit*.42+dawn*.62)*(.57+.78*lace)*(.69+.32*high);
 col=mix(col,milk,foam*(1.-dawn*.98));
 col+=vec3(.11,.16,.19)*drops(p*3.7)*(1.-dawn)*(1.-far);
 float contact=length(vec2(x*.73,z*.251));
 col*=.42+.58*smoothstep(.75,1.68,contact);
 vec3 L=lantern-world;
 col+=vec3(1.,.44,.105)*(.091+pow(sat(dot(normalize(L),r)),42.)*2.5+foam*.21)/(1.+dot(L,L)*.49);
 float mist=1.-exp(-dist*(.0044+.0016*(1.-high))*(1.-.32*dawn));
 col=mix(col,haze,mist);
 if(dawn>.001){
    vec4 proj=mirrorVP*vec4(world.x,0.,world.z,1.);
    vec2 st=proj.xy/proj.w*.5+.5;
    st+=vec2(slope.x*.103,slope.y*.53);
    vec4 sceneColor=texture2D(mirror,clamp(st,vec2(.002),vec2(.998)));
    sceneColor=.5*sceneColor+.25*(texture2D(mirror,st+vec2(.0005,.0021))+texture2D(mirror,st-vec2(.0005,.0021)));
    vec3 reflection=pow(max(sceneColor.rgb,vec3(0.)),vec3(.47));
    col=mix(col,reflection*vec3(.81,.83,.89),dawn*sceneColor.a*.91);
 }
 col+=shaft(-v,dist);

 vec3 h=(inverseHull*vec4(world,1.)).xyz;
 float inner=1.57*(1.-.97*pow(max(-h.z,0.)/4.6,2.25)-.251*pow(max(h.z,0.)/4.05,2.));
 if(h.y>.39 && h.z<4.024 && h.z>-4.52 && abs(h.x)<inner)discard;
 gl_FragColor=vec4(col,1.);
}`
export function ocean(renderer, scene, uni) {
  const validation = validateFragmentIFFT(renderer)
  if (!validation.pass) throw Error('IFFT failed ' + JSON.stringify(validation))
  let spectrum = {
    windSpeed: 17,
    fetchMeters: 36000,
    peakEnhancement: 2.8,
    swell: 0.34,
    directionDegrees: -111,
    scale: 1.13,
    shortWaveFade: 0.012,
    directionality: 0.95,
  }
  const cascades = [61, 8.7].map(
    (patchLength, j) =>
      new SpectralCascade(renderer, {
        patchLength,
        resolution: 256,
        seed: 145 + j,
        cutoffLow: (2 * Math.PI) / (j ? 1.12 : 7.8),
        cutoffHigh: (2 * Math.PI) / (j ? 0.08 : 1.121),
        gravity: 9.81,
        depth: 500,
        amplitude: 0.63,
        choppiness: 1.38,
        foamRecovery: 0.64,
        local: spectrum,
        swell: { ...spectrum, scale: 0.38, directionDegrees: -59 },
      }),
  )
  const uniforms = { ...uni }
  for (let [k, value] of Object.entries({
    foamTex: noiseMap(),
    boat: V(),
    inverseHull: new T.Matrix4(),
    dir: new T.Vector2(),
    lantern: V(),
    speed: 0,
    impact: 0,
    dispA: null,
    dispB: null,
    slopeA: cascades[0].derivatives.texture,
    slopeB: cascades[1].derivatives.texture,
  }))
    uniforms[k] = { value }
  const stretch = (u) => {
    const v = u * 2 - 1
    return v * (17 + 45 * v * v + 492 * v ** 8)
  }
  let surface = new T.Mesh(
    grid(488, 488, (u, v) => [stretch(u), 0, stretch(v)]),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
    }),
  )
  surface.frustumCulled = false
  scene.add(surface)
  let prev = -2
  function update(b, lantern, hull) {
    uniforms.inverseHull.value.copy(hull.matrixWorld).invert()
    let dt = b.t - prev
    if (dt < 0 || dt > 0.3)
      for (let c of cascades) {
        c.clearHistoryTargets()
        for (let k = 5; k > 0; k--) c.update(b.t - k / 14, 1 / 14)
      }
    if (dt !== 0) for (let c of cascades) c.update(b.t, Math.min(0.1, Math.abs(dt)))
    prev = b.t
    uniforms.dispA.value = cascades[0].displacement
    uniforms.dispB.value = cascades[1].displacement
    uniforms.boat.value.set(b.x, b.y, b.z)
    uniforms.dir.value.set(Math.sin(b.yaw), Math.cos(b.yaw))
    uniforms.lantern.value.copy(lantern)
    uniforms.speed.value = Math.abs(b.speed) / 7
    uniforms.impact.value = b.impact
  }
  const mirror = new T.WebGLRenderTarget(1920, 1080, { type: T.HalfFloatType })
  const camera = new T.PerspectiveCamera()
  uniforms.mirror = { value: mirror.texture }
  uniforms.mirrorVP = { value: new T.Matrix4() }
  const clip = [new T.Plane(V(0, 1, 0), 0)]
  function reflect(cam, b, sky) {
    if (b.dawn <= 0) return
    camera.copy(cam)
    camera.position.y = -cam.position.y
    const up = V(0, 1, 0).applyQuaternion(cam.quaternion)
    camera.up.set(up.x, -up.y, up.z)
    let forward = cam.getWorldDirection(V())
    forward.y *= -1
    camera.lookAt(camera.position.clone().add(forward))
    camera.updateMatrixWorld()
    uniforms.mirrorVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    renderer.setRenderTarget(mirror)
    renderer.setClearAlpha(0)
    surface.visible = sky.visible = false
    renderer.clippingPlanes = clip
    renderer.shadowMap.autoUpdate = false
    renderer.render(scene, camera)
    renderer.clippingPlanes = []
    renderer.shadowMap.autoUpdate = true
    renderer.setClearAlpha(1)
    renderer.setRenderTarget(null)
    surface.visible = sky.visible = true
  }
  return { update, validation, uniforms, reflect }
}
