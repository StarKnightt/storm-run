import * as T from 'three'
import { V, rng } from './common.js'
import { heights } from './sea/water.js'

export function squall(scene, boat, uni, water) {
  const random = rng(440),
    uniforms = {
      ...uni,
      burst: { value: 0 },
      wash: { value: 0 },
      pace: { value: 0 },
      heightMap: water.uniforms.dispA,
      noiseMap: water.uniforms.foamTex,
      viewport: { value: 1080 },
    }
  function particles(root, n, body, frag, lines = false) {
    let g = new T.BufferGeometry(),
      p = [],
      uv = []
    for (let j = 0; j < n; j++) {
      let x = random(),
        y = random(),
        z = random(),
        w = random()
      p.push(x, y, z)
      uv.push(w, 0)
      if (lines) {
        p.push(x, y, z)
        uv.push(w, 1)
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    let m = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        heights +
        `
   uniform float flash,burst,wash,pace,viewport;
   uniform sampler2D heightMap;
   varying vec4 tint;varying float rotation;
   void main(){
     vec3 s=position;float k=uv.x;rotation=k*6.28;
     float size=.01;vec3 pos;
     vec3 white=vec3(.56,.69,.78)+flash*.36;
     ${body}
     vec4 vp=modelViewMatrix*vec4(pos,1.);
     gl_Position=projectionMatrix*vp;
     gl_PointSize=clamp(size*viewport/max(.1,-vp.z),1.,290.);
   }`,
      fragmentShader: `
    varying vec4 tint;varying float rotation;
    uniform sampler2D noiseMap;
    void main(){vec4 col=tint;
     ${frag}
     gl_FragColor=col;
    }`,
    })
    let o = lines ? new T.LineSegments(g, m) : new T.Points(g, m)
    o.frustumCulled = false
    root.add(o)
  }
  const soft = `vec2 q=gl_PointCoord-.5;col.a*=1.-smoothstep(.02,.25,dot(q,q));`
  const mist =
    soft +
    `float u=cos(rotation),v=sin(rotation);
  vec2 f=mat2(u,v,-v,u)*q;
  float n=texture2D(noiseMap,f*.73+rotation).r+.34*texture2D(noiseMap,2.1*f).r;
  col.a*=smoothstep(.32,.87,n);`
  particles(
    scene,
    31500,
    `
   vec3 wind=vec3(7.+k*2.,-23.-k*6.,6.);
   pos=mod(s*vec3(38.,23.,38.)+wind*time-cameraPosition,vec3(38.,23.,38.))-vec3(19.,11.5,19.)+cameraPosition;
   float d=distance(cameraPosition,pos);
   pos+=wind*(uv.y-.5)*(.009+.01*k);
   tint=vec4(white,(1.-dawn)*smoothstep(.65,2.,d)*(1.-smoothstep(7.,19.,d))*(.052+k*.23)*(.45+.55*uv.y));
  `,
    '',
    true,
  )
  particles(
    boat,
    16200,
    `
   float age=fract(k+time*(1.05+.46*s.z));
   float side=s.x>.5?1.:-1.;
   float amp=(.18+.39*pace+burst*1.15)*(1.-dawn);
   float v=age*.91;
   float reach=amp*(1.3+3.8*s.y);
   float x=side*(.82+.42*s.z+v*reach*(.9+s.x));
   if(k<.24)x=side*(1.28-v*reach*.49);
   float y=.14+v*(2.25+reach)-7.4*v*v;
   pos=vec3(x+v*v*1.7,y,-3.5+s.z*2.+v*(2.+pace*6.4));
   size=.004+.018*s.y*s.y;
   tint=vec4(white,.69*amp*(1.-age)*smoothstep(.04,.57,y));
 `,
    soft,
  )
  particles(
    boat,
    1140,
    `
   float age=fract(k+time*(.78+.58*s.z)),side=sign(s.x-.5);
   float energy=(.24+.44*pace+burst*1.27)*(1.-dawn);
   float t=age*.96;
   pos=vec3(side*(.94+.44*s.z+t*(.78+s.y*2.7))+t*t*1.82,.19+t*(1.45+energy*(1.26+s.y*2.1))-t*t*5.,-3.45+s.z*3.6+t*(4.+4.*pace));
   size=.14+age*.38;
   tint=vec4(white,.37*energy*(1.-age));
 `,
    mist,
  )
  particles(
    boat,
    2450,
    `
   float age=fract(k+time*(.56+.4*s.z));
   float side=sign(s.x-.5);
   float x=side*(.11+s.y*1.28);
   float z=-2.3+age*6.5;
   float fall=max(0.,age-.932);
   pos=vec3(x,.565+.03*sin(16.*age+k)+.043*wash-.61*pow(fall*15.,2.),min(4.08,z)+fall*2.);
   size=.009+.059*s.z;
   tint=vec4(white,.52*wash*(1.-dawn));
 `,
    soft,
  )
  particles(
    boat,
    750,
    `
   float age=fract(k+time*(1.4+s.y));
   float side=sign(s.x-.5);
   float z=(floor(s.z*6.)-2.5)*1.08+.41*s.y+.21*sin(17.*time+8.*s.y)*age;
   float width=1.63*(1.-.97*pow(max(0.,-z)/4.6,2.25)-.251*pow(max(z,0.)/4.05,2.));
   pos=vec3(side*(width+.031+.38*age),.61-age*age*1.3,z+age*.43);
   size=.021+.029*s.y;
   tint=vec4(white,.62*wash*(1.-dawn));
 `,
    soft,
  )
  particles(
    scene,
    10600,
    `
   float t=fract(k+time*.74);
   vec2 q=mod(s.xy*138.-cameraPosition.xz,138.)-69.+cameraPosition.xz;
   vec3 wave=swell(q);
   float h=wave.x+texture2D(heightMap,q/61.).y;
   float a=smoothstep(1.68,3.49,h);
   float shore=1.-smoothstep(1.,8.,abs(length(q-vec2(38.,-282.))-25.));
   pos=vec3(q.x,h-.18,q.y)+vec3(2.,s.z*1.71+shore*4.,3.6)*t;
   size=(1.+s.z*3.)*(.52+t);
   tint=vec4(white,(1.-dawn)*(.29*a+.38*shore+.009)*(1.-t)*smoothstep(.0,.13,t)*(1.-smoothstep(46.,69.,distance(pos,cameraPosition))));
 `,
    mist,
  )
  particles(
    scene,
    18500,
    `
  float a=s.x*6.2832,t=fract(time*(.49+.11*s.z)+k);
  float h=.45+1.34*pow(.5+.5*sin(a*9.-time*1.3),2.);
  float power=pow(.5+.5*sin(a*6.+time*2.2),4.);
  vec2 shore=vec2(38.,-282.)+vec2(cos(a),sin(a))*vec2(24.,33.)*(.91+.148*s.y+.043*sin(a*12.));
  pos=vec3(shore.x,(h+power*6.)*(.07+.93*pow(s.z,2.))*4.*t*(1.-t)-.69,shore.y)+vec3(.6+t*2.,0.,2.8)*t;
  size=(.18+1.83*t)*(.35+k);
  tint=vec4(white,(1.-dawn)*.48*(1.-t)*(.53+power));
 `,
    mist,
  )
  return (b, h) => {
    uniforms.burst.value = b.impact
    uniforms.wash.value = b.wet
    uniforms.pace.value = Math.abs(b.speed) / 7
    uniforms.viewport.value = h
  }
}
