import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from '../../libs/utils.js';
import { length, flatten, inverse, mult, normalMatrix, perspective, lookAt, vec4, vec3, vec2, subtract, add, scale, rotate, normalize, mat4 } from '../../libs/MV.js';

import * as dat from '../../libs/dat.gui.module.js';

import * as CUBE from '../../libs/objects/cube.js';
import * as SPHERE from '../../libs/objects/sphere.js';
import * as BUNNY from '../../libs/objects/bunny.js';
import * as COW from '../../libs/objects/cow.js';

import * as STACK from '../../libs/stack.js';

function setup(shaders) {
    const canvas = document.getElementById('gl-canvas');
    const gl = setupWebGL(canvas);

    CUBE.init(gl);
    SPHERE.init(gl);
    BUNNY.init(gl);
    COW.init(gl);

    let program = buildProgramFromSources(gl, shaders['phong.vert'], shaders['phong.frag']);
    const lightSourceProg = buildProgramFromSources(gl, shaders['light.vert'], shaders['light.frag']);

    // Camera  
    let camera = {
        eye: vec3(0, 0, 5),
        at: vec3(0, 0, 0),
        up: vec3(0, 1, 0),
        fovy: 45,
        aspect: 1, // Updated further down
        near: 0.1,
        far: 20
    }

    let options = {
        wireframe: false,
        normals: false,
        backfaceCulling: true,
        zBuffer: true,
        visibleLights: true
    }

    // Overall GUI
    const gui = new dat.GUI();

    const optionsGui = gui.addFolder("options");
    optionsGui.add(options, "wireframe");
    optionsGui.add(options, "normals");
    optionsGui.add(options, "backfaceCulling").name("backface culling").onChange((value) => {
        if (value) 
            gl.enable(gl.CULL_FACE);
        else 
            gl.disable(gl.CULL_FACE);
    });
    optionsGui.add(options, "zBuffer").name("z-buffer").onChange((value) => {
        if (value) 
            gl.enable(gl.DEPTH_TEST);
        else 
            gl.disable(gl.DEPTH_TEST);
    });
    optionsGui.add(options, "visibleLights").name("visible lights");

    const cameraGui = gui.addFolder("camera");

    cameraGui.add(camera, "fovy").min(1).max(179).step(1).listen();
    cameraGui.add(camera, "aspect").min(0).max(10).step(0.01).listen().domElement.style.pointerEvents = "none";

    cameraGui.add(camera, "near").min(0.1).max(20).step(0.01).listen().onChange(function (v) {
        camera.near = Math.min(camera.far - 0.5, v);
    });

    cameraGui.add(camera, "far").min(0.1).max(20).step(0.01).listen().onChange(function (v) {
        camera.far = Math.max(camera.near + 0.5, v);
    });

    const eye = cameraGui.addFolder("eye");
    eye.add(camera.eye, 0).step(0.05).listen().domElement.style.pointerEvents = "none";;
    eye.add(camera.eye, 1).step(0.05).listen().domElement.style.pointerEvents = "none";;
    eye.add(camera.eye, 2).step(0.05).listen().domElement.style.pointerEvents = "none";;

    const at = cameraGui.addFolder("at");
    at.add(camera.at, 0).step(0.05).listen().domElement.style.pointerEvents = "none";;
    at.add(camera.at, 1).step(0.05).listen().domElement.style.pointerEvents = "none";;
    at.add(camera.at, 2).step(0.05).listen().domElement.style.pointerEvents = "none";;

    const up = cameraGui.addFolder("up");
    up.add(camera.up, 0).step(0.05).listen().domElement.style.pointerEvents = "none";;
    up.add(camera.up, 1).step(0.05).listen().domElement.style.pointerEvents = "none";;
    up.add(camera.up, 2).step(0.05).listen().domElement.style.pointerEvents = "none";;

    // Objects
    let objects = {
        name: 'sphere', //default name
        names: {
            cube: 'cube',
            sphere: 'sphere',
            bunny: 'bunny',
            cow: 'cow'
        }
    }

    // Object properties
    let transform = {
        position: vec3(0,0,0),
        rotation: vec3(0,0,0),
        scale: vec3(1,1,1)
    }

    let floorProps = {
        scale: vec3(7,0.1,7),
        position: vec3(0,-(0.05+transform.scale[1]/2),0),
        Ka: vec3(77, 51, 26),
        Kd: vec3(153, 102, 51),
        Ks: vec3(26, 26, 26),
        shininess: 10
    }

    let lights = {
        object: {
            pos: vec3(1,1,0),
            ambient: vec3(51,51,51),
            diffuse: vec3(0, 255, 0),
            specular: vec3(255, 255, 255),
            directional: true,
            active: true
        },
        world: {
            pos: vec3(-1,2,-1),
            ambient: vec3(51,51,51),
            diffuse: vec3(255, 0, 0),
            specular: vec3(255, 255, 255),
            directional: true,
            active: true
        },
        camera: {
            pos: vec3(-0.25,-0.25,-2),
            ambient: vec3(51,51,51),
            diffuse: vec3(0, 0, 255),
            specular: vec3(255, 255, 255),
            directional: true,
            active: true
        }
    }

    let material = {
        shader: "phong",
        shaders: {
            gouraud: "gouraud",
            phong: "phong"
        },
        Ka: vec3(51, 26, 51),
        Kd: vec3(128, 51, 128),
        Ks: vec3(153, 153, 153),
        shininess: 60.0
    }

    // Object GUI
    const objectGUI = new dat.GUI();
    objectGUI.domElement.id = "object-gui";

    objectGUI.add(objects, "name", objects.names);

    const transformGUI = objectGUI.addFolder("transform");
    const position = transformGUI.addFolder("position");
    position.add(transform.position, 0).name("x").min(-5).max(5).step(0.05).listen();
    position.add(transform.position, 1).name("y").step(0.05).listen().domElement.style.pointerEvents = "none";
    position.add(transform.position, 2).name("z").min(-5).max(5).step(0.05).listen();

    const rotation = transformGUI.addFolder("rotation");
    rotation.add(transform.rotation, 0).name("x").step(0.05).listen().domElement.style.pointerEvents = "none";
    rotation.add(transform.rotation, 1).name("y").min(-180).max(180).step(0.1).listen();
    rotation.add(transform.rotation, 2).name("z").step(0.05).listen().domElement.style.pointerEvents = "none";

    const scale = transformGUI.addFolder("scale");
    scale.add(transform.scale, 0).name("x").min(0).max(5).step(0.05).listen();
    scale.add(transform.scale, 1).name("y").min(0).max(5).step(0.05).listen();
    scale.add(transform.scale, 2).name("z").min(0).max(5).step(0.05).listen();

    const materialGUI = objectGUI.addFolder("material");
    materialGUI.add(material, "shader", material.shaders).onChange(function (shader) {
        program = buildProgramFromSources(gl, shaders[`${shader}.vert`], shaders[`${shader}.frag`]);
    });
    materialGUI.addColor(material, "Ka");
    materialGUI.addColor(material, "Kd");
    materialGUI.addColor(material, "Ks");
    materialGUI.add(material, "shininess").min(1).max(500).step(0.05).listen();

    const lightGUI = gui.addFolder("lights");
    // Automate the creation of folders and controls
    Object.keys(lights).forEach((lightType) => {
        const lightFolder = lightGUI.addFolder(`${lightType} light`);
        const lightPos = lightFolder.addFolder("position");
        lightPos.add(lights[lightType].pos, 0).name("x").min(-5).max(5).step(0.05).listen();
        lightPos.add(lights[lightType].pos, 1).name("y").min(-5).max(5).step(0.05).listen();
        lightPos.add(lights[lightType].pos, 2).name("z").min(-5).max(5).step(0.05).listen();
        lightFolder.addColor(lights[lightType], "ambient");
        lightFolder.addColor(lights[lightType], "diffuse");
        lightFolder.addColor(lights[lightType], "specular");
        lightFolder.add(lights[lightType], "directional");
        lightFolder.add(lights[lightType], "active");
    });

    

    // matrices
    let mView, mProjection;

    let down = false;
    let lastX, lastY;

    gl.clearColor(0.47, 0.55, 0.66, 1.0);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.DEPTH_TEST);

    resizeCanvasToFullWindow();

    window.addEventListener('resize', resizeCanvasToFullWindow);

    window.addEventListener('wheel', function (event) {


        if (!event.altKey && !event.metaKey && !event.ctrlKey) { // Change fovy
            const factor = 1 - event.deltaY / 1000;
            camera.fovy = Math.max(1, Math.min(100, camera.fovy * factor));
        }
        else if (event.metaKey || event.ctrlKey) {
            // move camera forward and backwards (shift)

            const offset = event.deltaY / 1000;

            const dir = normalize(subtract(camera.at, camera.eye));

            const ce = add(camera.eye, scale(offset, dir));
            const ca = add(camera.at, scale(offset, dir));

            // Can't replace the objects that are being listened by dat.gui, only their properties.
            camera.eye[0] = ce[0];
            camera.eye[1] = ce[1];
            camera.eye[2] = ce[2];

            if (event.ctrlKey) {
                camera.at[0] = ca[0];
                camera.at[1] = ca[1];
                camera.at[2] = ca[2];
            }
        }
    });

    function inCameraSpace(m) {
        const mInvView = inverse(mView);

        return mult(mInvView, mult(m, mView));
    }

    canvas.addEventListener('mousemove', function (event) {
        if (down) {
            const dx = event.offsetX - lastX;
            const dy = event.offsetY - lastY;

            if (dx != 0 || dy != 0) {
                // Do something here...

                const d = vec2(dx, dy);
                const axis = vec3(-dy, -dx, 0);

                const rotation = rotate(0.5 * length(d), axis);

                let eyeAt = subtract(camera.eye, camera.at);
                eyeAt = vec4(eyeAt[0], eyeAt[1], eyeAt[2], 0);
                let newUp = vec4(camera.up[0], camera.up[1], camera.up[2], 0);

                eyeAt = mult(inCameraSpace(rotation), eyeAt);
                newUp = mult(inCameraSpace(rotation), newUp);

                //console.log(eyeAt, newUp);

                camera.eye[0] = camera.at[0] + eyeAt[0];
                camera.eye[1] = camera.at[1] + eyeAt[1];
                camera.eye[2] = camera.at[2] + eyeAt[2];

                camera.up[0] = newUp[0];
                camera.up[1] = newUp[1];
                camera.up[2] = newUp[2];

                lastX = event.offsetX;
                lastY = event.offsetY;
            }

        }
    });

    canvas.addEventListener('mousedown', function (event) {
        down = true;
        lastX = event.offsetX;
        lastY = event.offsetY;
    });

    canvas.addEventListener('mouseup', function (event) {
        down = false;
    });

    window.requestAnimationFrame(render);

    function resizeCanvasToFullWindow() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        camera.aspect = canvas.width / canvas.height;

        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function updateProjection() {
        mProjection = perspective(camera.fovy, camera.aspect, camera.near, camera.far);
        gl.uniformMatrix4fv(gl.getUniformLocation(program, "u_projection"), false, flatten(mProjection));
        if (options.visibleLights) {
            gl.useProgram(lightSourceProg);
            gl.uniformMatrix4fv(gl.getUniformLocation(lightSourceProg, "u_projection"), false, flatten(mProjection));
            gl.useProgram(program);
        }    
    }

    function updateModelView() {
        gl.uniformMatrix4fv(gl.getUniformLocation(program, "u_normals"), false, flatten(normalMatrix(STACK.modelView())));
        gl.uniform1i(gl.getUniformLocation(program, "u_use_normals"), options.normals);
        gl.uniformMatrix4fv(gl.getUniformLocation(program, "u_model_view"), false, flatten(STACK.modelView()));
    }

    function updateMaterialInfo(matInfo) {
        gl.uniform3fv(gl.getUniformLocation(program, "u_material.Ka"), 
            flatten(normalizeColor(matInfo.Ka)));
        gl.uniform3fv(gl.getUniformLocation(program, "u_material.Kd"), 
            flatten(normalizeColor(matInfo.Kd)));
        gl.uniform3fv(gl.getUniformLocation(program, "u_material.Ks"), 
            flatten(normalizeColor(matInfo.Ks)));
        gl.uniform1f(gl.getUniformLocation(program, "u_material.shininess"), 
        matInfo.shininess);
    }

    function normalizeColor(color) {
        return color.map(value => value / 255);
    }

    function preProcessLightPos(lightInfo) {
        let pos = [
            lightInfo.pos[0], 
            lightInfo.pos[1], 
            lightInfo.pos[2],
            lightInfo.directional ? 0.0 : 1.0
        ];
        let matrix = mat4();
        if (lightInfo == lights.world)
            matrix = lookAt(camera.eye, camera.at, camera.up);
        else if (lightInfo == lights.object)
            matrix = STACK.modelView();
        if (lightInfo.directional)
            matrix = normalMatrix(matrix);
        return mult(matrix, pos);
    }

    function drawTransformedObject() {
        STACK.multTranslation(transform.position);
        STACK.multRotationY(transform.rotation[1]);
        STACK.multScale(transform.scale);
        updateMaterialInfo(material);
        updateModelView(); 
        drawObject();
    }

    function drawObject() {
        let mode = options.wireframe ? gl.LINES : gl.TRIANGLES;
        switch (objects.name) {
            case objects.names.cube:
                CUBE.draw(gl, program, mode);
                break;
            case objects.names.sphere:
                SPHERE.draw(gl, program, mode);
                break;
            case objects.names.bunny:
                BUNNY.draw(gl, program, mode);
                break;
            case objects.names.cow:
                COW.draw(gl, program, mode);
                break;
            default:
                break;
        }
    }

    function drawLightSource(light) {
        if (!options.visibleLights)
            return;
        STACK.multTranslation(light.pos);
        STACK.multScale([0.05,0.05,0.05]);
        gl.useProgram(lightSourceProg);
        gl.uniform3fv(gl.getUniformLocation(lightSourceProg, "u_color"), 
            flatten(normalizeColor(light.diffuse)));
            gl.uniformMatrix4fv(gl.getUniformLocation(lightSourceProg, "u_model_view"), false, flatten(STACK.modelView()));
        SPHERE.draw(gl, lightSourceProg, gl.TRIANGLES);
        gl.useProgram(program);
    }

    function drawFloor() {
        STACK.multTranslation(floorProps.position);
        STACK.multScale(floorProps.scale);
        updateMaterialInfo(floorProps);
        updateModelView();
        CUBE.draw(gl, program, gl.TRIANGLES);
    }

    function drawScene() {
        STACK.loadIdentity();
        drawLightSource(lights.camera);
        
        mView = lookAt(camera.eye, camera.at, camera.up);
        STACK.loadMatrix(mView);

        STACK.pushMatrix();
        drawLightSource(lights.world);
        STACK.popMatrix();

        STACK.pushMatrix();
        drawFloor();
        STACK.popMatrix();
    
        drawTransformedObject();
        drawLightSource(lights.object);
    }

    function render(time) {
        window.requestAnimationFrame(render);

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.useProgram(program);
        
        //Lights info
        const activeLights = Object.values(lights).filter(light => light.active);
        gl.uniform1i(gl.getUniformLocation(program, "u_n_lights"), activeLights.length);
        if (material.shader == 'phong')
            gl.uniform1i(gl.getUniformLocation(program, "u_n_lights_frag"), activeLights.length);
        activeLights.forEach((light, index) => {
            if (material.shader == 'phong')
                gl.uniform4fv(gl.getUniformLocation(program, `u_light_pos[${index}]`), 
                preProcessLightPos(light));
            gl.uniform4fv(gl.getUniformLocation(program, `u_light[${index}].pos`), 
                preProcessLightPos(light));
            gl.uniform3fv(gl.getUniformLocation(program, `u_light[${index}].Ia`), 
                flatten(normalizeColor(light.ambient)));
            gl.uniform3fv(gl.getUniformLocation(program, `u_light[${index}].Id`), 
                flatten(normalizeColor(light.diffuse)));
            gl.uniform3fv(gl.getUniformLocation(program, `u_light[${index}].Is`), 
                flatten(normalizeColor(light.specular)));
        });

        updateProjection();

        drawScene();
    }
}

const urls = [
    'gouraud.vert', 'gouraud.frag', 
    'phong.vert', 'phong.frag', 
    'light.vert', 'light.frag'
];

loadShadersFromURLS(urls).then(shaders => setup(shaders));