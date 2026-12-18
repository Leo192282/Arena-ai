#include "/lib/shadow_projection.glsl"
uniform mat4 gbufferModelViewInverse;
uniform mat4 shadowModelView;
uniform mat4 shadowProjection;
uniform vec3 cameraPosition;
attribute vec4 mc_Entity;
varying vec2 texCoord;
varying vec2 lightCoord;
varying vec4 vertexColor;
varying vec3 viewNormal;
varying vec4 shadowPosition;
varying vec3 worldPosition;
varying float materialId;
void main() {
    vec4 viewPos = gl_ModelViewMatrix * gl_Vertex;
    vec4 playerPos = gbufferModelViewInverse * viewPos;
    gl_Position = gl_ProjectionMatrix * viewPos;
    texCoord = (gl_TextureMatrix[0] * gl_MultiTexCoord0).xy;
    lightCoord = (gl_TextureMatrix[1] * gl_MultiTexCoord1).xy;
    vertexColor = gl_Color;
    viewNormal = normalize(gl_NormalMatrix * gl_Normal);
    shadowPosition = shadowDistort(shadowProjection * shadowModelView * playerPos);
    worldPosition = playerPos.xyz + cameraPosition;
    materialId = mc_Entity.x;
}
