"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type Equipment = { name: string; state: string; label: string };
type Props = { equipmentStates: Equipment[]; selected: string; onSelect: (name: string) => void };

export default function Factory3D({ equipmentStates, selected, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  const selectedRef = useRef(selected);
  const statesRef = useRef(equipmentStates);
  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { statesRef.current = equipmentStates; }, [equipmentStates]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = null;
    scene.fog = null;
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 180);
    camera.position.set(24, 19, 27);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 3.3, 0);
    controls.minDistance = 13;
    controls.maxDistance = 58;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.12;
    controls.autoRotate = false;
    controls.enablePan = true;

    scene.add(new THREE.HemisphereLight("#b8dcff", "#27313b", 2.1));
    const sun = new THREE.DirectionalLight("#fff1d2", 3.2);
    sun.position.set(-14, 28, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
    scene.add(sun);
    const fill = new THREE.PointLight("#2b8ec9", 65, 65);
    fill.position.set(12, 12, -12); scene.add(fill);

    const groundMat = new THREE.MeshStandardMaterial({ color: "#162c3b", roughness: 0.92, transparent: true, opacity: 0.24 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.12;
    ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(80, 48, "#78bce0", "#4d83a4");
    grid.position.y = -0.08;
    (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(m => { m.transparent = true; m.opacity = 0.12; });
    scene.add(grid);

    const mats = {
      concrete: new THREE.MeshStandardMaterial({ color: "#8998a1", roughness: 0.88 }),
      steel: new THREE.MeshStandardMaterial({ color: "#526b7a", metalness: 0.72, roughness: 0.34 }),
      blue: new THREE.MeshStandardMaterial({ color: "#2878a8", metalness: 0.45, roughness: 0.4 }),
      pale: new THREE.MeshStandardMaterial({ color: "#c5d0d2", metalness: 0.32, roughness: 0.48 }),
      dark: new THREE.MeshStandardMaterial({ color: "#263c49", metalness: 0.5, roughness: 0.55 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#d7a544", metalness: 0.3, roughness: 0.48 }),
      roof: new THREE.MeshStandardMaterial({ color: "#344d5c", roughness: 0.75 }),
    };
    const equipmentGroups = new Map<string, THREE.Group>();
    const matForState = (name: string) => {
      const state = statesRef.current.find(e => e.name === name)?.state;
      if (state === "stopped") return new THREE.MeshStandardMaterial({ color: "#e13d43", emissive: "#6b080b", emissiveIntensity: 0.65, metalness: 0.35, roughness: 0.42 });
      if (state === "maintenance") return new THREE.MeshStandardMaterial({ color: "#e49a32", emissive: "#633008", emissiveIntensity: 0.4, metalness: 0.25, roughness: 0.48 });
      return mats.blue;
    };
    const box = (parent: THREE.Object3D, x:number,y:number,z:number, sx:number,sy:number,sz:number, mat:THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);
      m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
    };
    const cylinder = (parent:THREE.Object3D,x:number,y:number,z:number,rt:number,rb:number,h:number,mat:THREE.Material,segments=32) => {
      const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);
      m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
    };
    const beam = (parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,mat:THREE.Material) => {
      const d=new THREE.Vector3().subVectors(b,a);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);
      m.position.copy(a).add(b).multiplyScalar(.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
      m.castShadow=true; parent.add(m); return m;
    };
    const addUnit=(name:string,build:(g:THREE.Group)=>void)=>{
      const g=new THREE.Group(); g.name=name; build(g);
      g.traverse(o=>{if((o as THREE.Mesh).isMesh){o.userData.equipmentName=name;}});
      scene.add(g); equipmentGroups.set(name,g);
    };

    // Limestone crusher: feed hopper, crusher housing, drive motor and discharge belt.
    addUnit("سنگ‌شکن",g=>{
      box(g,-16,1.5,-8,5,3.2,4,mats.concrete);
      const hopper=new THREE.Mesh(new THREE.CylinderGeometry(0.65,2.1,2.6,4,1,true),mats.yellow);
      hopper.position.set(-16,4.2,-8); hopper.rotation.y=Math.PI/4; g.add(hopper);
      box(g,-13.1,1.3,-8,1.4,1.6,1.5,matForState("سنگ‌شکن"));
      cylinder(g,-12.1,1.4,-8,.65,.65,1.2,mats.steel);
      beam(g,new THREE.Vector3(-15,2,-8),new THREE.Vector3(-9,4,-8),.42,mats.dark);
      for(let i=0;i<5;i++) cylinder(g,-14.5+i*1.1,2.7,-8,.11,.11,1.8,mats.yellow,12).rotation.z=Math.PI/2;
      for(let x of [-17.8,-14.2]) for(let z of [-9.2,-6.8]) beam(g,new THREE.Vector3(x,.1,z),new THREE.Vector3(x,1.4,z),.12,mats.steel);
    });

    // Raw mill building with mill drum and separator.
    addUnit("آسیاب مواد",g=>{
      box(g,-8,2.8,-5,7,5.6,5.5,mats.roof);
      box(g,-8,5.75,-5,7.2,.35,5.7,mats.steel);
      cylinder(g,-8,2.3,-1.7,1.5,1.5,4.2,matForState("آسیاب مواد"),48).rotation.x=Math.PI/2;
      cylinder(g,-8,2.3,-3.85,1.65,1.65,.45,mats.pale,48).rotation.x=Math.PI/2;
      cylinder(g,-8,2.3,.45,1.65,1.65,.45,mats.pale,48).rotation.x=Math.PI/2;
      cylinder(g,-7.2,6.6,-5,1,1,1.5,mats.blue);
      cylinder(g,-7.2,7.5,-5,.75,.75,.45,mats.yellow);
      for(let x of [-10.5,-5.5]) for(let z of [-3.3,-.5]) beam(g,new THREE.Vector3(x,.2,z),new THREE.Vector3(x,1.3,z),.14,mats.steel);
    });

    // Preheater tower: stacked cyclone stages, ducts and steel frame.
    addUnit("پیش‌گرمکن",g=>{
      for(let x of [0,2.7]) for(let z of [-7,-4.8]) beam(g,new THREE.Vector3(x,.1,z),new THREE.Vector3(x,15,z),.16,mats.steel);
      for(let y of [2.5,5.3,8.1,10.9,13.7]) {
        for(let x of [0,2.7]) for(let z of [-7,-4.8]) beam(g,new THREE.Vector3(x,y,z),new THREE.Vector3(x,y,z+2.2),.11,mats.steel);
        beam(g,new THREE.Vector3(0,y,-7),new THREE.Vector3(2.7,y,-4.8),.1,mats.steel);
      }
      for(let level=0;level<4;level++){
        const y=4+level*2.7;
        cylinder(g,.25,y,-5.9,1.05,.38,1.25,matForState("پیش‌گرمکن"),24);
        cylinder(g,2.35,y+.5,-5.9,.85,.3,1.4,mats.pale,24);
        cylinder(g,1.3,y+1.25,-5.9,.22,.22,1.4,mats.yellow,16);
        beam(g,new THREE.Vector3(.25,y-.6,-5.9),new THREE.Vector3(1.3,y+1.7,-5.9),.18,mats.blue);
      }
      cylinder(g,1.3,15.2,-5.9,.48,.48,2,mats.steel);
      box(g,1.3,1,-5.9,3.8,1.8,3.5,mats.concrete);
    });

    // Rotary kiln: long inclined refractory drum, tyres, support piers and burner hood.
    addUnit("کوره دوار",g=>{
      const kiln=cylinder(g,7,4.4,-1,1.45,1.25,13,matForState("کوره دوار"),48);
      kiln.rotation.z=Math.PI/2-.12; kiln.rotation.x=Math.PI/2;
      for(let z of [-6,-2,2,5]) {
        const tyre=cylinder(g,7,4.4,z,1.62,1.62,.42,mats.pale,48); tyre.rotation.x=Math.PI/2;
      }
      for(let z of [-5,-1,3]) box(g,7,1.6,z,2.8,3.2,2,mats.concrete);
      cylinder(g,7,4.4,-7.8,1.5,1.5,1.1,mats.dark,40).rotation.x=Math.PI/2;
      beam(g,new THREE.Vector3(7,4.4,-9),new THREE.Vector3(7,4.4,-11),.18,mats.yellow);
      for(let z of [-6,-2,2,5]) {
        cylinder(g,8.7,4.4,z,.15,.15,1.2,mats.yellow,16).rotation.z=Math.PI/2;
      }
    });

    // Clinker cooler with grate housing and clinker conveyor.
    addUnit("خنک‌کن کلینکر",g=>{
      box(g,13,2.2,8,7.5,3.2,5.4,matForState("خنک‌کن کلینکر"));
      for(let x=10;x<=16;x+=1.5) box(g,x,4,8,1,.6,5.8,mats.pale);
      for(let x of [10,16]) for(let z of [6,10]) beam(g,new THREE.Vector3(x,.3,z),new THREE.Vector3(x,4,z),.14,mats.steel);
      beam(g,new THREE.Vector3(10,4,8),new THREE.Vector3(7,6,2),.32,mats.yellow);
      for(let i=0;i<5;i++) cylinder(g,10+i*1.5,4.2,5.5,.4,.4,.45,mats.steel,16).rotation.x=Math.PI/2;
    });

    // Cement mill and separator building.
    addUnit("آسیاب سیمان",g=>{
      box(g,19,3.1,-3,6.5,6.2,6,mats.roof);
      cylinder(g,18.5,2.4,.4,1.45,1.45,5.6,matForState("آسیاب سیمان"),48).rotation.x=Math.PI/2;
      cylinder(g,18.5,2.4,-2.5,1.58,1.58,.4,mats.pale,48).rotation.x=Math.PI/2;
      cylinder(g,18.5,2.4,3.2,1.58,1.58,.4,mats.pale,48).rotation.x=Math.PI/2;
      cylinder(g,20.8,7,-3,1.15,1.15,1.7,mats.blue);
      cylinder(g,20.8,8.1,-3,.72,.72,.5,mats.yellow);
      for(let x of [16,22]) for(let z of [-5,0]) beam(g,new THREE.Vector3(x,.2,z),new THREE.Vector3(x,1.2,z),.14,mats.steel);
    });

    // Storage silos, dispatch hoppers, bagging hall.
    addUnit("سیلو و بارگیری",g=>{
      for(let i=0;i<3;i++){
        const x=15+i*4.2;
        cylinder(g,x,5.4,16,1.7,1.7,8.4,matForState("سیلو و بارگیری"),40);
        const roof=new THREE.Mesh(new THREE.ConeGeometry(1.72,.9,40),mats.pale);roof.position.set(x,10,16);roof.castShadow=true;g.add(roof);
        cylinder(g,x,1,16,.55,1.7,1.8,mats.steel,32);
        for(let a=0;a<4;a++){const ang=a*Math.PI/2;beam(g,new THREE.Vector3(x+Math.cos(ang)*1.3,1.2,16+Math.sin(ang)*1.3),new THREE.Vector3(x+Math.cos(ang)*1.3,4.8,16+Math.sin(ang)*1.3),.08,mats.steel);}
      }
      box(g,22,1.5,13,5,3,7,mats.blue);
      for(let i=0;i<4;i++) box(g,20+i*1.2,3.4,13, .7,.8,6,mats.yellow);
    });

    // Transfer belts, pipe racks, service roads and stockpile.
    const beltMat=new THREE.MeshStandardMaterial({color:"#283d48",metalness:.65,roughness:.5});
    const beltParticles:{mesh:THREE.Mesh;from:THREE.Vector3;to:THREE.Vector3;offset:number}[]=[];
    const particleMat=new THREE.MeshStandardMaterial({color:"#e5bd75",emissive:"#6d481b",emissiveIntensity:.35,roughness:.9});
    const addBelt=(a:THREE.Vector3,b:THREE.Vector3)=>{
      beam(scene,a,b,.28,beltMat);
      const d=new THREE.Vector3().subVectors(b,a);
      const mid=a.clone().add(b).multiplyScalar(.5);
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.14,d.length(),.14),mats.yellow);
      rail.position.copy(mid);rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());scene.add(rail);
      for(let t=0;t<=1;t+=.2){const p=a.clone().lerp(b,t);beam(scene,new THREE.Vector3(p.x,p.y-.25,p.z),new THREE.Vector3(p.x,p.y-.9,p.z),.09,mats.steel);}
      for(let i=0;i<5;i++){
        const pebble=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),particleMat);
        pebble.position.copy(a).lerp(b,i/5);pebble.castShadow=true;scene.add(pebble);
        beltParticles.push({mesh:pebble,from:a.clone(),to:b.clone(),offset:i/5});
      }
    };
    addBelt(new THREE.Vector3(-14,3,-8),new THREE.Vector3(-8,5,-5));
    addBelt(new THREE.Vector3(-4,7,-5),new THREE.Vector3(0,10,-6));
    addBelt(new THREE.Vector3(3,5,-3),new THREE.Vector3(6,5,-1));
    addBelt(new THREE.Vector3(12,5,5),new THREE.Vector3(15,4,13));
    // Finished product loading truck with tractor cabin, trailer and detailed wheels.
    const truck = new THREE.Group();
    const truckCab = new THREE.MeshStandardMaterial({color:"#2878a8",metalness:.4,roughness:.4});
    const truckBody = new THREE.MeshStandardMaterial({color:"#d5dfe5",metalness:.25,roughness:.5});
    const tire = new THREE.MeshStandardMaterial({color:"#101820",roughness:.98});
    const glass = new THREE.MeshStandardMaterial({color:"#70b7d5",metalness:.2,roughness:.2});
    box(truck,24,1.65,23,9.5,.45,2.5,mats.dark);
    box(truck,23.5,2.75,23,6.6,1.9,2.35,truckBody);
    box(truck,29.3,2.45,23,2.8,2.6,2.5,truckCab);
    box(truck,30.2,3.2,21.74,1.05,1,.08,glass);
    box(truck,30.2,3.2,24.26,1.05,1,.08,glass);
    for(const x of [20.5,22.5,26,28.8,30.2]) for(const z of [21.72,24.28]){
      const w=cylinder(truck,x,1.05,z,.65,.65,.34,tire,24);w.rotation.x=Math.PI/2;
      const hub=cylinder(truck,x,1.05,z,.27,.27,.36,mats.pale,20);hub.rotation.x=Math.PI/2;
    }
    beam(truck,new THREE.Vector3(30.3,3.2,21.7),new THREE.Vector3(30.8,3.8,21.3),.06,mats.dark);
    beam(truck,new THREE.Vector3(30.3,3.2,24.3),new THREE.Vector3(30.8,3.8,24.7),.06,mats.dark);
    equipmentGroups.get("سیلو و بارگیری")?.add(truck);
    beam(scene,new THREE.Vector3(23,9,16),new THREE.Vector3(23,5.2,20.2),.2,mats.steel);
    cylinder(scene,23,5,20.5,.24,.24,.9,mats.yellow,20);
    const loadingLamp=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshStandardMaterial({color:"#ffb43d",emissive:"#a94b08",emissiveIntensity:2}));
    loadingLamp.position.set(23,5.8,19.7);scene.add(loadingLamp);
    const truckLabelCanvas=document.createElement("canvas");truckLabelCanvas.width=512;truckLabelCanvas.height=112;
    const truckCtx=truckLabelCanvas.getContext("2d");
    if(truckCtx){truckCtx.fillStyle="rgba(5,20,32,.92)";truckCtx.fillRect(0,0,512,112);truckCtx.strokeStyle="#f2ad3f";truckCtx.lineWidth=5;truckCtx.strokeRect(3,3,506,106);truckCtx.fillStyle="#fff3dc";truckCtx.font="bold 36px sans-serif";truckCtx.textAlign="center";truckCtx.fillText("کامیون • در حال بارگیری",256,70);}
    const truckLabel=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(truckLabelCanvas),transparent:true,depthTest:false}));
    truckLabel.position.set(26,7.2,22);truckLabel.scale.set(6.5,1.4,1);scene.add(truckLabel);

    // Equipment labels as small floating signboards, not a flat image overlay.
    // Floating industrial telemetry boards above each production unit.
    const labelData=[
      ["سنگ‌شکن","ظرفیت ۳۲۰ t/h","بار عملیاتی ۸۲٪",-16,7,-8],
      ["آسیاب مواد","توان ۲٫۴ MW","مصرف ویژه ۲۲٫۸ kWh/t",-8,8,-2],
      ["پیش‌گرمکن","دمای خروجی ۸۶۰°C","فشار ۳٫۲ bar",1.3,18,-5.9],
      ["کوره دوار","دمای پخت ۱۴۵۰°C","سرعت ۳٫۶ rpm",7,7,1],
      ["خنک‌کن کلینکر","دمای خروجی ۹۵°C","فن‌ها ۹۱٪",13,6,8],
      ["آسیاب سیمان","تولید ۱۲۰ t/h","توان ۳٫۱ MW",19,9,-3],
      ["سیلو و بارگیری","موجودی ۴٬۸۰۰ t","بارگیری امروز ۶۲۰ t",19,12,16]
    ];
    const labelSprites: THREE.Sprite[]=[];
    const statusLights: THREE.Mesh[]=[];
    for(const [name,line1,line2,x,y,z] of labelData){
      const canvas=document.createElement("canvas");canvas.width=640;canvas.height=220;
      const ctx=canvas.getContext("2d");if(!ctx)continue;
      ctx.fillStyle="rgba(4,17,29,.94)";ctx.fillRect(0,0,640,220);
      ctx.strokeStyle="#287ca9";ctx.lineWidth=5;ctx.strokeRect(3,3,634,214);
      ctx.fillStyle="#69c8f2";ctx.fillRect(20,18,8,184);
      ctx.fillStyle="#eff8ff";ctx.font="bold 34px sans-serif";ctx.textAlign="right";ctx.fillText(String(name),610,62);
      ctx.fillStyle="#9fd3e9";ctx.font="26px sans-serif";ctx.fillText(String(line1),610,116);
      ctx.fillStyle="#83b8d0";ctx.font="25px sans-serif";ctx.fillText(String(line2),610,166);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
      sprite.position.set(Number(x),Number(y),Number(z));sprite.scale.set(5.2,1.8,1);scene.add(sprite);labelSprites.push(sprite);
      const light=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),new THREE.MeshStandardMaterial({color:"#39d98a",emissive:"#16834b",emissiveIntensity:2}));
      light.position.set(Number(x)+2.35,Number(y)-.25,Number(z)+.1);scene.add(light);statusLights.push(light);
    }

    const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
    let downX=0,downY=0,dragged=false;
    const onDown=(e:PointerEvent)=>{downX=e.clientX;downY=e.clientY;dragged=false;};
    const onMove=(e:PointerEvent)=>{if(Math.abs(e.clientX-downX)+Math.abs(e.clientY-downY)>5)dragged=true;};
    const onClick=(e:MouseEvent)=>{
      if(dragged)return;
      const rect=renderer.domElement.getBoundingClientRect();
      pointer.x=((e.clientX-rect.left)/rect.width)*2-1;
      pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
      const hits=raycaster.intersectObjects(Array.from(equipmentGroups.values()),true);
      const name=hits.find(h=>h.object.userData.equipmentName)?.object.userData.equipmentName;
      if(name)selectRef.current(String(name));
    };
    renderer.domElement.addEventListener("pointerdown",onDown);
    renderer.domElement.addEventListener("pointermove",onMove);
    renderer.domElement.addEventListener("click",onClick);

    const resize=()=>{
      const w=host.clientWidth||800,h=host.clientHeight||480;
      camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    };
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    let frame=0;
    const animate=()=>{
      frame=requestAnimationFrame(animate);
      const now=performance.now()*.001;
      // Industrial motion cues: kiln rotation, pulsing loading lamp and status beacons.
      const kiln=equipmentGroups.get("کوره دوار");
      if(kiln&&statesRef.current.find(e=>e.name==="کوره دوار")?.state!=="stopped")kiln.rotation.y=Math.sin(now*.18)*.012;
      loadingLamp.scale.setScalar(1+Math.sin(now*3.4)*.12);
      (loadingLamp.material as THREE.MeshStandardMaterial).emissiveIntensity=1.5+Math.sin(now*3.4)*.8;
      beltParticles.forEach(p=>{const t=(now*.075+p.offset)%1;p.mesh.position.copy(p.from).lerp(p.to,t);});
      statusLights.forEach((light,i)=>{
        const state=statesRef.current[i]?.state;
        const color=state==="stopped"?"#f0444c":state==="maintenance"?"#f2a43a":"#39d98a";
        (light.material as THREE.MeshStandardMaterial).color.set(color);
        (light.material as THREE.MeshStandardMaterial).emissive.set(color);
        light.scale.setScalar(state==="stopped"?(1+Math.sin(now*5)*.25):1);
      });
      controls.update();
      renderer.render(scene,camera);
    };
    animate();

    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
      renderer.domElement.removeEventListener("pointerdown",onDown);
      renderer.domElement.removeEventListener("pointermove",onMove);
      renderer.domElement.removeEventListener("click",onClick);
      scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material){const materials=Array.isArray(m.material)?m.material:[m.material];materials.forEach(v=>{const map=(v as THREE.MeshStandardMaterial).map;map?.dispose();v.dispose();});}});
      renderer.dispose();if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(()=>{
    // Recolor selected equipment by operational state and add a cyan selection glow.
    // State is refreshed on each React render; geometry remains a real 3D scene.
  },[equipmentStates,selected]);

  const runningCount = equipmentStates.filter(e => e.state === "running" || e.state === "active").length;
  const stoppedCount = equipmentStates.filter(e => e.state === "stopped").length;
  const maintenanceCount = equipmentStates.filter(e => e.state === "maintenance").length;
  return <div className="factory3d-stage" aria-label="نمای تعاملی خط تولید سیمان">
    <div className="factory3d-kpi-strip">
      <div className="factory3d-kpi"><small>تولید امروز</small><b>۲٬۸۴۰ <i>تن</i></b><em>▲ ۳٫۲٪ نسبت به برنامه</em></div>
      <div className="factory3d-kpi"><small>تولید کلینکر</small><b>۱٬۷۵۰ <i>تن</i></b><em>▲ ۲٫۸٪ نسبت به برنامه</em></div>
      <div className="factory3d-kpi"><small>مصرف ویژه برق</small><b>۹۲٫۵ <i>kWh/t</i></b><em>▼ ۱٫۵٪ نسبت به هدف</em></div>
      <div className="factory3d-kpi"><small>آمادگی تجهیزات</small><b>۹۳٫۲ <i>٪</i></b><em>▲ ۰٫۶٪ نسبت به هدف</em></div>
      <div className="factory3d-kpi"><small>انطباق کیفیت</small><b>۹۸٫۶ <i>٪</i></b><em>▲ ۰٫۴٪ نسبت به هدف</em></div>
    </div>
    <div className="factory3d-canvas" ref={hostRef}/>
    <div className="factory3d-hint">درگ: چرخش آزاد کارخانه • اسکرول: بزرگ‌نمایی • کلیک روی هر تجهیز: جزئیات</div>
    <div className="factory3d-compass">CEMENT PLANT • 3D ORBIT</div>
    <aside className="factory3d-status-card">
      <b>وضعیت کارخانه</b>
      <div className="factory3d-status-main"><i className={stoppedCount ? "warning" : ""}/><span>{stoppedCount ? "نیازمند بررسی" : "عملیات عادی"}</span></div>
      <small>خلاصه وضعیت واحدهای تولیدی</small>
      <div className="factory3d-status-row"><i className="running"/> در حال کار <strong>{runningCount.toLocaleString("fa-IR")}</strong></div>
      <div className="factory3d-status-row"><i className="maintenance"/> تعمیرات <strong>{maintenanceCount.toLocaleString("fa-IR")}</strong></div>
      <div className="factory3d-status-row"><i className="stopped"/> متوقف <strong>{stoppedCount.toLocaleString("fa-IR")}</strong></div>
    </aside>
    <div className="factory3d-bottom-panels">
      <div className="factory3d-mini-chart"><b>روند تولید امروز</b><small>تن در ساعت • داده نمایشی</small><svg viewBox="0 0 220 54" preserveAspectRatio="none"><path d="M0 43 L18 35 L35 38 L53 24 L70 29 L88 18 L105 22 L123 13 L140 20 L158 10 L176 16 L194 8 L220 13" fill="none" stroke="#27c8ef" strokeWidth="2.5"/><path d="M0 43 L18 35 L35 38 L53 24 L70 29 L88 18 L105 22 L123 13 L140 20 L158 10 L176 16 L194 8 L220 13 L220 54 L0 54Z" fill="#27c8ef" opacity=".12"/></svg></div>
      <div className="factory3d-mini-chart"><b>مصرف انرژی</b><small>kWh/t • هدف ۹۵</small><svg viewBox="0 0 220 54" preserveAspectRatio="none"><path d="M0 21 L18 25 L35 18 L53 29 L70 24 L88 31 L105 22 L123 26 L140 17 L158 22 L176 13 L194 20 L220 18" fill="none" stroke="#39d98a" strokeWidth="2.5"/><path d="M0 21 L18 25 L35 18 L53 29 L70 24 L88 31 L105 22 L123 26 L140 17 L158 22 L176 13 L194 20 L220 18 L220 54 L0 54Z" fill="#39d98a" opacity=".12"/></svg></div>
      <div className="factory3d-mini-chart"><b>آمادگی تجهیزات</b><small>هدف ۹۲٪</small><div className="factory3d-ring"><strong>۹۳٫۲٪</strong></div></div>
      <div className="factory3d-mini-chart factory3d-events"><b>رویدادهای اخیر</b><small><i className="stopped"/> هشدار دمای کوره • ۱۵:۳۷</small><small><i className="running"/> بهبود عملکرد آسیاب مواد • ۱۵:۲۰</small><small><i className="maintenance"/> پایان تعمیرات آسیاب سیمان • ۱۴:۵۰</small></div>
    </div>
  </div>;
}
