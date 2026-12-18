#ifndef LUNYX_SHADOW_PROJECTION
#define LUNYX_SHADOW_PROJECTION
vec4 shadowDistort(vec4 clipPosition) {
    float radius = length(clipPosition.xy);
    float scale = mix(0.18, 1.0, radius);
    clipPosition.xy /= max(scale, 0.18);
    return clipPosition;
}
#endif
