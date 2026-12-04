uniform sampler2D tDiffuse;
varying vec2 vUv;

void main() {
    vec4 color = texture2D(tDiffuse, vUv);
    color.rgb = vec3(1.0) - color.rgb; // Invert the color
    gl_FragColor = color;
}