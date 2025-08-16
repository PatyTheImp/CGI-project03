#version 300 es

precision mediump float;

const int MAX_LIGHTS = 8;

struct LightInfo {
    vec4 pos; // in camera coordinates
    vec3 Ia;
    vec3 Id;
    vec3 Is;
};

struct MaterialInfo {
    vec3 Ka;
    vec3 Kd;
    vec3 Ks;
    float shininess;
};

uniform int u_n_lights_frag;
uniform LightInfo u_light[MAX_LIGHTS]; // The array of lights present in the scene
uniform MaterialInfo u_material; // The material of the object being drawn
uniform bool u_use_normals;

in vec3 v_normal;
in vec3 v_light[MAX_LIGHTS];
in vec3 v_viewer;

out vec4 color;

void main() {
    vec3 N = normalize(v_normal);
    vec3 V = normalize(v_viewer);
    
    vec3 ambientColor = vec3(0.0);
    vec3 diffuseColor = vec3(0.0);
    vec3 specularColor = vec3(0.0);

    for (int i = 0; i < u_n_lights_frag; i++) {
        vec3 L = normalize(v_light[i]);
        vec3 H = normalize(L+V);

        float diffuseFactor = max(dot(L, N), 0.0);
        float specularFactor = pow(max(dot(N, H), 0.0), u_material.shininess);

        ambientColor += u_light[i].Ia * u_material.Ka;
        diffuseColor += diffuseFactor * u_light[i].Id * u_material.Kd;
        if (dot(L, N) >= 0.0)
            specularColor += specularFactor * u_light[i].Is * u_material.Ks;
    }

    vec3 c = ambientColor + diffuseColor + specularColor;

    if(u_use_normals)
        c = 0.5f * (v_normal + vec3(1.0f, 1.0f, 1.0f));

    color = vec4(c, 1.0f);
}
