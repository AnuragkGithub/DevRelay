extends Node3D

const LANE_WIDTH: float = 2.8
const SPAWN_Z: float = -68.0
const PILLAR_COUNT: int = 14
const PILLAR_SPACING: float = 12.0

var rng := RandomNumberGenerator.new()
var materials: Dictionary = {}
var pillar_segments: Array[Node3D] = []
var obstacles: Array[Node3D] = []
var relics: Array[Node3D] = []

var player_root: Node3D
var player_visual: Node3D
var camera: Camera3D
var run_label: Label
var message_label: Label

var lane_index: int = 1
var target_lane: int = 1
var player_height: float = 0.0
var jump_velocity: float = 0.0
var slide_timer: float = 0.0
var spawn_timer: float = 0.8
var relic_timer: float = 0.6
var elapsed: float = 0.0
var distance: float = 0.0
var pace: float = 19.0
var relic_count: int = 0
var is_running: bool = true


func _ready() -> void:
	rng.randomize()
	_create_materials()
	_build_environment()
	_build_track()
	_build_temple()
	_build_player()
	_build_hud()
	_update_hud()


func _process(delta: float) -> void:
	if not is_running:
		return

	elapsed += delta
	pace = minf(19.0 + elapsed * 0.32, 34.0)
	distance += pace * delta
	_update_player(delta)
	_update_temple(delta)
	_update_obstacles(delta)
	_update_relics(delta)
	_update_spawners(delta)
	_update_hud()


func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return

	match event.keycode:
		KEY_ESCAPE:
			get_tree().quit()
		KEY_R:
			if not is_running:
				_restart_run()
		KEY_SPACE, KEY_UP:
			if is_running:
				_jump()
			else:
				_restart_run()
		KEY_A, KEY_LEFT:
			if is_running:
				_change_lane(-1)
		KEY_D, KEY_RIGHT:
			if is_running:
				_change_lane(1)
		KEY_S, KEY_DOWN:
			if is_running:
				_slide()


func _create_materials() -> void:
	materials["stone"] = _material(Color(0.49, 0.46, 0.36), 0.96)
	materials["stone_light"] = _material(Color(0.68, 0.62, 0.47), 0.92)
	materials["jade"] = _material(Color(0.12, 0.31, 0.25), 0.7)
	materials["jade_light"] = _material(Color(0.25, 0.56, 0.4), 0.58)
	materials["gold"] = _material(Color(0.94, 0.61, 0.16), 0.34, 0.55)
	materials["terracotta"] = _material(Color(0.57, 0.22, 0.12), 0.78)
	materials["track"] = _material(Color(0.22, 0.22, 0.17), 0.98)
	materials["marking"] = _material(Color(0.72, 0.53, 0.24), 0.62, 0.18)
	materials["runner"] = _material(Color(0.82, 0.34, 0.13), 0.56)


func _material(color: Color, roughness: float, metallic: float = 0.0) -> StandardMaterial3D:
	var result := StandardMaterial3D.new()
	result.albedo_color = color
	result.roughness = roughness
	result.metallic = metallic
	return result


func _build_environment() -> void:
	var world_environment := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.12, 0.19, 0.16)
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.47, 0.62, 0.53)
	environment.ambient_light_energy = 0.72
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.fog_enabled = true
	environment.fog_light_color = Color(0.42, 0.49, 0.39)
	environment.fog_density = 0.008
	world_environment.environment = environment
	add_child(world_environment)

	var sunlight := DirectionalLight3D.new()
	sunlight.rotation_degrees = Vector3(-48.0, -32.0, 0.0)
	sunlight.light_color = Color(1.0, 0.82, 0.56)
	sunlight.light_energy = 1.8
	sunlight.shadow_enabled = true
	add_child(sunlight)

	camera = Camera3D.new()
	camera.position = Vector3(0.0, 5.4, 10.5)
	camera.fov =  sixty_fov()
	add_child(camera)
	camera.look_at(Vector3(0.0, 1.1, -9.0), Vector3.UP)
	camera.current = true


func sixty_fov() -> float:
	return 64.0


func _build_track() -> void:
	_add_box(self, Vector3(12.0, 0.5, 2500.0), Vector3(0.0, -0.3, -1200.0), "track")
	for side: int in [-1, 1]:
		_add_box(self, Vector3(0.12, 0.035, 2500.0), Vector3(side * 4.45, -0.02, -1200.0), "marking")
	for lane: int in range(3):
		_add_box(self, Vector3(0.035, 0.012, 2500.0), Vector3((lane - 1) * LANE_WIDTH, -0.024, -1200.0), "stone_light")


func _build_temple() -> void:
	for index: int in range(PILLAR_COUNT):
		var segment := Node3D.new()
		segment.position.z = -index * PILLAR_SPACING - 10.0
		add_child(segment)
		pillar_segments.append(segment)
		for side: int in [-1, 1]:
			var x: float = side * 7.0
			_add_box(segment, Vector3(1.5, 0.9, 1.5), Vector3(x, 0.45, 0.0), "stone_light")
			_add_box(segment, Vector3(0.95, 4.6, 0.95), Vector3(x, 3.0, 0.0), "stone")
			_add_box(segment, Vector3(1.65, 0.75, 1.65), Vector3(x, 5.55, 0.0), "stone_light")
			_add_box(segment, Vector3(0.24, 2.1, 0.12), Vector3(x, 3.15, side * -0.54), "terracotta")

		_add_box(segment, Vector3(15.0, 0.8, 0.8), Vector3(0.0, 6.25, 0.0), "stone")


func _build_player() -> void:
	player_root = Node3D.new()
	add_child(player_root)
	player_visual = Node3D.new()
	player_root.add_child(player_visual)

	var body := CapsuleMesh.new()
	body.radius = 0.43
	body.height = 1.55
	_add_mesh(player_visual, body, Vector3(0.0, 0.93, 0.0), "runner")

	var sash := BoxMesh.new()
	sash.size = Vector3(0.7, 0.34, 0.12)
	_add_mesh(player_visual, sash, Vector3(0.0, 1.12, -0.4), "jade_light")

	var head := SphereMesh.new()
	head.radius = 0.31
	head.height = 0.62
	_add_mesh(player_visual, head, Vector3(0.0, 1.92, 0.0), "stone_light")

	var headband := BoxMesh.new()
	headband.size = Vector3(0.56, 0.11, 0.4)
	_add_mesh(player_visual, headband, Vector3(0.0, 2.08, 0.0), "gold")
	player_root.position.z = 0.0


func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)

	run_label = Label.new()
	run_label.position = Vector2(28.0, 20.0)
	run_label.add_theme_font_size_override("font_size", 26)
	run_label.add_theme_color_override("font_color", Color(1.0, 0.9, 0.67))
	layer.add_child(run_label)

	var controls := Label.new()
	controls.position = Vector2(30.0, 62.0)
	controls.text = "A / D  MOVE     SPACE  JUMP     S  SLIDE"
	controls.add_theme_font_size_override("font_size", 15)
	controls.add_theme_color_override("font_color", Color(0.79, 0.83, 0.73))
	layer.add_child(controls)

	message_label = Label.new()
	message_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	message_label.offset_left = -310.0
	message_label.offset_top = -76.0
	message_label.offset_right = 310.0
	message_label.offset_bottom = 76.0
	message_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	message_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	message_label.add_theme_font_size_override("font_size", 34)
	message_label.add_theme_color_override("font_color", Color(1.0, 0.82, 0.42))
	message_label.visible = false
	layer.add_child(message_label)


func _update_player(delta: float) -> void:
	var target_x: float = float(target_lane - 1) * LANE_WIDTH
	player_root.position.x = move_toward(player_root.position.x, target_x, 17.0 * delta)
	if absf(player_root.position.x - target_x) < 0.05:
		lane_index = target_lane

	if player_height > 0.0 or jump_velocity > 0.0:
		jump_velocity -= 21.0 * delta
		player_height += jump_velocity * delta
		if player_height <= 0.0:
			player_height = 0.0
			jump_velocity = 0.0
	player_root.position.y = player_height

	if slide_timer > 0.0:
		slide_timer = maxf(0.0, slide_timer - delta)
	player_visual.scale.y = 0.48 if slide_timer > 0.0 else 1.0
	player_visual.position.y = -0.17 if slide_timer > 0.0 else absf(sin(elapsed * 12.0)) * 0.045


func _update_temple(delta: float) -> void:
	var loop_length: float = float(PILLAR_COUNT) * PILLAR_SPACING
	for segment: Node3D in pillar_segments:
		segment.position.z += pace * delta
		if segment.position.z > 10.0:
			segment.position.z -= loop_length


func _update_spawners(delta: float) -> void:
	spawn_timer -= delta
	if spawn_timer <= 0.0:
		_spawn_obstacle()
		spawn_timer = maxf(1.18, 2.0 - (pace - 19.0) * 0.035) * rng.randf_range(0.88, 1.12)

	relic_timer -= delta
	if relic_timer <= 0.0:
		_spawn_relic()
		relic_timer = rng.randf_range(0.9, 1.3)


func _spawn_obstacle() -> void:
	var obstacle := Node3D.new()
	var lane: int = rng.randi_range(0, 2)
	var kind: String = ["jump", "slide", "block"][rng.randi_range(0, 2)]
	obstacle.position = Vector3(float(lane - 1) * LANE_WIDTH, 0.0, SPAWN_Z)
	obstacle.set_meta("lane", lane)
	obstacle.set_meta("kind", kind)
	obstacle.set_meta("resolved", false)
	add_child(obstacle)
	obstacles.append(obstacle)

	match kind:
		"jump":
			_add_box(obstacle, Vector3(2.1, 1.0, 0.85), Vector3(0.0, 0.57, 0.0), "terracotta")
			_add_box(obstacle, Vector3(2.2, 0.16, 0.94), Vector3(0.0, 1.12, 0.0), "stone_light")
		"slide":
			_add_box(obstacle, Vector3(2.25, 0.72, 0.8), Vector3(0.0, 2.05, 0.0), "stone_light")
			_add_box(obstacle, Vector3(0.2, 1.5, 0.78), Vector3(-0.95, 1.0, 0.0), "jade")
			_add_box(obstacle, Vector3(0.2, 1.5, 0.78), Vector3(0.95, 1.0, 0.0), "jade")
		"block":
			_add_box(obstacle, Vector3(2.1, 2.8, 0.9), Vector3(0.0, 1.45, 0.0), "stone")
			_add_box(obstacle, Vector3(1.35, 0.18, 0.96), Vector3(0.0, 2.92, 0.0), "gold")


func _spawn_relic() -> void:
	var relic := Node3D.new()
	var lane: int = rng.randi_range(0, 2)
	relic.position = Vector3(float(lane - 1) * LANE_WIDTH, 1.18, SPAWN_Z - rng.randf_range(0.0, 8.0))
	relic.set_meta("lane", lane)
	add_child(relic)
	relics.append(relic)

	var coin := CylinderMesh.new()
	coin.top_radius = 0.48
	coin.bottom_radius = 0.48
	coin.height = 0.14
	var coin_mesh := _add_mesh(relic, coin, Vector3.ZERO, "gold")
	coin_mesh.rotation_degrees.x = 90.0
	var center := SphereMesh.new()
	center.radius = 0.16
	center.height = 0.32
	_add_mesh(relic, center, Vector3(0.0, 0.0, -0.08), "stone_light")


func _update_obstacles(delta: float) -> void:
	for obstacle: Node3D in obstacles.duplicate():
		obstacle.position.z += pace * delta
		if not obstacle.get_meta("resolved") and obstacle.position.z >= -1.0:
			obstacle.set_meta("resolved", true)
			var same_lane: bool = int(obstacle.get_meta("lane")) == target_lane
			if same_lane and not _avoids_obstacle(str(obstacle.get_meta("kind"))):
				_end_run()
		if obstacle.position.z > 5.0:
			obstacles.erase(obstacle)
			obstacle.queue_free()


func _update_relics(delta: float) -> void:
	for relic: Node3D in relics.duplicate():
		relic.position.z += pace * delta
		relic.rotation.y += delta * 2.2
		if absf(relic.position.z) < 0.85 and int(relic.get_meta("lane")) == target_lane:
			relic_count += 1
			relics.erase(relic)
			relic.queue_free()
		elif relic.position.z > 5.0:
			relics.erase(relic)
			relic.queue_free()


func _avoids_obstacle(kind: String) -> bool:
	match kind:
		"jump":
			return player_height > 1.05
		"slide":
			return slide_timer > 0.0
		"block":
			return false
	return false


func _change_lane(direction: int) -> void:
	target_lane = clampi(target_lane + direction, 0, 2)


func _jump() -> void:
	if player_height <= 0.0 and jump_velocity <= 0.0 and slide_timer <= 0.0:
		jump_velocity = 8.2


func _slide() -> void:
	if player_height <= 0.0:
		slide_timer = 0.72


func _end_run() -> void:
	is_running = false
	message_label.text = "THE TEMPLE CLAIMS YOU\n%d m   |   %d points\nPress R or SPACE to run again" % [int(distance), _score()]
	message_label.visible = true


func _restart_run() -> void:
	for obstacle: Node3D in obstacles:
		obstacle.queue_free()
	for relic: Node3D in relics:
		relic.queue_free()
	obstacles.clear()
	relics.clear()
	lane_index = 1
	target_lane = 1
	player_height = 0.0
	jump_velocity = 0.0
	slide_timer = 0.0
	player_root.position = Vector3.ZERO
	player_visual.scale = Vector3.ONE
	player_visual.position = Vector3.ZERO
	spawn_timer = 0.8
	relic_timer = 0.6
	elapsed = 0.0
	distance = 0.0
	pace = 19.0
	relic_count = 0
	is_running = true
	message_label.visible = false
	_update_hud()


func _score() -> int:
	return int(distance) * 10 + relic_count * 100


func _update_hud() -> void:
	run_label.text = "%05d m     SCORE %06d     RELICS %02d" % [int(distance), _score(), relic_count]


func _add_box(parent: Node3D, size: Vector3, position: Vector3, material_name: String) -> MeshInstance3D:
	var box := BoxMesh.new()
	box.size = size
	return _add_mesh(parent, box, position, material_name)


func _add_mesh(parent: Node3D, mesh: Mesh, position: Vector3, material_name: String) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.position = position
	instance.material_override = materials[material_name]
	parent.add_child(instance)
	return instance