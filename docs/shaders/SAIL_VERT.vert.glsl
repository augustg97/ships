/* vN is in the WORLD frame (r394): the view rotation, transposed, takes the eye-frame normal back */
varying vec2 vUv; varying vec3 vN;
void main(){ vUv=uv; vN=normalize((vec4(normalMatrix*normal, 0.0)*viewMatrix).xyz);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }
