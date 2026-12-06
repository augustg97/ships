/* r461: the fetch bake's full-screen quad (battle.js btFetchBake): a 2 x 2 plane drawn straight into clip space */
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
