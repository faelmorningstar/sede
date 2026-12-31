// CALMA: a opção "Menos clarões". Funciona como o regulador de luz de uma sala: a lâmpada pode mudar, mas nunca de estalo.
// Por quê aqui, no fim do desenho: vale para todos os golpes, também os que ainda vamos criar, sem mexer em nenhum efeito.
// São dois cuidados: (A) clarão grande: cada pedaço da tela só clareia ou escurece um pouco por vez;
// (B) desenho miúdo que treme muito rápido (ciclone, listras do cordel correndo): vira um borrão macio, como foto de longa exposição.
import * as THREE from 'three';
const LX = 48, LY = 27, RITMO = .42;   // RITMO = quanto a luz de um pedaço pode mudar por segundo (0 = preto, 1 = branco)
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', LUZ = 'const vec3 L=vec3(.2126,.7152,.0722);vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}';
export class Calma {
  constructor() {
    this.tam = new THREE.Vector2(); this.zero = true; this.luz = [this.alvo(LX, LY), this.alvo(LX, LY)]; this.longa = []; this.foto = [];
    const m = (fragmentShader, nomes) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u;' + LUZ + fragmentShader, uniforms: Object.fromEntries(nomes.map(n => [n, { value: null }])), depthTest: false, depthWrite: false });
    // 1) foto de longa exposição: onde a tela treme demais, o quadro novo entra aos poucos
    this.expoe = m(`uniform sampler2D foto,longa,luz;uniform float zero,dt;void main(){vec3 c=lin(texture2D(foto,u).rgb),h=texture2D(longa,u).rgb;
      float w=smoothstep(.8,2.,texture2D(luz,u).b)*(1.-zero);gl_FragColor=vec4(mix(c,h,w*exp(-dt*3.6)),1.);}`, ['foto', 'longa', 'luz', 'zero', 'dt']);
    // 2) medida por pedaço: vermelho = luz agora; verde = luz permitida; azul = quanto o pedaço vem tremendo (mudança por segundo)
    this.mede = m(`uniform sampler2D foto,velha,longa,luz;uniform float zero,dt;void main(){vec2 c=1./vec2(${LX}.,${LY}.);float s=0.,e=0.;
      for(int y=0;y<8;y++)for(int x=0;x<8;x++){vec2 p=u+((vec2(x,y)+.5)/8.-.5)*c;s+=dot(texture2D(longa,p).rgb,L);e+=abs(dot(lin(texture2D(foto,p).rgb)-lin(texture2D(velha,p).rgb),L));}s/=64.;e/=64.*max(dt,.004);
      vec4 a=texture2D(luz,u);float v=a.g+clamp(s-a.g,-${RITMO}*dt,${RITMO}*dt);gl_FragColor=vec4(s,mix(v,s,zero),mix(a.b+(e-a.b)*(1.-exp(-dt*(e>a.b?9.:2.5))),0.,zero),1.);}`, ['foto', 'velha', 'longa', 'luz', 'zero', 'dt']);
    // 3) quadro final com a luz corrigida
    this.poe = m(`uniform sampler2D longa,luz;void main(){vec2 k=texture2D(luz,u).rg;vec3 c=texture2D(longa,u).rgb;float g=(k.g+.004)/(k.r+.004),q=min(g,1.8);
      c=g<1.?c*g:mix(c*q,vec3(k.g),clamp(k.g-k.r*q,0.,1.)*.6);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`, ['longa', 'luz']);
    this.folha = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mede); this.folha.frustumCulled = false; this.cena = new THREE.Scene(); this.cena.add(this.folha); this.cam = new THREE.Camera();
  }
  alvo(w, h) { return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
  recomeca() { this.zero = true; }
  pinta(r, material, valores, destino) { for (const n in valores) material.uniforms[n].value = valores[n]; this.folha.material = material; r.setRenderTarget(destino); r.render(this.cena, this.cam); }
  aplica(r, dt) {
    const t = r.getDrawingBufferSize(this.tam); if (!this.foto[0] || this.foto[0].image.width !== t.x || this.foto[0].image.height !== t.y) {
      this.solta(); this.foto = [0, 1].map(() => { const f = new THREE.FramebufferTexture(t.x, t.y); f.generateMipmaps = false; f.minFilter = f.magFilter = THREE.LinearFilter; return f; }); this.longa = [this.alvo(t.x, t.y), this.alvo(t.x, t.y)]; this.zero = true; }
    const zero = this.zero ? 1 : 0, limpa = r.autoClear; dt = Math.min(.1, dt); this.zero = false; r.autoClear = false; this.foto.reverse(); this.longa.reverse(); this.luz.reverse();
    const [foto, velha] = this.foto, [longa, antiga] = this.longa, [luz, antes] = this.luz; r.copyFramebufferToTexture(foto);
    this.pinta(r, this.expoe, { foto, longa: antiga.texture, luz: antes.texture, zero, dt }, longa);
    this.pinta(r, this.mede, { foto, velha, longa: longa.texture, luz: antes.texture, zero, dt }, luz);
    this.pinta(r, this.poe, { longa: longa.texture, luz: luz.texture }, null); r.autoClear = limpa;
  }
  solta() { [...this.foto, ...this.longa].forEach(x => x.dispose()); }
}
