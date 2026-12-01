uniform float uTime;

varying vec3 vWorldPos;
varying vec2 vTexCoord;

float waveHeight(vec2 p, float t) {
    float w1 = sin(p.x * 1.4 + t * 2.0) * 0.12;
    float w2 = cos(p.y * 1.9 + t * 1.5) * 0.08;
    float w3 = sin((p.x + p.y) * 0.9 - t * 1.2) * 0.10;
    return w1 + w2 + w3;
}

void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    worldPos.y += waveHeight(worldPos.xz, uTime);
    vWorldPos = worldPos.xyz;
    vTexCoord = uv;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
}
