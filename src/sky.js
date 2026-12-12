import * as T from 'three'
import { V, rng, canvas, maps, put } from './common.js'
import { lamp, weather } from './navigation.js'

function lightning(seed) {
  let rnd = rng(seed)
  return canvas(1536, 1024, (c) => {
    c.globalCompositeOperation = 'lighter'
    function fork(x, y, dx, dy, width, depth) {
      let pts = [
        [x, y],
        [x + dx, y + dy],
      ]
      for (let k = 0; k < 8; k++) {
        let next = []
        for (let i = 1; i < pts.length; i++) {
          let [a, b] = pts[i - 1],
            [u, v] = pts[i],
            s = Math.hypot(u - a, v - b)
          next.push(
            [a, b],
            [(a + u) / 2 + (rnd() - 0.5) * s * 0.62, (b + v) / 2 + (rnd() - 0.5) * s * 0.29],
          )
        }
        pts = [...next, pts.at(-1)]
      }
      c.beginPath()
      for (let [a, b] of pts) c.lineTo(a, b)
      for (let [w, l] of [
        [20, 0.009],
        [6, 0.061],
        [1.63, 0.31],
        [1, 0.98],
      ]) {
        c.lineJoin = 'round'
        c.lineWidth = width * w
        c.strokeStyle = 'rgba(255,255,255,' + (l * width) / 1.57 + ')'
        c.stroke()
      }
      if (depth)
        for (let i = 0; i < (depth === 2 ? 14 : 3); i++) {
          let p = pts[Math.floor(18 + rnd() * 190)]
          fork(
            ...p,
            (rnd() - 0.5) * dy * 0.73,
            dy * (0.07 + rnd() * 0.29),
            width * (0.32 + rnd() * 0.22),
            depth - 1,
          )
        }
    }
    fork(660, 0, 108, 1024, 1.8, 2)
  })
}
export const atmosphere = `
uniform float time,flash,dawn;
uniform vec3 strike,beam,beacon,sun,haze;
uniform sampler2D skyMap;
float sat(float x){return clamp(x,0.,1.);}
vec3 sky(vec3 d){
 float a=atan(d.x,-d.z)*.159155;
 float h=max(.0,d.y);
 vec2 uv=vec2(.713+a+time*.0018,.505+asin(min(.999,h))*.41);
 float low=texture2D(skyMap,uv*vec2(1.,1.16)-vec2(time*.003,.06)).g;
 float cloud=texture2D(skyMap,uv+vec2(low-.5,low-.5)*.043).g;
 float n=smoothstep(.285,.81,cloud*.74+low*.26);
 float fall=exp(-h*7.);
 float dist=length(d-strike);
 float scatter=exp(-dist*4.8);
 vec3 col=vec3(.032,.059,.108)+vec3(.19,.238,.29)*n+vec3(.21,.269,.31)*fall*(1.-.76*n);
 col+=vec3(.68,.79,1.)*flash*(.042+.215*n+scatter*(.32+.56*n));
 float light=max(dot(d,sun),0.);
 vec3 morning=mix(vec3(.42,.56,.72),vec3(1.,.703,.483),exp(-h*5.));
 morning+=vec3(.28,.22,.14)*pow(light,12.)+vec3(.64,.51,.38)*pow(light,340.)+vec3(1.)*smoothstep(.99992,.99998,light);
 morning*=.67+.51*n;
 return mix(col,morning,dawn);
}
// Closest approach to the beam in its transverse plane. Integrate a soft
// cone profile only up to the first visible surface along this view ray.
vec3 shaft(vec3 rd,float tMax){
 vec3 oc=cameraPosition-beacon;
 float a=dot(oc,beam),b=dot(rd,beam),den=max(.0001,1.-b*b);
 float t=clamp((a*b-dot(oc,rd))/den,0.,tMax);
 float l=a+b*t;
 float width=max(1.1,1.1+l*.052);
 float q=length(oc+rd*t-beam*l)/width;
 float energy=(.48*exp(-q*q*1.98)+.087*exp(-q*q*.18))*smoothstep(0.,6.,l)*exp(-max(l,0.)*.004);
 return vec3(1.,.866,.614)*energy*(1.-dawn*.95)*min(1.,t*.12);
}
`
export function atmosphereSystem(scene, renderer) {
  let uni = {}
  const bolts = [33, 55, 87, 79, 36].map(lightning)
  for (let [key, value] of Object.entries({
    skyMap: maps.clouds,
    bolt: bolts[0],
    time: 0,
    dawn: 0,
    flash: 0,
    strike: V(),
    sun: V(-0.24, 0.079, -1).normalize(),
    beacon: V(...lamp),
    beam: V(),
    haze: V(),
  }))
    uni[key] = { value }
  let dome = new T.Mesh(
    new T.SphereGeometry(900, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: uni,
      vertexShader: `
 varying vec3 look;void main(){look=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position.z=gl_Position.w*.999999;}
 `,
      fragmentShader:
        atmosphere +
        `
 uniform sampler2D bolt;
 varying vec3 look;
 void main(){
  vec3 d=normalize(look);
  vec3 col=sky(d);
  float x=dot(d.xz,vec2(-strike.z,strike.x));
  vec2 uv=vec2(.5+x*1.27,d.y*1.97);
  if(dot(d,strike)>.72&&abs(x)<.39&&uv.y>0.&&uv.y<1.){
   float boltLight=texture2D(bolt,uv).a*(1.-smoothstep(.48,1.,uv.y))*smoothstep(.0,.023,uv.y);
   col+=vec3(.7,.84,1.)*(boltLight*1.72+.2*exp(-abs(x)*28.))*flash;
  }
  col=mix(haze,col,smoothstep(-.019,.068,d.y));
  gl_FragColor=vec4(col+shaft(d,850.),1.);
 }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 20
  scene.add(dome)
  scene.fog = new T.FogExp2(0x43556c, 0.004)
  let fill = put(scene, new T.HemisphereLight(0xb8d6ff, 0x485369, 1))
  let key = put(scene, new T.DirectionalLight(0xbad5ff, 1))
  scene.add(key.target)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 65 })
  key.shadow.normalBias = 0.017
  key.shadow.bias = -0.00025
  let search = put(scene, new T.DirectionalLight(0xffe2ad, 1), ...lamp)
  scene.add(search.target)
  function update(b) {
    let { i, bearing, flash } = weather(b.t),
      d = b.dawn
    flash *= 1 - d
    uni.time.value = b.t
    uni.dawn.value = d
    uni.flash.value = flash
    uni.bolt.value = bolts[i % bolts.length]
    uni.strike.value.set(Math.sin(bearing), 0.205, -Math.cos(bearing)).normalize()
    let angle = -1.21 + 0.61 * b.t,
      dist = Math.hypot(b.x - lamp[0], b.z - lamp[2])
    let beam = uni.beam.value.set(Math.sin(angle), -32 / Math.max(68, dist), Math.cos(angle)).normalize()
    let aim = V(b.x, b.y, b.z).sub(uni.beacon.value).normalize()
    search.target.position.set(b.x, b.y, b.z)
    search.intensity = 7 * Math.pow(Math.max(0, aim.dot(beam)), 350) * (1 - d)
    uni.haze.value
      .set(0.252, 0.317, 0.392)
      .addScaledVector(V(0.39, 0.428, 0.48), flash)
      .lerp(V(0.965, 0.737, 0.575), d)
    scene.fog.color.setRGB(...uni.haze.value.toArray(), T.SRGBColorSpace)
    scene.fog.density = 0.0035 - 0.001 * d
    fill.intensity = 0.64 + flash * 2.15 + d * 1.32
    key.target.position.set(b.x, b.y, b.z)
    key.position
      .copy(key.target.position)
      .addScaledVector(V(-0.55, 0.63, -0.63).lerp(uni.sun.value, d), 26)
    key.intensity = 1.04 + flash * 6 + d * 2.4
    key.color.set(0xadcfff).lerp(new T.Color(0xffbd84), d)
    renderer.toneMappingExposure = 1.1 - d * 0.25
  }
  return { uni, update, dome }
}
