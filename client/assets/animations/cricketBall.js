import {
  WebGLRenderer,
  DataTexture,
  RepeatWrapping,
  Scene,
  OrthographicCamera,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Object3D,
  CapsuleGeometry,
} from 'three'

export function mountBall(canvas, context, hero) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const size = hero ? Math.min(900, Math.ceil(canvas.clientWidth * devicePixelRatio)) : 320
  renderer.setSize(size, size, false)
  const scene = new Scene()
  const camera = new OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 10)
  camera.position.z = 4
  const ball = new Group()
  // Fine leather grain catches the light on the large landing page model.
  const grain = hero
    ? new DataTexture(
        Uint8Array.from({ length: 512 * 512 * 4 }, () => Math.random() * 256),
        512,
        512
      )
    : null
  if (grain) {
    grain.wrapS = grain.wrapT = RepeatWrapping
    grain.repeat.set(3, 2)
    grain.needsUpdate = true
  }
  const leather = new Mesh(
    new SphereGeometry(1, 64, 48),
    new MeshStandardMaterial({ color: 0xc4102a, roughness: 0.36, bumpMap: grain, bumpScale: 0.0025 })
  )
  ball.add(leather)
  // Six rows of pitched stitches around the equator, rendered in one draw call.
  const thread = new InstancedMesh(
    new CapsuleGeometry(0.009, 0.044, 4, 6),
    new MeshStandardMaterial({ color: 0xffe5bf }),
    6 * 72
  )
  const stitch = new Object3D()
  for (let row = 0; row < 6; row++) {
    const y = (row - 2.5) * 0.036
    const radius = Math.sqrt(1 - y * y)
    for (let n = 0; n < 72; n++) {
      const a = (n * Math.PI) / 36
      stitch.position.set(radius * Math.sin(a), y, radius * Math.cos(a))
      stitch.rotation.set(0, a, Math.PI / 2 + (row < 3 ? 0.2 : -0.2), 'YXZ')
      stitch.updateMatrix()
      thread.setMatrixAt(row * 72 + n, stitch.matrix)
    }
  }
  ball.add(thread)
  const key = new DirectionalLight(0xfff5ed, 3.6)
  key.position.set(-3, 4, 3)
  const rim = new DirectionalLight(0xaacfff, 5)
  rim.position.set(3, 2, -3)
  scene.add(ball, key, rim, new HemisphereLight(0xffffff, 0x664488, 1.25))
  let frame,
    start,
    previous = 0
  function draw(time) {
    frame = requestAnimationFrame(draw)
    if (time - previous < 32) return
    previous = time
    start ??= time
    const t = (time - start) / 1000
    ball.rotation.set(0.32 * Math.cos(t), 0.45 * Math.sin(t * 0.65), -0.84 + t * 0.32)
    renderer.render(scene, camera)
    if (!canvas.dataset.drawn) canvas.dataset.drawn = 'true'
  }
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (entry.isIntersecting) frame = requestAnimationFrame(draw)
  })
  observer.observe(canvas)
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    thread.dispose()
    for (const mesh of [thread, leather]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    grain?.dispose()
    renderer.dispose()
  }
}
