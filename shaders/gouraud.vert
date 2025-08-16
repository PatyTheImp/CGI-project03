#version 300 es

const int MAX_LIGHTS = 8;

in vec4 a_position;
in vec3 a_normal;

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

uniform int u_n_lights;
uniform LightInfo u_light[MAX_LIGHTS]; // The array of lights present in the scene
uniform MaterialInfo u_material; // The material of the object being drawn

uniform mat4 u_projection;
uniform mat4 u_model_view;
uniform mat4 u_normals;

out vec3 v_normal;
out vec3 v_color;

void main() {
    vec3 posC = (u_model_view * a_position).xyz;
    vec3 N = normalize((u_normals * vec4(a_normal, 0.0)).xyz);

    vec3 ambientColor = vec3(0.0);
    vec3 diffuseColor = vec3(0.0);
    vec3 specularColor = vec3(0.0);

    for (int i = 0; i < u_n_lights; i++) {
        vec3 L; 
        if (u_light[i].pos.w == 0.0) 
            L = normalize(u_light[i].pos.xyz); // Directional light
        else 
            L = normalize(u_light[i].pos.xyz - posC); // Point light

        vec3 V = normalize(-posC);       // View vector (camera is at origin in view space)
        vec3 H = normalize(L + V);       // Halfway vector

        // Ambient component
        ambientColor += u_light[i].Ia * u_material.Ka;

        // Diffuse component
        float diffuseFactor = max(dot(L, N), 0.0);
        diffuseColor += diffuseFactor * u_light[i].Id * u_material.Kd;

        // Specular component
        // Handle case where light is behind the surface
        if (dot(L, N) >= 0.0) {
            float specularFactor = pow(max(dot(N, H), 0.0), u_material.shininess);
            specularColor += specularFactor * u_light[i].Is * u_material.Ks;
        } 
    }

    v_color = ambientColor + diffuseColor + specularColor;

    gl_Position = u_projection * u_model_view * a_position;
    v_normal = (u_normals * vec4(a_normal, 0.0f)).xyz;
}
