extends SceneTree
## Nimmt das Bildmaterial der NULL-SIGNAL-Anzeigen direkt aus dem Spiel auf (schreibt nur nach --out).
##   Godot --path "<1st Person Shooter>" --script <diese Datei> -- --qa-probe --out=<Ordner> --map=station|frostline|ironwake --act=0..3 --do=pano,enemies,guns[,scout]
## pano:    Kacheln (Farbe + Entfernung) rund um den Standpunkt, build.py rechnet daraus ein Zylinder-Panorama
## enemies: Einzelbilder je Gegner und Clip mit Alpha, im Licht der Karte
## guns:    Ego-Ansicht jeder Waffe mit Alpha
const LAYER := 1<<19
const EYE := {"station":Vector3(0,1.7,12),"frostline":Vector3(0,1.7,15),"ironwake":Vector3(0,1.7,17)}
const TILE := Vector2i(1200,1600)
const TILE_FOV := 100.0
## Clip: [Anzahl Bilder, Start s, Ende s, Schleife]
const CLIPS := {
	"crawler":{"locomotion":[8,0,.8,true],"attack":[4,.1,.7,false],"death":[7,.05,1.35,false]},
	"stahlwolf":{"locomotion":[10,0,2.57,true],"attack":[4,.1,.75,false],"death":[7,.05,1.5,false]},
	"kreuzlauf":{"locomotion":[8,0,1.0,true],"attack":[4,.1,.8,false],"death":[8,.05,1.9,false]},
	"flimmer":{"locomotion":[10,0,1.23,true],"attack":[5,.05,.95,false],"death":[9,.1,2.6,false]},
}
## Lichtstimmung für freigestellte Modelle: Umgebung, Hauptlicht (Farbe, Stärke, Richtung), Gegenlicht.
const RIG := {
	"station":[Color("8c8480"),.42,Color("ffe2c4"),1.15,Vector3(-48,-38,0),Color("ff8a3a"),1.5],
	"frostline":[Color("7f93ab"),.5,Color("e6f2ff"),1.1,Vector3(-52,34,0),Color("3dffc0"),1.1],
	"ironwake":[Color("8d8390"),.45,Color("fff0e2"),1.15,Vector3(-48,34,0),Color("ff6a8a"),1.4],
}
var game
var s
var out := ""
var map_id := ""
var vp: SubViewport
var cam: Camera3D

func _initialize() -> void:call_deferred("run")

func arg(name: String,fallback: String) -> String:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--"+name+"="):return a.get_slice("=",1)
	return fallback

## --eye=x,y,z überschreibt den Standpunkt der Karte.
func eye() -> Vector3:
	var e: String=arg("eye","")
	if e=="":return EYE[map_id]
	var v: PackedFloat64Array=e.split_floats(",")
	return Vector3(v[0],v[1],v[2])

func grab() -> Image:
	vp.render_target_update_mode=SubViewport.UPDATE_ONCE
	await process_frame
	await RenderingServer.frame_post_draw
	return vp.get_texture().get_image()

func view(size: Vector2i,fov: float) -> void:
	if is_instance_valid(vp):vp.queue_free()
	vp=SubViewport.new();vp.size=size;vp.msaa_3d=Viewport.MSAA_4X;vp.world_3d=root.world_3d
	vp.render_target_update_mode=SubViewport.UPDATE_DISABLED
	root.add_child(vp)
	cam=Camera3D.new();cam.fov=fov;cam.near=.05;cam.far=900;vp.add_child(cam);cam.current=true

func run() -> void:
	out=arg("out","");map_id=arg("map","station")
	assert(out!="")
	DirAccess.make_dir_recursive_absolute(out)
	game=load("res://scenes/main.tscn").instantiate();root.add_child(game)
	await process_frame
	game.meta.persist=false
	game.language="en";game.audio_enabled=false;game.quality=2;game.native_resolution=true;game.adaptive_quality=false
	game.variation_enabled=false;game.show_touch=false;game.run_seed=424242;game.reuse_seed=true;game.arena_map=map_id
	game.start("arena");game.ghost=true
	s=game.survival;s.restoring=true;s.phase="promo"
	game.apply_quality();game.hud.visible=false
	var env: Environment=game.environment
	env.adjustment_enabled=true;env.adjustment_contrast=1.1;env.adjustment_saturation=1.18;env.adjustment_brightness=1.12
	env.tonemap_exposure=1.25
	for i in range(25):await physics_frame
	s.events.set_act(int(arg("act","0")),true)
	for i in range(30):
		s.events.update_light(.1)
		await process_frame
	var jobs: PackedStringArray=arg("do","pano").split(",")
	if "scout" in jobs:await scout()
	if "guns" in jobs:await guns()
	game.player.visible=false
	if "pano" in jobs:await pano()
	if "enemies" in jobs:await enemies(arg("kinds","crawler,stahlwolf,kreuzlauf,flimmer").split(","))
	print("CAPTURE_DONE ",map_id)
	game.quit_cleanly();quit()

func hide_weather(node: Node) -> void:
	for n in node.find_children("*","Node3D",true,false):
		var key: String=(str(n.name)+" "+n.get_class()).to_lower()
		if n is GPUParticles3D or n is CPUParticles3D or n.name in ["LocalRain","Rain","Snowfall","GroundSpindrift","SnowContacts","ColdBreath"]:n.visible=false
	# Geschütze und Automaten direkt am Standpunkt verdecken sonst das Schussfeld.
	for n in game.world.find_children("*","Node3D",true,false):
		if n.get_script()!=null and "sentr" in str(n.get_script().resource_path).to_lower():n.visible=false
		elif "sentr" in str(n.name).to_lower() or "sentr" in str(n.scene_file_path).to_lower():n.visible=false

func scout() -> void:
	var p=game.player;p.visible=false
	hide_weather(game.world)
	view(Vector2i(1280,720),58)
	if arg("spots","")!="":
		var i:=0
		for spot in arg("spots","").split(";"):
			var v: PackedFloat64Array=spot.split_floats(",")
			cam.global_position=Vector3(v[0],v[1],v[2]);cam.rotation=Vector3(deg_to_rad(v[4]),deg_to_rad(v[3]),0)
			(await grab()).save_jpg(out.path_join("spot_%s_%02d.jpg"%[map_id,i]),.85);i+=1
		return
	for a in range(4):
		s.events.set_act(a,true)
		for i in range(12):
			s.events.update_light(.3)
			await process_frame
		for yaw in [0,60,-60,180]:
			cam.global_position=eye();cam.rotation=Vector3(.05,deg_to_rad(yaw),0)
			(await grab()).save_jpg(out.path_join("scout_%s_%d_%d.jpg"%[map_id,a,yaw]),.85)

func pano() -> void:
	hide_weather(game.world)
	var center: float=float(arg("yaw","0"))
	# --sharp=1.7 rendert die Farbkacheln größer (für das Zielfernrohr).
	var tile:=Vector2i(Vector2(TILE)*float(arg("sharp","1.0")))
	view(tile,TILE_FOV)
	var info:={"map":map_id,"center":center,"fov":TILE_FOV,"w":tile.x,"h":tile.y,"tiles":[]}
	for k in range(-3,4):
		cam.global_position=eye();cam.rotation=Vector3(0,deg_to_rad(center-k*32.0),0)
		(await grab()).save_png(out.path_join("pano_%s_%d.png"%[map_id,k+3]))
		info.tiles.append(k*32.0)
	# Entfernung: ein Vollbild-Viereck liest die Tiefenkarte und schreibt log2(m) als Helligkeit.
	var quad:=MeshInstance3D.new();var mesh:=QuadMesh.new();mesh.size=Vector2(2,2);quad.mesh=mesh;quad.extra_cull_margin=16000
	var sh:=Shader.new();sh.code="""shader_type spatial;
render_mode unshaded,depth_test_disabled,depth_draw_never,fog_disabled,cull_disabled;
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest;
void vertex(){POSITION=vec4(VERTEX.xy,1.0,1.0);}
void fragment(){
	float d=texture(depth_tex,SCREEN_UV).r;
	vec4 v=INV_PROJECTION_MATRIX*vec4(SCREEN_UV*2.0-1.0,d*2.0-1.0,1.0);
	float dist=length(v.xyz/v.w);
	float c=clamp(log2(max(dist,1.0))/7.0,0.0,1.0);
	ALBEDO=vec3(c);
}"""
	var m:=ShaderMaterial.new();m.shader=sh;m.render_priority=127;quad.material_override=m;cam.add_child(quad)
	vp.msaa_3d=Viewport.MSAA_DISABLED
	var plain:=Environment.new();plain.background_mode=Environment.BG_COLOR;plain.background_color=Color.WHITE;plain.tonemap_mode=Environment.TONE_MAPPER_LINEAR
	cam.environment=plain
	for k in range(-3,4):
		cam.rotation=Vector3(0,deg_to_rad(center-k*32.0),0)
		(await grab()).save_png(out.path_join("depth_%s_%d.png"%[map_id,k+3]))
	FileAccess.open(out.path_join("pano_%s.json"%map_id),FileAccess.WRITE).store_string(JSON.stringify(info))

## Nur Ebene 20 sehen, Himmel als Licht behalten, Hintergrund durchsichtig.
func isolate() -> void:
	vp.transparent_bg=true;cam.cull_mask=LAYER
	var env: Environment=game.environment.duplicate()
	env.background_mode=Environment.BG_COLOR;env.background_color=Color(0,0,0,0);env.glow_enabled=false;env.fog_enabled=false
	var r: Array=RIG[map_id]
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR;env.ambient_light_color=r[0];env.ambient_light_energy=r[1]
	env.reflected_light_source=Environment.REFLECTION_SOURCE_SKY
	cam.environment=env
	for k in 2:
		var l:=DirectionalLight3D.new();l.light_cull_mask=LAYER;l.shadow_enabled=false
		l.light_color=r[2] if k==0 else r[5];l.light_energy=r[3] if k==0 else r[6]
		l.rotation_degrees=r[4] if k==0 else Vector3(-25,180-r[4].y*1.4,0)
		vp.add_child(l)

func enemies(kinds: PackedStringArray) -> void:
	var Visual=load("res://scripts/tripo_enemy_visual.gd")
	var ground: Vector3=Vector3(0,400,0)
	for kind in kinds:
		view(Vector2i(768,768) if kind!="crawler" else Vector2i(560,560),30);isolate()
		var scene: Node3D=load("res://assets/enemies/v62/"+kind+".glb").instantiate();game.world.add_child(scene)
		scene.global_position=ground
		# Vorderseite der Modelle ist -Z, die Kamera steht auf +Z.
		scene.rotation.y=PI
		var player: AnimationPlayer
		for n in scene.find_children("*","Node",true,false):
			if n is AnimationPlayer:player=n
			elif n is MeshInstance3D:
				Visual.dress(n,kind,false);n.layers=LAYER
		player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		# 3,9 m Bildhöhe in 7 m Entfernung, Blick leicht von oben wie im Spiel.
		var span:=3.9 if kind!="crawler" else 2.4
		var mid:=1.05 if kind!="crawler" else .62
		cam.global_position=ground+Vector3(0,float(arg("high","1.7")),7);cam.look_at(ground+Vector3(0,mid,0))
		cam.fov=rad_to_deg(2*atan(span*.5/7.0))
		var set: Dictionary=CLIPS[kind].duplicate()
		if arg("side","")=="1":set["side"]=set["locomotion"]
		for clip in set:
			var c: Array=set[clip]
			scene.rotation.y=PI*.5 if clip=="side" else PI+(.38 if kind=="stahlwolf" else 0.0)
			player.play("locomotion" if clip=="side" else clip,0)
			for i in range(int(c[0])):
				var t: float=lerpf(c[1],c[2],float(i)/(c[0] if c[3] else c[0]-1))
				player.seek(t,true)
				await process_frame
				(await grab()).save_png(out.path_join("en_%s_%s_%02d.png"%[kind,clip,i]))
		FileAccess.open(out.path_join("en_%s.json"%kind),FileAccess.WRITE).store_string(JSON.stringify({"span":span,"mid":mid}))
		scene.queue_free()

func guns() -> void:
	var p=game.player
	p.position=EYE[map_id]-Vector3(0,1.6,0);p.rotation.y=0;p.camera.rotation.x=0;p.camera.current=true
	p.owned_weapons=[true,true,true,true,true,true]
	for id in [0,1,2,3]:
		p.switch_weapon(id)
		for i in range(4):p.ammo[i][1]=999
		for i in range(90):await physics_frame
		view(Vector2i(1920,1080),66);isolate()
		for n in p.gun.find_children("*","VisualInstance3D",true,false):
			if not n is Light3D:n.layers=n.layers|LAYER
		cam.global_transform=p.camera.global_transform
		print("GUN ",id," ",p.gun.visible," ",p.gun.position," ",p.gun.rotation," ",p.global_position," cam ",p.camera.position," play ",game.playing," ",game.screen," wall ",p.wall_blend)
		(await grab()).save_png(out.path_join("gun_%d.png"%id))
