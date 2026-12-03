varying vec3 vWorldPos;
varying vec2 vTexCoord;

uniform vec3 uCameraPos;
uniform vec3 uLightDir;
uniform vec3 uShallowColor;
uniform vec3 uDeepColor;
uniform float uAlpha;

void main() { //water shader found online
    // Approximate surface normal from world position changes across pixels
    vec3 dPdx = dFdx(vWorldPos);
    vec3 dPdy = dFdy(vWorldPos);
    vec3 normal = normalize(cross(dPdy, dPdx));

    vec3 viewDir = normalize(uCameraPos - vWorldPos);
    vec3 lightDir = normalize(-uLightDir);

    // Fresnel-like term: stronger reflection at grazing angles
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
    vec3 baseColor = mix(uShallowColor, uDeepColor, clamp(fresnel, 0.0, 1.0));

    // Diffuse and Blinn-Phong specular lighting
    float diff = max(dot(normal, lightDir), 0.0);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 64.0);

    vec3 sunColor = vec3(1.0, 0.96, 0.88);
    vec3 finalColor = baseColor * (0.35 + 0.65 * diff) + sunColor * spec * 0.8;

    gl_FragColor = vec4(finalColor, uAlpha);
}
