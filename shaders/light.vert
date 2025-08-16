#version 300 es

in vec4 a_position;

uniform mat4 u_projection;
uniform mat4 u_model_view;

void main() {
    gl_Position = u_projection * u_model_view * a_position;
}

