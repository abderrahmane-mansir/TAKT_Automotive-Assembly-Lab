import * as T from "three";
// One optional display pass. Compare nearby linear depths at two radii.
export function grade(r: T.WebGLRenderer, c: T.PerspectiveCamera) {
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: 2,
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const size = new T.Vector2(),
    bounds = new T.Vector2();
  const mat = new T.ShaderMaterial({
    uniforms: {
      beauty: { value: rt.texture },
      depthMap: { value: rt.depthTexture },
      size: { value: size },
      clipPlanes: { value: bounds },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 st;uniform sampler2D beauty,depthMap;uniform vec2 clipPlanes,size;
 float depthAt(vec2 uv){float n=clipPlanes.x,f=clipPlanes.y;return n*f/(f-texture2D(depthMap,uv).r*(f-n));}
 void main(){
 float z=depthAt(st),ao=0.;
 for(int i=0;i<6;i++){
 float f=float(i),a=2.4*f;
 vec2 stepUV=vec2(cos(a),sin(a))*clamp(.038*size.y/z,1.,8.)*(1.+f*.22)/size;
 float d=z-depthAt(st+stepUV),b=z-depthAt(st-stepUV);
 ao+=smoothstep(.008,.09,d+b)*(1.-smoothstep(.13,.56,max(abs(d),abs(b))));
 }
 vec2 q=st-.5;
 vec3 col=texture2D(beauty,st).rgb*(1.-.055*ao)*(1.-.42*dot(q,q));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  return {
    draw(scene: T.Scene) {
      r.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y)
        rt.setSize(size.x, size.y);
      bounds.set(c.near, c.far);
      r.setRenderTarget(rt);
      r.render(scene, c);
      r.setRenderTarget(null);
      r.info.autoReset = false;
      r.render(quad, c);
      r.info.autoReset = true;
    },
    dispose() {
      rt.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}
