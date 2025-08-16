#version 300 es

const int MAX_LIGHTS = 8;

in vec4 a_position;
in vec3 a_normal;

uniform int u_n_lights;
uniform vec4 u_light_pos[MAX_LIGHTS]; // The array of light positions present in the scene

uniform mat4 u_projection;
uniform mat4 u_model_view;
uniform mat4 u_normals;

out vec3 v_normal;
out vec3 v_light[MAX_LIGHTS]; // Array to pass all lights to the fragment shader
out vec3 v_viewer;

void main() {
    vec3 posC = (u_model_view * a_position).xyz;
    v_normal = (u_normals * vec4(a_normal, 0.0)).xyz;
    v_viewer = -posC;  

    for (int i = 0; i < u_n_lights; i++) {
        if (u_light_pos[i].w == 0.0) 
            v_light[i] = normalize(u_light_pos[i].xyz); // Directional light
        else 
            v_light[i] = normalize(u_light_pos[i].xyz - posC); // Point light   
    }

    gl_Position = u_projection * u_model_view * a_position;
}

