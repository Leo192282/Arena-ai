#include "/lib/options.glsl"
uniform sampler2D gtexture;
uniform sampler2D lightmap;
uniform sampler2D shadowtex0;
uniform vec3 shadowLightPosition;
uniform int worldTime;
uniform float frameTimeCounter;
uniform float rainStrength;
varying vec2 texCoord;
varying vec2 lightCoord;
varying vec4 vertexColor;
varying vec3 viewNormal;
varying vec4 shadowPosition;
varying vec3 worldPosition;
varying float materialId;
float daylight() {
    float t = float(worldTime);
    return clamp(1.0 - smoothstep(12000.0, 14000.0, t) + smoothstep(22000.0, 24000.0, t), 0.0, 1.0);
}
float sampleShadow(vec2 uv, float compareDepth) {
    return step(compareDepth, texture2D(shadowtex0, uv).r);
}
float softShadow(vec4 shadowClip) {
    vec3 pos = shadowClip.xyz / max(shadowClip.w, 0.00001);
    pos = pos * 0.5 + 0.5;
    if (pos.x < 0.002 || pos.x > 0.998 || pos.y < 0.002 || pos.y > 0.998 || pos.z < 0.0 || pos.z > 1.0) return 1.0;
    float compareDepth = pos.z - 0.0012;
#if SOFT_SHADOWS == 1
    float total = 0.0;
    for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
            vec2 offset = vec2(float(x), float(y)) / 2048.0;
            total += sampleShadow(clamp(pos.xy + offset, 0.001, 0.999), compareDepth);
        }
    }
    return total / 9.0;
#else
    return sampleShadow(pos.xy, compareDepth);
#endif
}
/* DRAWBUFFERS:0 */
void main() {
    vec4 surface = texture2D(gtexture, texCoord) * vertexColor;
    if (surface.a < 0.1) discard;
    vec3 vanillaLight = texture2D(lightmap, lightCoord).rgb;
    float sky = clamp((lightCoord.y - 0.03125) / 0.9375, 0.0, 1.0);
    float sunlitFace = max(dot(normalize(viewNormal), normalize(shadowLightPosition)), 0.0);
    float visibility = softShadow(shadowPosition);
    float strength = SHADOW_STRENGTH * sky * daylight() * (1.0 - rainStrength * 0.55);
    float lightFactor = 1.0 - (1.0 - visibility) * strength;
    lightFactor *= 0.90 + 0.10 * sunlitFace * sky * daylight();
    vec3 color = surface.rgb * vanillaLight * lightFactor;
    float timeOfDay = float(worldTime);
    float sunset = smoothstep(10500.0, 12000.0, timeOfDay) * (1.0 - smoothstep(13000.0, 14500.0, timeOfDay));
    float sunrise = smoothstep(21500.0, 22500.0, timeOfDay) * (1.0 - smoothstep(23500.0, 24000.0, timeOfDay));
    float warmth = max(sunset, sunrise) * sky * 0.28;
    color *= mix(vec3(1.0), vec3(1.12, 0.98, 0.88), warmth);
#ifdef LUNYX_WATER
    if (materialId > 10000.5 && materialId < 10001.5) {
        float wave = sin(worldPosition.x * 0.38 + frameTimeCounter * 0.8) * cos(worldPosition.z * 0.43 - frameTimeCounter * 0.65);
        float glint = pow(max(0.0, wave), 4.0) * WATER_SHIMMER * sky;
        color = mix(color, color * vec3(0.88, 1.05, 1.11), WATER_SHIMMER * 0.38);
        color += vec3(0.23, 0.37, 0.40) * glint;
    }
#endif
    gl_FragData[0] = vec4(clamp(color, 0.0, 1.0), surface.a);
}
