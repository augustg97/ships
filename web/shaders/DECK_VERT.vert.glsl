varying vec3 vN; varying vec3 vP; varying vec3 vO;
/* r352: the sun in HULL space, for a deck with another deck built over it. uSun is a world
   direction (r394), so the model rotation, transposed, takes it there. */
uniform vec3 uSun; varying vec3 vLo; varying vec3 vEo;   // vEo: the eye from this point, hull space (r396)
/* vO is the HULL-space position: the covering is measured in the ship's own metres, so it
   must not ride the pose — a heeled or sea-borne ship keeps her planks where they were laid. */
void main(){ vN=normalize((vec4(normalMatrix*normal, 0.0)*viewMatrix).xyz); vO=position;
  mat3 mv = mat3(modelMatrix);   // the transpose of a rotation is its inverse, by columns (GLSL ES 1.00 has no transpose)
  vLo = normalize(vec3(dot(mv[0], uSun), dot(mv[1], uSun), dot(mv[2], uSun)));
  vec4 wp = modelMatrix*vec4(position,1.0); vP=wp.xyz;
  vec3 ev = cameraPosition - vP; vEo = vec3(dot(mv[0], ev), dot(mv[1], ev), dot(mv[2], ev));
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
